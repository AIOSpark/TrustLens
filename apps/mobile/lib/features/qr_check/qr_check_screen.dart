import "package:flutter/material.dart";
import "package:go_router/go_router.dart";

import "../../core/api_client.dart";
import "../../core/api_errors.dart";
import "../../core/theme.dart";
import "../../l10n/localizations.dart";

class QRCheckScreen extends StatefulWidget {
  const QRCheckScreen({super.key});

  @override
  State<QRCheckScreen> createState() => _QRCheckScreenState();
}

class _QRCheckScreenState extends State<QRCheckScreen> {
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
    final payload = _controller.text.trim();
    if (payload.isEmpty) {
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
    final response = await ApiClient.forContext(context).checkQr(
      payload: payload,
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
        ? l10n.translate("pleasePasteQr")
        : (_errorCode == null ? null : apiErrorText(l10n, _errorCode));

    return Scaffold(
      appBar: AppBar(title: Text(l10n.translate("checkQR"))),
      body: SafeArea(
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  const Icon(Icons.qr_code_2, color: DesignTokens.secondary),
                  const SizedBox(width: 8),
                  Expanded(
                    child: Text(
                      l10n.translate("qrPasteHint"),
                      style: Theme.of(context).textTheme.titleMedium,
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 4),
              Text(
                l10n.translate("qrPasteExample"),
                style: Theme.of(context).textTheme.bodyMedium,
              ),
              const SizedBox(height: 4),
              Text(
                l10n.translate("qrScanUnavailable"),
                style: Theme.of(context).textTheme.bodySmall,
              ),
              const SizedBox(height: 16),
              Expanded(
                child: TextField(
                  controller: _controller,
                  maxLines: null,
                  minLines: 6,
                  keyboardType: TextInputType.multiline,
                  textInputAction: TextInputAction.newline,
                  decoration: InputDecoration(
                    hintText: l10n.translate("qrTextHint"),
                  ),
                ),
              ),
              const SizedBox(height: 16),
              Row(
                children: [
                  Expanded(
                    child: OutlinedButton(
                      onPressed: _checking ? null : () => context.pop(),
                      child: Text(l10n.translate("back")),
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: ElevatedButton(
                      onPressed: _checking ? null : _runCheck,
                      child: _checking
                          ? const SizedBox(
                              width: 20,
                              height: 20,
                              child: CircularProgressIndicator(
                                strokeWidth: 2,
                                color: DesignTokens.text,
                              ),
                            )
                          : Text(l10n.translate("checkButton")),
                    ),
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
                const SizedBox(height: 12),
                Container(
                  padding: const EdgeInsets.all(12),
                  decoration: BoxDecoration(
                    color: DesignTokens.elevated,
                    borderRadius: BorderRadius.circular(12),
                    border: Border.all(color: DesignTokens.border),
                  ),
                  child: Row(
                    children: [
                      const Icon(Icons.info_outline,
                          color: DesignTokens.secondary, size: 20),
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
              ],
            ],
          ),
        ),
      ),
    );
  }
}
