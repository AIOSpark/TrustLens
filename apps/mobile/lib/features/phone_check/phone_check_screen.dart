import "package:flutter/material.dart";
import "package:go_router/go_router.dart";
import "../../core/api_client.dart";
import "../../core/api_errors.dart";
import "../../core/theme.dart";
import "../../l10n/localizations.dart";

class PhoneCheckScreen extends StatefulWidget {
  const PhoneCheckScreen({super.key});

  @override
  State<PhoneCheckScreen> createState() => _PhoneCheckScreenState();
}

class _PhoneCheckScreenState extends State<PhoneCheckScreen> {
  final _controller = TextEditingController();
  bool _saveHistory = false;
  bool _checking = false;
  bool _showEmptyError = false;
  ApiErrorCode? _errorCode;

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  Future<void> _runCheck() async {
    final phoneNumber = _controller.text.trim();
    if (phoneNumber.isEmpty) {
      setState(() {
        _showEmptyError = true;
        _errorCode = null;
      });
      return;
    }

    setState(() {
      _checking = true;
      _showEmptyError = false;
      _errorCode = null;
    });

    final locale = Localizations.localeOf(context).languageCode;
    final response = await ApiClient.forContext(context).checkPhone(
      phoneNumber: phoneNumber,
      language: locale,
      saveHistory: _saveHistory,
    );

    if (!mounted) return;
    if (response.isFailure) {
      setState(() {
        _checking = false;
        _errorCode = response.errorCode;
      });
      return;
    }

    final id = response.checkId ?? response.value!.checkId;
    if (id.isEmpty) {
      setState(() {
        _checking = false;
        _errorCode = ApiErrorCode.server;
      });
      return;
    }
    ApiClient.cacheResult(id, response.value!);
    context.go("/results/$id");
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final errorText = _showEmptyError
        ? l10n.translate("pleaseEnterPhone")
        : (_errorCode == null ? null : apiErrorText(l10n, _errorCode));

    return Scaffold(
      appBar: AppBar(title: Text(l10n.translate("checkPhone"))),
      body: SafeArea(
        child: Padding(
          padding: const EdgeInsets.all(20),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Icon(Icons.phone, size: 48, color: DesignTokens.secondary),
              const SizedBox(height: 12),
              Text(
                l10n.translate("checkPhone"),
                style: Theme.of(context).textTheme.titleLarge,
              ),
              const SizedBox(height: 8),
              Text(
                l10n.translate("phonePasteHint"),
                style: Theme.of(context).textTheme.bodyMedium,
              ),
              const SizedBox(height: 4),
              Text(
                l10n.translate("phonePasteExample"),
                style: Theme.of(context).textTheme.bodyMedium,
              ),
              const SizedBox(height: 24),
              TextField(
                controller: _controller,
                decoration: InputDecoration(
                  hintText: l10n.translate("phoneNumberHint"),
                  border: const OutlineInputBorder(),
                ),
                keyboardType: TextInputType.phone,
                onSubmitted: (_) => _runCheck(),
              ),
              const SizedBox(height: 16),
              Row(
                children: [
                  Expanded(
                    child: ElevatedButton.icon(
                      onPressed: _checking ? null : _runCheck,
                      icon: _checking
                          ? const SizedBox(
                              width: 20,
                              height: 20,
                              child: CircularProgressIndicator(strokeWidth: 2),
                            )
                          : const Icon(Icons.search),
                      label: Text(
                        _checking
                            ? l10n.translate("checking")
                            : l10n.translate("checkButton"),
                      ),
                    ),
                  ),
                  const SizedBox(width: 12),
                  OutlinedButton(
                    onPressed: _checking ? null : () => context.pop(),
                    child: Text(l10n.translate("back")),
                  ),
                ],
              ),
              const SizedBox(height: 8),
              CheckboxListTile(
                value: _saveHistory,
                onChanged: (value) =>
                    setState(() => _saveHistory = value ?? false),
                title: Text(l10n.translate("saveHistory")),
                contentPadding: EdgeInsets.zero,
                dense: true,
              ),
              if (errorText != null) ...[
                const SizedBox(height: 16),
                Card(
                  color: DesignTokens.warning.withOpacity(0.12),
                  child: Padding(
                    padding: const EdgeInsets.all(16),
                    child: Row(
                      children: [
                        const Icon(Icons.warning_amber_outlined,
                            color: DesignTokens.warning, size: 20),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                errorText,
                                style: Theme.of(context).textTheme.bodyMedium,
                              ),
                              TextButton.icon(
                                onPressed: _checking ? null : _runCheck,
                                icon: const Icon(Icons.refresh, size: 18),
                                label: Text(l10n.translate("retry")),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              ],
            ],
          ),
        ),
      ),
    );
  }
}
