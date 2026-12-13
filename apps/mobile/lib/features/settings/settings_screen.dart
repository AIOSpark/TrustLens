import "package:flutter/material.dart";
import "package:go_router/go_router.dart";
import "../../core/theme.dart";
import "../../core/api_client.dart";
import "../../core/api_config.dart";
import "../../core/server_address_store.dart";
import "../../l10n/localizations.dart";

class SettingsScreen extends StatefulWidget {
  const SettingsScreen({super.key});

  static const List<Locale> supportedLocales = [
    Locale('en'),
    Locale('hi'),
    Locale('mr'),
    Locale('ta'),
    Locale('te'),
    Locale('bn'),
  ];

  @override
  State<SettingsScreen> createState() => _SettingsScreenState();
}

class _SettingsScreenState extends State<SettingsScreen> {
  final ServerAddressStore _store = ServerAddressStore();
  bool _testing = false;

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final currentLocale = Localizations.localeOf(context);

    return Scaffold(
      appBar: AppBar(title: const Text("Settings")),
      body: ListView(
        padding: const EdgeInsets.symmetric(vertical: 8),
        children: [
          ListTile(
            title: Text(l10n.translate('language')),
            subtitle: Text(l10n.translate(currentLocale.languageCode)),
            trailing: const Icon(Icons.chevron_right, color: DesignTokens.secondary),
            onTap: () {
              _showLanguagePicker(context, currentLocale);
            },
          ),
          ListTile(
            title: const Text("Privacy"),
            subtitle: const Text("Private by default"),
            trailing: const Icon(Icons.chevron_right, color: DesignTokens.secondary),
            onTap: () {},
          ),
          ListTile(
            title: const Text("Security"),
            subtitle: const Text("Sign in and sessions"),
            trailing: const Icon(Icons.chevron_right, color: DesignTokens.secondary),
            onTap: () {},
          ),
          const Divider(),
          ListTile(
            title: const Text("About TrustLens"),
            subtitle: const Text("AIOSpark TrustLens"),
            trailing: const Icon(Icons.chevron_right, color: DesignTokens.secondary),
            onTap: () {},
          ),
          // The address field is for test builds only. A normal release build
          // never shows it or the connection test.
          if (ApiConfig.allowOverride) ..._serverTiles(l10n),
          const Divider(),
          ListTile(
            title: Text(
              l10n.translate("signOut"),
              style: const TextStyle(color: DesignTokens.danger),
            ),
            onTap: () async {
              await ApiClient.forContext(context).logout();
              if (context.mounted) {
                context.go("/login");
              }
            },
          ),
        ],
      ),
    );
  }

  List<Widget> _serverTiles(AppLocalizations l10n) {
    return [
      const Divider(),
      ListTile(
        leading: const Icon(Icons.dns_outlined, color: DesignTokens.secondary),
        title: Text(l10n.translate("serverAddress")),
        subtitle: Text(ApiConfig.safeBaseUrl),
        trailing: const Icon(Icons.edit_outlined, color: DesignTokens.secondary),
        onTap: () => _editServerAddress(l10n),
      ),
      ListTile(
        leading: const Icon(Icons.wifi_tethering, color: DesignTokens.secondary),
        title: Text(l10n.translate("testConnection")),
        subtitle: Text(
          _testing
              ? l10n.translate("testingConnection")
              : l10n.translate("serverAddressInUse"),
        ),
        trailing: _testing
            ? const SizedBox(
                width: 20,
                height: 20,
                child: CircularProgressIndicator(strokeWidth: 2),
              )
            : const Icon(Icons.chevron_right, color: DesignTokens.secondary),
        onTap: _testing ? null : () => _testConnection(l10n),
      ),
    ];
  }

  Future<void> _editServerAddress(AppLocalizations l10n) async {
    final controller = TextEditingController(text: ApiConfig.safeBaseUrl);
    String? errorText;

    await showDialog<void>(
      context: context,
      builder: (dialogContext) => StatefulBuilder(
        builder: (dialogContext, setDialogState) => AlertDialog(
          title: Text(l10n.translate("serverAddress")),
          content: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(l10n.translate("serverAddressHelp")),
              const SizedBox(height: 12),
              TextField(
                controller: controller,
                autofocus: true,
                autocorrect: false,
                keyboardType: TextInputType.url,
                decoration: InputDecoration(
                  hintText: "https://example.com/api/v1",
                  errorText: errorText,
                ),
              ),
            ],
          ),
          actions: [
            TextButton(
              onPressed: () async {
                try {
                  await _store.reset();
                } catch (_) {
                  if (!dialogContext.mounted) return;
                  setDialogState(() {
                    errorText = l10n.translate("errorServer");
                  });
                  return;
                }
                if (!dialogContext.mounted) return;
                Navigator.of(dialogContext).pop();
                _afterAddressChange(l10n.translate("serverAddressReset"));
              },
              child: Text(l10n.translate("reset")),
            ),
            TextButton(
              onPressed: () => Navigator.of(dialogContext).pop(),
              child: Text(l10n.translate("cancel")),
            ),
            FilledButton(
              onPressed: () async {
                final normalized = normalizeServerAddress(controller.text);
                if (normalized == null) {
                  setDialogState(() {
                    errorText = l10n.translate("serverAddressInvalid");
                  });
                  return;
                }
                try {
                  await _store.save(normalized);
                } catch (_) {
                  if (!dialogContext.mounted) return;
                  setDialogState(() {
                    errorText = l10n.translate("errorServer");
                  });
                  return;
                }
                if (!dialogContext.mounted) return;
                Navigator.of(dialogContext).pop();
                _afterAddressChange(l10n.translate("serverAddressSaved"));
              },
              child: Text(l10n.translate("save")),
            ),
          ],
        ),
      ),
    );
    controller.dispose();
  }

  void _afterAddressChange(String message) {
    if (!mounted) return;
    setState(() {});
    ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(message)));
  }

  Future<void> _testConnection(AppLocalizations l10n) async {
    final address = ApiConfig.safeBaseUrl;
    setState(() {
      _testing = true;
    });
    final result = await ApiClient().testConnection();
    if (!mounted) return;
    setState(() {
      _testing = false;
    });

    final String title;
    final String body;
    if (result.isSuccess) {
      title = l10n.translate("connectionOk");
      final version = result.value?.version ?? "";
      body = version.isEmpty
          ? address
          : "${l10n.translate("serverVersion").replaceAll("{version}", version)}\n$address";
    } else {
      title = l10n.translate("connectionFailed");
      final reason = switch (result.errorCode) {
        ApiErrorCode.network => l10n.translate("errorNetwork"),
        ApiErrorCode.timeout => l10n.translate("errorTimeout"),
        _ => l10n.translate("errorServer"),
      };
      body = "$address\n\n$reason";
    }

    await showDialog<void>(
      context: context,
      builder: (dialogContext) => AlertDialog(
        title: Text(title),
        content: Text(body),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(dialogContext).pop(),
            child: Text(l10n.translate("ok")),
          ),
        ],
      ),
    );
  }

  void _showLanguagePicker(BuildContext context, Locale currentLocale) {
    showDialog(
      context: context,
      builder: (context) => AlertDialog(
        title: Text(AppLocalizations.of(context).translate('language')),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          children: SettingsScreen.supportedLocales.map((locale) {
            return RadioListTile<Locale>(
              title: Text(AppLocalizations.of(context).translate(locale.languageCode)),
              subtitle: Text(
                locale.languageCode == 'en'
                    ? 'English'
                    : locale.languageCode == 'hi'
                        ? 'Hindi'
                        : locale.languageCode == 'mr'
                            ? 'Marathi'
                            : locale.languageCode == 'ta'
                                ? 'Tamil'
                                : locale.languageCode == 'te'
                                    ? 'Telugu'
                                    : 'Bengali',
              ),
              value: locale,
              groupValue: currentLocale,
              onChanged: (Locale? value) {
                if (value != null) {
                  // In production, persist the locale and restart the app
                  Navigator.of(context).pop();
                  showDialog(
                    context: context,
                    builder: (context) => AlertDialog(
                      title: Text(AppLocalizations.of(context).translate('language')),
                      content: Text(
                        AppLocalizations.of(context).translate(value.languageCode),
                      ),
                      actions: [
                        TextButton(
                          onPressed: () {
                            Navigator.of(context).pop();
                          },
                          child: const Text('OK'),
                        ),
                      ],
                    ),
                  );
                }
              },
              contentPadding: EdgeInsets.zero,
              activeColor: DesignTokens.secondary,
            );
          }).toList(),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(context).pop(),
            child: Text(AppLocalizations.of(context).translate('cancel')),
          ),
        ],
      ),
    );
  }
}
