import "package:flutter/material.dart";
import "package:go_router/go_router.dart";

import "../../core/api_client.dart";
import "../../core/api_errors.dart";
import "../../core/app_state.dart";
import "../../core/theme.dart";
import "../../l10n/localizations.dart";

class LoginScreen extends StatefulWidget {
  const LoginScreen({super.key});

  @override
  State<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends State<LoginScreen> {
  final _identifier = TextEditingController();
  final _password = TextEditingController();
  bool _loading = false;
  String? _error;

  @override
  void dispose() {
    _identifier.dispose();
    _password.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    final l10n = AppLocalizations.of(context);
    final identifier = _identifier.text.trim();
    final password = _password.text;

    if (identifier.isEmpty) {
      setState(() => _error = l10n.translate("loginRequired"));
      return;
    }
    if (password.isEmpty) {
      setState(() => _error = l10n.translate("passwordRequired"));
      return;
    }

    setState(() {
      _loading = true;
      _error = null;
    });

    final appState = AppStateProvider.of(context)?.appState;
    final result = await ApiClient.forContext(context).login(
      identifier: identifier,
      password: password,
    );

    if (!mounted) return;
    if (result.isSuccess && result.value != null && appState != null) {
      try {
        await appState.setSession(result.value!);
      } catch (_) {
        if (!mounted) return;
        setState(() {
          _loading = false;
          _error = l10n.translate("errorServer");
        });
        return;
      }
      if (!mounted) return;
      context.go("/home");
      return;
    }

    setState(() {
      _loading = false;
      _error = apiErrorText(l10n, result.errorCode);
    });
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);

    return Scaffold(
      appBar: AppBar(title: Text(l10n.translate("signIn"))),
      body: SafeArea(
        child: ListView(
          padding: const EdgeInsets.all(24),
          children: [
            Text(
              l10n.translate("signInTitle"),
              style: Theme.of(context).textTheme.titleLarge,
            ),
            const SizedBox(height: 8),
            Text(
              l10n.translate("signInSubtitle"),
              style: Theme.of(context).textTheme.bodyMedium,
            ),
            const SizedBox(height: 24),
            TextField(
              controller: _identifier,
              keyboardType: TextInputType.emailAddress,
              textInputAction: TextInputAction.next,
              autocorrect: false,
              decoration: InputDecoration(
                labelText: l10n.translate("loginIdentifier"),
                hintText: l10n.translate("loginIdentifierHint"),
              ),
            ),
            const SizedBox(height: 16),
            TextField(
              controller: _password,
              obscureText: true,
              textInputAction: TextInputAction.done,
              onSubmitted: (_) => _submit(),
              decoration: InputDecoration(
                labelText: l10n.translate("password"),
                hintText: l10n.translate("passwordHint"),
              ),
            ),
            if (_error != null) ...[
              const SizedBox(height: 16),
              Text(
                _error!,
                style: const TextStyle(color: DesignTokens.danger),
              ),
            ],
            const SizedBox(height: 24),
            ElevatedButton(
              onPressed: _loading ? null : _submit,
              child: _loading
                  ? const SizedBox(
                      width: 20,
                      height: 20,
                      child: CircularProgressIndicator(
                        strokeWidth: 2,
                        color: DesignTokens.text,
                      ),
                    )
                  : Text(l10n.translate("signIn")),
            ),
            const SizedBox(height: 12),
            TextButton(
              onPressed: _loading ? null : () => context.push("/register"),
              child: Text(l10n.translate("noAccount")),
            ),
          ],
        ),
      ),
    );
  }
}
