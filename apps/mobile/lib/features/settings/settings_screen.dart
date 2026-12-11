import "package:flutter/material.dart";
import "package:go_router/go_router.dart";
import "../../core/theme.dart";
import "../../core/api_client.dart";
import "../../l10n/localizations.dart";

class SettingsScreen extends StatelessWidget {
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
  Widget build(BuildContext context) {
    final currentLocale = Localizations.localeOf(context);

    return Scaffold(
      appBar: AppBar(title: const Text("Settings")),
      body: ListView(
        padding: const EdgeInsets.symmetric(vertical: 8),
        children: [
          ListTile(
            title: Text(AppLocalizations.of(context).translate('language')),
            subtitle: Text(
              AppLocalizations.of(context).translate(
                currentLocale.languageCode,
              ),
            ),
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
          const Divider(),
          ListTile(
            title: Text(
              AppLocalizations.of(context).translate("signOut"),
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

  void _showLanguagePicker(BuildContext context, Locale currentLocale) {
    showDialog(
      context: context,
      builder: (context) => AlertDialog(
        title: Text(AppLocalizations.of(context).translate('language')),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          children: SettingsScreen.supportedLocales.map((locale) {
            final isSelected = locale.languageCode == currentLocale.languageCode;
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
