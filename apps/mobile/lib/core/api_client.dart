import "dart:async";
import "dart:convert";
import "dart:io";

import "package:flutter/widgets.dart";
import "package:http/http.dart" as http;

import "../features/message_check/models.dart";
import "api_config.dart";
import "api_models.dart";
import "app_state.dart";

// In-memory cache for results passed between screens.
// Used to avoid re-fetching when navigating from check to results.
final _resultCache = <String, CheckResult>{};

enum ApiErrorCode {
  network,
  timeout,
  unauthorized,
  rateLimited,
  invalidInput,
  notAvailable,
  notFound,
  forbidden,
  conflict,
  circleFull,
  alreadyMember,
  invalidInviteCode,
  ownerCannotLeave,
  notOwner,
  notAuthor,
  server,
  invalidCredentials,
  duplicateAccount,
  accountSuspended,
}

/// The answer from GET /health.
class ServerHealth {
  final String version;

  const ServerHealth({required this.version});
}

class ApiClient {
  final String? _baseUrlOverride;
  final AppState? appState;

  /// Called once when a refresh fails and the session has been cleared.
  static VoidCallback? onSessionExpired;

  ApiClient({String? baseUrl, this.appState}) : _baseUrlOverride = baseUrl;

  /// The address used for every request. An address saved on the Settings
  /// screen wins over the build value, so the app picks it up without a rebuild.
  String get baseUrl => _baseUrlOverride ?? ApiConfig.baseUrl;

  /// Build a client that uses the signed-in session from the widget tree.
  static ApiClient forContext(BuildContext context) {
    final provider = AppStateProvider.read(context);
    return ApiClient(appState: provider?.appState);
  }

  static CheckResult? getCachedResult(String checkId) => _resultCache[checkId];

  static void cacheResult(String checkId, CheckResult result) {
    _resultCache[checkId] = result;
  }

  static const Duration _timeout = Duration(seconds: 20);

  // ------------------------------------------------------------- connection

  /// Ask the server for its health and version.
  ///
  /// This call sends no token and never clears the session, so a wrong address
  /// cannot sign the user out.
  Future<ApiResult<ServerHealth>> testConnection() async {
    try {
      final response =
          await http.get(Uri.parse("$baseUrl/health")).timeout(_timeout);
      if (response.statusCode < 200 || response.statusCode >= 300) {
        return ApiResult.failure(_errorFor(response));
      }
      final data = jsonDecode(response.body);
      if (data is! Map<String, dynamic>) {
        return ApiResult.failure(ApiErrorCode.server);
      }
      return ApiResult.success(
        ServerHealth(version: data["version"]?.toString() ?? ""),
      );
    } on TimeoutException {
      return ApiResult.failure(ApiErrorCode.timeout);
    } on SocketException {
      return ApiResult.failure(ApiErrorCode.network);
    } on http.ClientException {
      return ApiResult.failure(ApiErrorCode.network);
    } catch (_) {
      return ApiResult.failure(ApiErrorCode.server);
    }
  }

  // ---------------------------------------------------------------- checks

  Future<ApiResult<CheckResult>> checkMessage({
    required String text,
    String language = "en",
    bool saveHistory = false,
  }) {
    return _check("/checks/message", {
      "text": text,
      "language": language,
      "saveHistory": saveHistory,
    });
  }

  Future<ApiResult<CheckResult>> checkUrl({
    required String url,
    String language = "en",
    bool saveHistory = false,
  }) {
    return _check("/checks/url", {
      "url": url,
      "language": language,
      "saveHistory": saveHistory,
    });
  }

  Future<ApiResult<CheckResult>> checkPhone({
    required String phoneNumber,
    String language = "en",
    bool saveHistory = false,
  }) {
    return _check("/checks/phone", {
      "phoneNumber": phoneNumber,
      "language": language,
      "saveHistory": saveHistory,
    });
  }

  Future<ApiResult<CheckResult>> checkDocument({
    required String text,
    String language = "en",
    bool saveHistory = false,
  }) {
    return _check("/checks/document", {
      "text": text,
      "language": language,
      "saveHistory": saveHistory,
    });
  }

  Future<ApiResult<CheckResult>> checkJobOffer({
    required String text,
    String language = "en",
    bool saveHistory = false,
  }) {
    return _check("/checks/job-offer", {
      "text": text,
      "language": language,
      "saveHistory": saveHistory,
    });
  }

  Future<ApiResult<CheckResult>> checkQr({
    required String payload,
    String language = "en",
    bool saveHistory = false,
  }) {
    return _check("/checks/qr", {
      "payload": payload,
      "language": language,
      "saveHistory": saveHistory,
    });
  }

