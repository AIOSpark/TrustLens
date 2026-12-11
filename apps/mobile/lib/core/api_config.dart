import "package:flutter/foundation.dart";

/// One place for the API base URL.
///
/// Pass the value at build time:
///   flutter run --dart-define=API_BASE_URL=http://10.0.2.2:3000/api/v1
///
/// Debug builds fall back to the Android emulator host. Release builds must
/// provide the value; otherwise the app stops with a clear message instead of
/// silently calling the wrong server.
class ApiConfig {
  static const String _definedBaseUrl = String.fromEnvironment("API_BASE_URL");

  static const String _debugDefault = "http://10.0.2.2:3000/api/v1";

  static String get baseUrl {
    if (_definedBaseUrl.isNotEmpty) {
      return _definedBaseUrl;
    }
    if (kReleaseMode) {
      throw StateError(
        "API_BASE_URL is not set. Build the release app with "
        "--dart-define=API_BASE_URL=https://your-api.example.com/api/v1",
      );
    }
    return _debugDefault;
  }
}
