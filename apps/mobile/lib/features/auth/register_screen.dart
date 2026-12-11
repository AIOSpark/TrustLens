import "package:flutter/material.dart";
import "package:go_router/go_router.dart";

import "../../core/api_client.dart";
import "../../core/api_errors.dart";
import "../../core/app_state.dart";
import "../../core/theme.dart";
import "../../l10n/localizations.dart";

class RegisterScreen extends StatefulWidget {
  const RegisterScreen({super.key});

  @override
  State<RegisterScreen> createState() => _RegisterScreenState();
}

class _RegisterScreenState extends State<RegisterScreen> {
  final _email = TextEditingController();
  final _phone = TextEditingController();
  final _displayName = TextEditingController();
  final _password = TextEditingController();
  final _confirmPassword = TextEditingController();
  bool _loading = false;
  String? _error;

  @override
  void dispose() {
    _email.dispose();
    _phone.dispose();
    _displayName.dispose();
    _password.dispose();
    _confirmPassword.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    final l10n = AppLocalizations.of(context);
    final email = _email.text.trim();
    final phone = _phone.text.trim();
    final name = _displayName.text.trim();
    final password = _password.text;
    final confirm = _confirmPassword.text;

    if (email.isEmpty) {
      setState(() => _error = l10n.translate("emailRequired"));
      return;
    }
    if (!_isEmail(email)) {
      setState(() => _error = l10n.translate("emailInvalid"));
      return;
    }
    if (phone.isNotEmpty && phone.replaceAll(RegExp(r"\D"), "").length < 7) {
      setState(() => _error = l10n.translate("phoneInvalid"));
      return;
    }
    if (password.length < 8) {
      setState(() => _error = l10n.translate("passwordRule"));
      return;
    }
    if (password != confirm) {
      setState(() => _error = l10n.translate("passwordsDoNotMatch"));
      return;
    }

    setState(() {
      _loading = true;
      _error = null;
    });

    final appState = AppStateProvider.of(context)?.appState;
    final result = await ApiClient.forContext(context).register(
      email: email,
      phone: phone.isEmpty ? null : phone,
      password: password,
      displayName: name.isEmpty ? null : name,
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

  bool _isEmail(String value) {
    return RegExp(r"^[^@\s]+@[^@\s]+\.[^@\s]+$").hasMatch(value);
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);

    return Scaffold(
      appBar: AppBar(title: Text(l10n.translate("createAccount"))),
      body: SafeArea(
        child: ListView(
          padding: const EdgeInsets.all(24),
          children: [
            Text(
              l10n.translate("createAccountTitle"),
              style: Theme.of(context).textTheme.titleLarge,
            ),
            const SizedBox(height: 8),
            Text(
              l10n.translate("createAccountSubtitle"),
              style: Theme.of(context).textTheme.bodyMedium,
            ),
            const SizedBox(height: 24),
            TextField(
              controller: _email,
              keyboardType: TextInputType.emailAddress,
              textInputAction: TextInputAction.next,
              autocorrect: false,
              decoration: InputDecoration(
                labelText: l10n.translate("email"),
                hintText: l10n.translate("emailHint"),
              ),
            ),
            const SizedBox(height: 16),
            TextField(
              controller: _phone,
              keyboardType: TextInputType.phone,
              textInputAction: TextInputAction.next,
              decoration: InputDecoration(
                labelText: l10n.translate("phone"),
                hintText: l10n.translate("phoneHint"),
              ),
            ),
            const SizedBox(height: 16),
            TextField(
              controller: _displayName,
              textInputAction: TextInputAction.next,
              decoration: InputDecoration(
                labelText: l10n.translate("displayName"),
              ),
            ),
            const SizedBox(height: 16),
            TextField(
              controller: _password,
              obscureText: true,
              textInputAction: TextInputAction.next,
              decoration: InputDecoration(
                labelText: l10n.translate("password"),
                hintText: l10n.translate("passwordHint"),
                helperText: l10n.translate("passwordRule"),
              ),
            ),
            const SizedBox(height: 16),
            TextField(
              controller: _confirmPassword,
              obscureText: true,
              textInputAction: TextInputAction.done,
              onSubmitted: (_) => _submit(),
              decoration: InputDecoration(
                labelText: l10n.translate("confirmPassword"),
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
                  : Text(l10n.translate("createAccount")),
            ),
            const SizedBox(height: 12),
            TextButton(
              onPressed: _loading ? null : () => context.go("/login"),
              child: Text(l10n.translate("alreadyHaveAccount")),
            ),
          ],
        ),
      ),
    );
  }
}