  Future<ApiResult<CheckResult>> _check(
    String path,
    Map<String, dynamic> body,
  ) async {
    final response = await _request("POST", path, body: body);
    if (response.isFailure) {
      return ApiResult.failure(response.errorCode!);
    }
    final data = response.value!;
    return ApiResult.success(
      CheckResult.fromJson(data),
      checkId: data["checkId"]?.toString(),
    );
  }

  // --------------------------------------------------------------- history

  Future<ApiResult<List<CheckHistoryItem>>> getHistory({
    int page = 1,
    int limit = 50,
  }) async {
    final response = await _request("GET", "/checks?page=$page&limit=$limit");
    if (response.isFailure) {
      return ApiResult.failure(response.errorCode!);
    }
    final data = response.value!;
    final checks = (data["checks"] as List<dynamic>? ?? [])
        .map((item) => CheckHistoryItem.fromJson(item as Map<String, dynamic>))
        .toList();
    return ApiResult.success(checks);
  }

  Future<ApiResult<CheckResult>> getCheck(String checkId) async {
    final response = await _request("GET", "/checks/$checkId");
    if (response.isFailure) {
      return ApiResult.failure(response.errorCode!);
    }
    final data = response.value!;
    return ApiResult.success(
      CheckResult.fromJson(data),
      checkId: data["checkId"]?.toString(),
    );
  }

  Future<ApiResult<bool>> deleteAllHistory() async {
    final response = await _request("DELETE", "/checks");
    if (response.isFailure) {
      return ApiResult.failure(response.errorCode!);
    }
    return ApiResult.success(true);
  }

  // ---------------------------------------------------------------- family

  Future<ApiResult<List<FamilyCircle>>> getCircles() async {
    final response = await _request("GET", "/family/circles");
    if (response.isFailure) {
      return ApiResult.failure(response.errorCode!);
    }
    final data = response.value!["data"] as List<dynamic>? ?? [];
    return ApiResult.success(
      data
          .map((item) => FamilyCircle.fromJson(item as Map<String, dynamic>))
          .toList(),
    );
  }

  Future<ApiResult<FamilyCircle>> createCircle(String name) async {
    final response = await _request(
      "POST",
      "/family/circles",
      body: {"name": name},
    );
    if (response.isFailure) {
      return ApiResult.failure(response.errorCode!);
    }
    final data = response.value!["data"] as Map<String, dynamic>?;
    if (data == null) {
      return ApiResult.failure(ApiErrorCode.server);
    }
    return ApiResult.success(FamilyCircle.fromJson(data));
  }

  Future<ApiResult<FamilyCircle>> joinCircle(String inviteCode) async {
    final response = await _request(
      "POST",
      "/family/join",
      body: {"inviteCode": inviteCode},
    );
    if (response.isFailure) {
      return ApiResult.failure(response.errorCode!);
    }
    final data = response.value!["data"] as Map<String, dynamic>?;
    if (data == null) {
      return ApiResult.failure(ApiErrorCode.server);
    }
    return ApiResult.success(FamilyCircle.fromJson(data));
  }

  Future<ApiResult<List<FamilyMember>>> getMembers(String circleId) async {
    final response = await _request("GET", "/family/circles/$circleId/members");
    if (response.isFailure) {
      return ApiResult.failure(response.errorCode!);
    }
    final data = response.value!["data"] as List<dynamic>? ?? [];
    return ApiResult.success(
      data
          .map((item) => FamilyMember.fromJson(item as Map<String, dynamic>))
          .toList(),
    );
  }

  Future<ApiResult<bool>> removeMember(
    String circleId,
    String memberId,
  ) async {
    final response = await _request(
      "DELETE",
      "/family/circles/$circleId/members/$memberId",
    );
    if (response.isFailure) {
      return ApiResult.failure(response.errorCode!);
    }
    return ApiResult.success(true);
  }

  Future<ApiResult<bool>> leaveCircle(String circleId) async {
    final response = await _request(
      "DELETE",
      "/family/circles/$circleId/leave",
    );
    if (response.isFailure) {
      return ApiResult.failure(response.errorCode!);
    }
    return ApiResult.success(true);
  }

  Future<ApiResult<bool>> deleteCircle(String circleId) async {
    final response = await _request("DELETE", "/family/circles/$circleId");
    if (response.isFailure) {
      return ApiResult.failure(response.errorCode!);
    }
    return ApiResult.success(true);
  }

