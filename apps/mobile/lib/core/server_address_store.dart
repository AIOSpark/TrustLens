import "package:flutter_secure_storage/flutter_secure_storage.dart";

import "api_config.dart";

/// Saves the server address typed on the Settings screen.
///
/// It uses the same secure store as the session tokens. Only builds made with
/// --dart-define=ALLOW_SERVER_OVERRIDE=true can change the address, so this
/// class does nothing in a normal release build.
class ServerAddressStore {
  static const String storageKey = "trustlens.server_address";

  final FlutterSecureStorage _storage;

  ServerAddressStore({FlutterSecureStorage? storage})
      : _storage = storage ?? const FlutterSecureStorage();

  /// Read the saved address on start and use it for every request.
  Future<void> load() async {
    if (!ApiConfig.allowOverride) return;
    try {
      final saved = await _storage.read(key: storageKey);
      if (saved == null || saved.isEmpty) return;
      final normalized = normalizeServerAddress(saved);
      if (normalized != null) {
        ApiConfig.setOverride(normalized);
      }
    } catch (_) {
      // A broken secure store must not stop the app from starting.
    }
  }

  /// Save [address] and use it at once. Returns false for a bad address.
  Future<bool> save(String address) async {
    final normalized = normalizeServerAddress(address);
    if (normalized == null) return false;
    await _storage.write(key: storageKey, value: normalized);
    ApiConfig.setOverride(normalized);
    return true;
  }

  /// Remove the saved address. The app goes back to the build value.
  Future<void> reset() async {
    await _storage.delete(key: storageKey);
    ApiConfig.setOverride(null);
  }
}
