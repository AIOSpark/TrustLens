import "package:flutter_secure_storage/flutter_secure_storage.dart";

import "api_models.dart";

/// Stores the session tokens in the platform secure store.
/// Android uses the keystore-backed EncryptedSharedPreferences.
class SessionStore {
  static const _accessKey = "trustlens.access_token";
  static const _refreshKey = "trustlens.refresh_token";
  static const _userIdKey = "trustlens.user_id";
  static const _emailKey = "trustlens.email";

  final FlutterSecureStorage _storage;

  SessionStore({FlutterSecureStorage? storage})
      : _storage = storage ?? const FlutterSecureStorage();

  Future<AuthSession?> read() async {
    final accessToken = await _storage.read(key: _accessKey);
    final refreshToken = await _storage.read(key: _refreshKey);
    if (accessToken == null ||
        accessToken.isEmpty ||
        refreshToken == null ||
        refreshToken.isEmpty) {
      return null;
    }
    return AuthSession(
      accessToken: accessToken,
      refreshToken: refreshToken,
      userId: await _storage.read(key: _userIdKey) ?? "",
      email: await _storage.read(key: _emailKey) ?? "",
    );
  }

  Future<void> write(AuthSession session) async {
    await _storage.write(key: _accessKey, value: session.accessToken);
    await _storage.write(key: _refreshKey, value: session.refreshToken);
    await _storage.write(key: _userIdKey, value: session.userId);
    await _storage.write(key: _emailKey, value: session.email);
  }

  Future<void> writeTokens({
    required String accessToken,
    required String refreshToken,
  }) async {
    await _storage.write(key: _accessKey, value: accessToken);
    await _storage.write(key: _refreshKey, value: refreshToken);
  }

  Future<void> clear() async {
    await _storage.delete(key: _accessKey);
    await _storage.delete(key: _refreshKey);
    await _storage.delete(key: _userIdKey);
    await _storage.delete(key: _emailKey);
  }
}