  Future<ApiResult<List<FamilyAlert>>> getAlerts(String circleId) async {
    final response = await _request("GET", "/family/circles/$circleId/alerts");
    if (response.isFailure) {
      return ApiResult.failure(response.errorCode!);
    }
    final data = response.value!["data"] as List<dynamic>? ?? [];
    return ApiResult.success(
      data
          .map((item) => FamilyAlert.fromJson(item as Map<String, dynamic>))
          .toList(),
    );
  }

  Future<ApiResult<bool>> setAlertShare(
    String circleId,
    String alertId,
    bool shareContent,
  ) async {
    final response = await _request(
      "POST",
      "/family/circles/$circleId/alerts/$alertId/share",
      body: {"shareContent": shareContent},
    );
    if (response.isFailure) {
      return ApiResult.failure(response.errorCode!);
    }
    final data = response.value!["data"] as Map<String, dynamic>?;
    return ApiResult.success(data?["sharedContent"] as bool? ?? shareContent);
  }

  // ------------------------------------------------------------------ auth

  Future<ApiResult<AuthSession>> login({
    required String identifier,
    required String password,
  }) async {
    final response = await _request("POST", "/auth/login", body: {
      "identifier": identifier,
      "password": password,
    });
    if (response.isFailure) {
      return ApiResult.failure(response.errorCode!);
    }
    return _sessionFrom(response.value!);
  }

  Future<ApiResult<AuthSession>> register({
    required String email,
    String? phone,
    required String password,
    String? displayName,
  }) async {
    final response = await _request("POST", "/auth/register", body: {
      "email": email,
      if (phone != null && phone.trim().isNotEmpty) "phone": phone.trim(),
      "password": password,
      if (displayName != null && displayName.trim().isNotEmpty)
        "displayName": displayName.trim(),
    });
    if (response.isFailure) {
      return ApiResult.failure(response.errorCode!);
    }
    return _sessionFrom(response.value!);
  }

  /// Revoke the refresh token on the server and always clear the local session.
  Future<ApiResult<bool>> logout() async {
    final refreshToken = appState?.refreshToken;
    if (refreshToken != null && refreshToken.isNotEmpty) {
      await _request(
        "POST",
        "/auth/logout",
        body: {"refreshToken": refreshToken},
      );
    }
    await appState?.clear();
    return ApiResult.success(true);
  }

  ApiResult<AuthSession> _sessionFrom(Map<String, dynamic> data) {
    final tokens = data["tokens"] as Map<String, dynamic>? ?? {};
    final user = data["user"] as Map<String, dynamic>? ?? {};
    final accessToken = tokens["accessToken"]?.toString() ?? "";
    final refreshToken = tokens["refreshToken"]?.toString() ?? "";
    if (accessToken.isEmpty || refreshToken.isEmpty) {
      return ApiResult.failure(ApiErrorCode.server);
    }
    return ApiResult.success(
      AuthSession(
        accessToken: accessToken,
        refreshToken: refreshToken,
        userId: user["id"]?.toString() ?? "",
        email: user["email"]?.toString() ?? "",
      ),
    );
  }

  // --------------------------------------------------------------- transport

  Future<ApiResult<Map<String, dynamic>>> _request(
    String method,
    String path, {
    Map<String, dynamic>? body,
  }) async {
    try {
      final response = await _send(method, path, body);
      if (response.statusCode >= 200 && response.statusCode < 300) {
        final data = response.body.isEmpty
            ? <String, dynamic>{}
            : jsonDecode(response.body) as Map<String, dynamic>;
        return ApiResult.success(data);
      }
      return ApiResult.failure(_errorFor(response));
    } on TimeoutException {
      return ApiResult.failure(ApiErrorCode.timeout);
    } on SocketException {
      return ApiResult.failure(ApiErrorCode.network);
    } on http.ClientException {
      return ApiResult.failure(ApiErrorCode.network);
    } catch (_) {
      return ApiResult.failure(ApiErrorCode.server);
    }
  }

  Future<http.Response> _send(
    String method,
    String path,
    Map<String, dynamic>? body, {
    bool canRefresh = true,
  }) async {
    final uri = Uri.parse("$baseUrl$path");
    final headers = <String, String>{"Content-Type": "application/json"};
    final token = appState?.accessToken;
    if (token != null && token.isNotEmpty) {
      headers["Authorization"] = "Bearer $token";
    }

    final response = await _dispatch(method, uri, headers, body);

    if (response.statusCode != 401) {
      return response;
    }

    // A 401 means the access token is missing or expired. Try one refresh,
    // then retry the original request once. If that fails, end the session.
    if (canRefresh && await _refreshToken()) {
      return _send(method, path, body, canRefresh: false);
    }

    await _clearSession();
    return response;
  }

