import "package:flutter/material.dart";

import "api_models.dart";
import "session_store.dart";

class AppState {
  String? accessToken;
  String? refreshToken;
  String? userId;
  String? email;

  final SessionStore _store;

  AppState({SessionStore? store}) : _store = store ?? SessionStore();

  bool get isSignedIn => accessToken != null && accessToken!.isNotEmpty;

  /// Load the saved session from the secure store.
  Future<void> restore() async {
    final session = await _store.read();
    if (session == null) return;
    accessToken = session.accessToken;
    refreshToken = session.refreshToken;
    userId = session.userId;
    email = session.email;
  }

  /// Save a new session after login or registration.
  Future<void> setSession(AuthSession session) async {
    accessToken = session.accessToken;
    refreshToken = session.refreshToken;
    userId = session.userId;
    email = session.email;
    await _store.write(session);
  }

  /// Save rotated tokens after a refresh.
  Future<void> setTokens({
    required String accessToken,
    required String refreshToken,
  }) async {
    this.accessToken = accessToken;
    this.refreshToken = refreshToken;
    await _store.writeTokens(
      accessToken: accessToken,
      refreshToken: refreshToken,
    );
  }

  /// Clear the session from memory and from the secure store.
  Future<void> clear() async {
    accessToken = null;
    refreshToken = null;
    userId = null;
    email = null;
    await _store.clear();
  }
}

class AppStateProvider extends InheritedWidget {
  final AppState appState;

  const AppStateProvider({
    super.key,
    required this.appState,
    required super.child,
  });

  static AppStateProvider? of(BuildContext context) {
    return context.dependOnInheritedWidgetOfExactType<AppStateProvider>();
  }

  /// Read the provider without registering a rebuild dependency.
  /// Use this from callbacks and API clients.
  static AppStateProvider? read(BuildContext context) {
    return context.getInheritedWidgetOfExactType<AppStateProvider>();
  }

  @override
  bool updateShouldNotify(covariant InheritedWidget oldWidget) => false;
}
