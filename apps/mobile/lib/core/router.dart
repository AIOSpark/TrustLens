import "package:flutter/material.dart";
import "package:go_router/go_router.dart";
import "../features/home/home_screen.dart";
import "../features/message_check/message_check_screen.dart";
import "../features/message_check/results_screen.dart";
import "../features/link_check/link_check_screen.dart";
import "../features/qr_check/qr_check_screen.dart";
import "../features/document_check/document_check_screen.dart";
import "../features/phone_check/phone_check_screen.dart";
import "../features/job_check/job_check_screen.dart";
import "../features/history/history_screen.dart";
import "../features/auth/login_screen.dart";
import "../features/auth/register_screen.dart";
import "../features/family/family_screen.dart";
import "../features/settings/settings_screen.dart";
import "../features/help/help_screen.dart";
import "../features/help/cybercrime_screen.dart";
import "../features/legal/legal_screen.dart";

final rootRouter = GoRouter(
  initialLocation: "/login",
  routes: [
    GoRoute(
      path: "/login",
      builder: (_, __) => const LoginScreen(),
    ),
    GoRoute(
      path: "/register",
      builder: (_, __) => const RegisterScreen(),
    ),
    ShellRoute(
      builder: (context, state, child) {
        return ScaffoldWithNav(child: child);
      },
      routes: [
        GoRoute(
          path: "/home",
          pageBuilder: (context, state) {
            return const NoTransitionPage(child: HomeScreen());
          },
        ),
        GoRoute(
          path: "/message",
          builder: (_, __) => const MessageCheckScreen(),
        ),
        GoRoute(
          path: "/message/results/:id",
          builder: (context, state) {
            final id = state.pathParameters["id"] ?? "";
            return ResultsScreen(checkId: id);
          },
        ),
        GoRoute(
          path: "/results/:id",
          builder: (context, state) {
            final id = state.pathParameters["id"] ?? "";
            return ResultsScreen(checkId: id);
          },
        ),
        GoRoute(
          path: "/link",
          builder: (_, __) => const LinkCheckScreen(),
        ),
        GoRoute(
          path: "/qr",
          builder: (_, __) => const QRCheckScreen(),
        ),
        GoRoute(
          path: "/document",
          builder: (_, __) => const DocumentCheckScreen(),
        ),
        GoRoute(
          path: "/phone",
          builder: (_, __) => const PhoneCheckScreen(),
        ),
        GoRoute(
          path: "/job-offer",
          builder: (_, __) => const JobCheckScreen(),
        ),
        GoRoute(
          path: "/history",
          builder: (_, __) => const HistoryScreen(),
        ),
        GoRoute(
          path: "/family",
          builder: (_, __) => const FamilyScreen(),
        ),
        GoRoute(
          path: "/settings",
          builder: (_, __) => const SettingsScreen(),
        ),
        GoRoute(
          path: "/help",
          builder: (_, __) => const HelpScreen(),
        ),
        GoRoute(
          path: "/cybercrime",
          builder: (_, __) => const CybercrimeScreen(),
        ),
        GoRoute(
          path: "/legal",
          builder: (_, __) => const LegalScreen(),
        ),
      ],
    ),
  ],
);

class ScaffoldWithNav extends StatelessWidget {
  final Widget child;
  const ScaffoldWithNav({super.key, required this.child});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: child,
      bottomNavigationBar: NavigationBar(
        selectedIndex: _currentIndex(context),
        onDestinationSelected: (index) => _navigate(index, context),
        destinations: const [
          NavigationDestination(
            icon: Icon(Icons.home_outlined),
            selectedIcon: Icon(Icons.home),
            label: "Home",
          ),
          NavigationDestination(
            icon: Icon(Icons.history_outlined),
            selectedIcon: Icon(Icons.history),
            label: "History",
          ),
          NavigationDestination(
            icon: Icon(Icons.family_restroom_outlined),
            selectedIcon: Icon(Icons.family_restroom),
            label: "Family",
          ),
          NavigationDestination(
            icon: Icon(Icons.settings_outlined),
            selectedIcon: Icon(Icons.settings),
            label: "Settings",
          ),
        ],
      ),
    );
  }

  int _currentIndex(BuildContext context) {
    final location = GoRouterState.of(context).uri.path;
    if (location.startsWith("/home")) return 0;
    if (location.startsWith("/history")) return 1;
    if (location.startsWith("/family")) return 2;
    if (location.startsWith("/settings")) return 3;
    return 0;
  }

  void _navigate(int index, BuildContext context) {
    switch (index) {
      case 0:
        context.go("/home");
        break;
      case 1:
        context.go("/history");
        break;
      case 2:
        context.go("/family");
        break;
      case 3:
        context.go("/settings");
        break;
    }
  }
}
