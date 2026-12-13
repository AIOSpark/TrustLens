import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:go_router/go_router.dart';
import 'package:trustlens/core/theme.dart';
import 'package:trustlens/core/router.dart';
import 'package:trustlens/core/app_state.dart';
import 'package:trustlens/core/api_client.dart';
import 'package:trustlens/core/share_intent_store.dart';
import 'package:trustlens/core/server_address_store.dart';
import 'package:trustlens/l10n/localizations.dart';
import 'package:trustlens/features/home/home_screen.dart';
import 'package:trustlens/features/message_check/message_check_screen.dart';
import 'package:trustlens/features/link_check/link_check_screen.dart';

const String _shareChannelName = 'com.trustlens.app/share';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  // Read a saved server address before the first request goes out.
  await ServerAddressStore().load();
  runApp(const TrustLensApp());
}

class TrustLensApp extends StatefulWidget {
  const TrustLensApp({super.key});

  @override
  State<TrustLensApp> createState() => _TrustLensAppState();
}

class _TrustLensAppState extends State<TrustLensApp> {
  late final MethodChannel _shareChannel;
  final AppState _appState = AppState();

  @override
  void initState() {
    super.initState();
    ApiClient.onSessionExpired = () {
      if (mounted) {
        rootRouter.go('/login');
      }
    };
    _restoreSession();
    _shareChannel = const MethodChannel(_shareChannelName);
    _listenForShareIntents();
  }

  Future<void> _restoreSession() async {
    await _appState.restore();
    if (!mounted) return;
    if (_appState.isSignedIn) {
      rootRouter.go('/home');
    }
  }

  void _listenForShareIntents() {
    // On cold start, read the intent once
    _shareChannel.invokeMethod('getShareIntent').then((data) {
      if (data is String && data.isNotEmpty) {
        final uri = Uri.tryParse(data.trim());
        final isUrl = uri != null &&
            (uri.scheme == 'http' || uri.scheme == 'https');
        ShareIntentStore.set(data.trim(), isUrl);
      }
    }).catchError((_) {});

    // For warm starts: listen for incoming share intents
    _shareChannel.setMethodCallHandler((call) async {
      if (call.method == 'onShareIntent') {
        final data = call.arguments as String?;
        if (data != null && data.isNotEmpty) {
          final uri = Uri.tryParse(data.trim());
          final isUrl = uri != null &&
              (uri.scheme == 'http' || uri.scheme == 'https');
          ShareIntentStore.set(data.trim(), isUrl);
        }
        return null;
      } else {
        return null;
      }
    });
    // For warm starts, the Android side calls onShareIntent.
    // We handle it by reading the intent when the app is already running.
    // The Android code sends the intent on new intent events.
    // Register the navigation callback
    ShareIntentStore.setNavigateCallback(() {
      final data = ShareIntentStore.data;
      final isUrl = ShareIntentStore.isUrl;
      if (data != null && isUrl != null) {
        if (isUrl) {
          // Navigate to link check screen
          ShareIntentStore.clear();
          // Use GoRouter to navigate
          // Since we can't access context here, we use a post-frame callback
          WidgetsBinding.instance.addPostFrameCallback((_) {
            if (context.mounted) {
              context.go('/link');
            }
          });
        } else {
          // Navigate to message check screen
          ShareIntentStore.clear();
          WidgetsBinding.instance.addPostFrameCallback((_) {
            if (context.mounted) {
              context.go('/message');
            }
          });
        }
      }
    });
  }

  @override
  Widget build(BuildContext context) {
    return AppStateProvider(
      appState: _appState,
      child: MaterialApp.router(
        title: 'TrustLens',
        debugShowCheckedModeBanner: false,
        theme: appTheme,
        routerConfig: rootRouter,
        localizationsDelegates: [
          AppLocalizationDelegate(),
          GlobalMaterialLocalizations.delegate,
          GlobalWidgetsLocalizations.delegate,
          GlobalCupertinoLocalizations.delegate,
        ],
        supportedLocales: const [
          Locale('en'),
          Locale('hi'),
          Locale('mr'),
          Locale('ta'),
          Locale('te'),
          Locale('bn'),
        ],
        locale: const Locale('en'),
      ),
    );
  }
}
