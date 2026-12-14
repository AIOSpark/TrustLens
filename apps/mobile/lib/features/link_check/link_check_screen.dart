import "package:flutter/material.dart";
import "package:go_router/go_router.dart";
import "../../core/api_client.dart";
import "../../core/api_errors.dart";
import "../../core/share_intent_store.dart";
import "../../core/theme.dart";
import "../../l10n/localizations.dart";

class LinkCheckScreen extends StatefulWidget {
  final String? initialUrl;
  const LinkCheckScreen({super.key, this.initialUrl});

  @override
  State<LinkCheckScreen> createState() => _LinkCheckScreenState();
}

class _LinkCheckScreenState extends State<LinkCheckScreen> {
  final _urlController = TextEditingController();
  final _focusNode = FocusNode();
  bool _saveHistory = false;
  bool _showEmptyError = false;
  ApiErrorCode? _errorCode;
  bool _isLoading = false;

  @override
  void initState() {
    super.initState();
    if (widget.initialUrl != null) {
      _urlController.text = widget.initialUrl!;
      ShareIntentStore.clear();
    } else {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        final pending = ShareIntentStore.data;
        final isUrl = ShareIntentStore.isUrl;
        if (pending != null && isUrl == true) {
          _urlController.text = pending;
          ShareIntentStore.clear();
        }
      });
    }
  }

  @override
  void dispose() {
    _urlController.dispose();
    _focusNode.dispose();
    super.dispose();
  }

  Future<void> _runCheck() async {
    final url = _urlController.text.trim();
    if (url.isEmpty) {
      setState(() {
        _showEmptyError = true;
        _errorCode = null;
      });
      return;
    }

    setState(() {
      _isLoading = true;
      _showEmptyError = false;
      _errorCode = null;
    });

    final locale = Localizations.localeOf(context).languageCode;
    final response = await ApiClient.forContext(context).checkUrl(
      url: url,
      language: locale,
      saveHistory: _saveHistory,
    );

    if (!mounted) return;
    if (response.isFailure) {
      setState(() {
        _isLoading = false;
        _errorCode = response.errorCode;
      });
      return;
    }

    final id = response.checkId ?? response.value!.checkId;
    if (id.isEmpty) {
      setState(() {
        _isLoading = false;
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
        ? l10n.translate("pleasePasteLink")
        : (_errorCode == null ? null : apiErrorText(l10n, _errorCode));

    return Scaffold(
      appBar: AppBar(title: Text(l10n.translate("checkLink"))),
      body: SafeArea(
        child: Padding(
          padding: const EdgeInsets.all(20),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Icon(Icons.link, size: 48, color: DesignTokens.secondary),
              const SizedBox(height: 12),
              Text(
                l10n.translate("checkLink"),
                style: Theme.of(context).textTheme.titleLarge,
              ),
              const SizedBox(height: 8),
              Text(
                l10n.translate("pasteLink"),
                style: Theme.of(context).textTheme.bodyMedium,
              ),
              const SizedBox(height: 24),
              TextField(
                controller: _urlController,
                focusNode: _focusNode,
                decoration: const InputDecoration(
                  hintText: "https://example.com/...",
                  border: OutlineInputBorder(),
                ),
                keyboardType: TextInputType.url,
                onSubmitted: (_) => _runCheck(),
              ),
              const SizedBox(height: 16),
              Row(
                children: [
                  Expanded(
                    child: ElevatedButton.icon(
                      onPressed: _isLoading ? null : _runCheck,
                      icon: _isLoading
                          ? const SizedBox(
                              width: 20,
                              height: 20,
                              child: CircularProgressIndicator(strokeWidth: 2),
                            )
                          : const Icon(Icons.search),
                      label: Text(
                        _isLoading
                            ? l10n.translate("checking")
                            : l10n.translate("checkButton"),
                      ),
                    ),
                  ),
                  const SizedBox(width: 12),
                  OutlinedButton(
                    onPressed: _isLoading ? null : () => context.pop(),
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
                                onPressed: _isLoading ? null : _runCheck,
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
