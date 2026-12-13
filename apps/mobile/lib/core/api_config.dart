import "package:flutter/foundation.dart";

/// One place for the API base URL.
///
/// Pass the built-in value at build time:
///   flutter run --dart-define=API_BASE_URL=http://10.0.2.2:3000/api/v1
///
/// Debug builds fall back to the Android emulator host. Release builds must
/// provide the value; otherwise the app stops with a clear message instead of
/// silently calling the wrong server.
///
/// A test build can change the address at runtime from Settings. Turn this on
/// with:
///   --dart-define=ALLOW_SERVER_OVERRIDE=true
class ApiConfig {
  static const String _definedBaseUrl = String.fromEnvironment("API_BASE_URL");

  /// True only when the build enables the Settings screen address field.
  static const bool allowOverride =
      bool.fromEnvironment("ALLOW_SERVER_OVERRIDE");

  static const String _debugDefault = "http://10.0.2.2:3000/api/v1";

  /// The path every API route sits under.
  static const String apiPath = "/api/v1";

  static String? _override;

  /// The address used for requests. A saved address wins over the build value.
  static String get baseUrl {
    final saved = _override;
    if (saved != null && saved.isNotEmpty) {
      return saved;
    }
    return defaultBaseUrl;
  }

  /// [baseUrl] that never throws. Use it for text on the screen.
  static String get safeBaseUrl {
    try {
      return baseUrl;
    } catch (_) {
      return "";
    }
  }

  /// The address from the build. Throws in release when the value is missing.
  static String get defaultBaseUrl {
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

  static bool get hasOverride {
    final saved = _override;
    return saved != null && saved.isNotEmpty;
  }

  /// Use [address] for requests. Pass null or an empty text to go back to the
  /// build value. Call [normalizeServerAddress] first.
  static void setOverride(String? address) {
    final trimmed = address?.trim() ?? "";
    _override = trimmed.isEmpty ? null : trimmed;
  }
}

/// Turn what the user typed into a usable base URL.
///
/// Returns null when the text is not a complete http or https address.
/// When the text has no path, [ApiConfig.apiPath] is added, so a bare host
/// such as https://trustlens.onrender.com works.
String? normalizeServerAddress(String input) {
  final trimmed = input.trim();
  if (trimmed.isEmpty) return null;
  // Spaces are never valid in a server address.
  if (trimmed.contains(RegExp(r"\s"))) return null;

  final uri = Uri.tryParse(trimmed);
  if (uri == null) return null;

  final scheme = uri.scheme.toLowerCase();
  if (scheme != "http" && scheme != "https") return null;
  if (uri.host.isEmpty) return null;

  // Drop trailing slashes so "$baseUrl$path" never has a double slash.
  final path = uri.path.replaceAll(RegExp(r"/+$"), "");
  final hasPath = path.isNotEmpty && path != "/";
  final fullPath = hasPath ? path : ApiConfig.apiPath;

  return "$scheme://${uri.authority}$fullPath";
}