  Future<http.Response> _dispatch(
    String method,
    Uri uri,
    Map<String, String> headers,
    Map<String, dynamic>? body,
  ) {
    final encoded = body == null ? null : jsonEncode(body);
    switch (method) {
      case "GET":
        return http.get(uri, headers: headers).timeout(_timeout);
      case "POST":
        return http
            .post(uri, headers: headers, body: encoded)
            .timeout(_timeout);
      case "DELETE":
        return http
            .delete(uri, headers: headers, body: encoded)
            .timeout(_timeout);
      default:
        throw ArgumentError("Unsupported method: $method");
    }
  }

  Future<bool> _refreshToken() async {
    final refreshToken = appState?.refreshToken;
    if (refreshToken == null || refreshToken.isEmpty) {
      return false;
    }
    try {
      final response = await http
          .post(
            Uri.parse("$baseUrl/auth/refresh"),
            headers: {"Content-Type": "application/json"},
            body: jsonEncode({"refreshToken": refreshToken}),
          )
          .timeout(_timeout);
      if (response.statusCode != 200) {
        return false;
      }
      final data = jsonDecode(response.body) as Map<String, dynamic>;
      final accessToken = data["accessToken"]?.toString();
      final newRefreshToken = data["refreshToken"]?.toString();
      if (accessToken == null || newRefreshToken == null) {
        return false;
      }
      await appState!.setTokens(
        accessToken: accessToken,
        refreshToken: newRefreshToken,
      );
      return true;
    } catch (_) {
      return false;
    }
  }

  Future<void> _clearSession() async {
    await appState?.clear();
    onSessionExpired?.call();
  }

  ApiErrorCode _errorFor(http.Response response) {
    String? code;
    try {
      final data = jsonDecode(response.body) as Map<String, dynamic>;
      final error = data["error"];
      if (error is Map<String, dynamic>) {
        code = error["code"]?.toString();
      }
    } catch (_) {
      code = null;
    }

    switch (code) {
      case "UNAUTHENTICATED":
        return ApiErrorCode.unauthorized;
      case "RATE_LIMITED":
        return ApiErrorCode.rateLimited;
      case "CIRCLE_FULL":
        return ApiErrorCode.circleFull;
      case "ALREADY_MEMBER":
        return ApiErrorCode.alreadyMember;
      case "INVALID_CODE":
        return ApiErrorCode.invalidInviteCode;
      case "OWNER_CANNOT_LEAVE":
        return ApiErrorCode.ownerCannotLeave;
      case "NOT_OWNER":
        return ApiErrorCode.notOwner;
      case "NOT_AUTHOR":
        return ApiErrorCode.notAuthor;
      case "CHECK_NOT_FOUND":
      case "CIRCLE_NOT_FOUND":
      case "MEMBER_NOT_FOUND":
      case "ALERT_NOT_FOUND":
        return ApiErrorCode.notFound;
      case "NOT_IMPLEMENTED":
      case "OCR_UNAVAILABLE":
        return ApiErrorCode.notAvailable;
      case "NOT_A_MEMBER":
        return ApiErrorCode.forbidden;
      case "INVALID_CREDENTIALS":
        return ApiErrorCode.invalidCredentials;
      case "EMAIL_ALREADY_REGISTERED":
      case "PHONE_ALREADY_REGISTERED":
        return ApiErrorCode.duplicateAccount;
      case "ACCOUNT_SUSPENDED":
        return ApiErrorCode.accountSuspended;
    }

    if (response.statusCode == 401) return ApiErrorCode.unauthorized;
    if (response.statusCode == 403) return ApiErrorCode.forbidden;
    if (response.statusCode == 404) return ApiErrorCode.notFound;
    if (response.statusCode == 409) return ApiErrorCode.conflict;
    if (response.statusCode == 429) return ApiErrorCode.rateLimited;
    if (response.statusCode == 400 || response.statusCode == 413) {
      return ApiErrorCode.invalidInput;
    }
    return ApiErrorCode.server;
  }
}

class ApiResult<T> {
  final bool isSuccess;
  final T? value;
  final ApiErrorCode? errorCode;
  final String? checkId;

  ApiResult._({
    this.isSuccess = false,
    this.value,
    this.errorCode,
    this.checkId,
  });

  factory ApiResult.success(T value, {String? checkId}) {
    return ApiResult._(isSuccess: true, value: value, checkId: checkId);
  }

  factory ApiResult.failure(ApiErrorCode code) {
    return ApiResult._(isSuccess: false, errorCode: code);
  }

  bool get isFailure => !isSuccess;
}
