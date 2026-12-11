import "package:flutter/material.dart";
import "package:go_router/go_router.dart";
import "../../core/api_client.dart";
import "../../core/api_errors.dart";
import "../../core/api_models.dart";
import "../../core/theme.dart";
import "../../l10n/localizations.dart";

class HistoryScreen extends StatefulWidget {
  const HistoryScreen({super.key});

  @override
  State<HistoryScreen> createState() => _HistoryScreenState();
}

class _HistoryScreenState extends State<HistoryScreen> {
  List<CheckHistoryItem>? _items;
  ApiErrorCode? _errorCode;
  bool _loading = true;
  bool _deleting = false;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() {
      _loading = true;
      _errorCode = null;
    });

    final response = await ApiClient.forContext(context).getHistory();
    if (!mounted) return;

    setState(() {
      _loading = false;
      if (response.isFailure) {
        _errorCode = response.errorCode;
      } else {
        _items = response.value;
      }
    });
  }

  Future<void> _deleteAll() async {
    final l10n = AppLocalizations.of(context);
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (dialogContext) => AlertDialog(
        title: Text(l10n.translate("deleteAllHistory")),
        content: Text(l10n.translate("deleteAllHistoryConfirm")),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(dialogContext).pop(false),
            child: Text(l10n.translate("cancel")),
          ),
          ElevatedButton(
            onPressed: () => Navigator.of(dialogContext).pop(true),
            child: Text(l10n.translate("delete")),
          ),
        ],
      ),
    );

    if (confirmed != true || !mounted) return;

    setState(() => _deleting = true);
    final response = await ApiClient.forContext(context).deleteAllHistory();
    if (!mounted) return;

    setState(() => _deleting = false);
    if (response.isFailure) {
      _showMessage(apiErrorText(l10n, response.errorCode));
      return;
    }
    _showMessage(l10n.translate("historyDeleted"));
    await _load();
  }

  void _showMessage(String message) {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text(message)),
    );
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final items = _items ?? const <CheckHistoryItem>[];

    return Scaffold(
      appBar: AppBar(
        title: Text(l10n.translate("history")),
        actions: [
          if (!_loading && _errorCode == null && items.isNotEmpty)
            IconButton(
              icon: const Icon(Icons.delete_outline),
              tooltip: l10n.translate("deleteAllHistory"),
              onPressed: _deleting ? null : _deleteAll,
            ),
        ],
      ),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : _errorCode != null
              ? _errorView(l10n)
              : items.isEmpty
                  ? _emptyView(l10n)
                  : RefreshIndicator(
                      onRefresh: _load,
                      child: ListView.builder(
                        padding: const EdgeInsets.all(16),
                        itemCount: items.length,
                        itemBuilder: (context, index) =>
                            _historyCard(l10n, items[index]),
                      ),
                    ),
    );
  }

  Widget _errorView(AppLocalizations l10n) {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(24),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const Icon(Icons.warning_amber_rounded,
                size: 48, color: DesignTokens.warning),
            const SizedBox(height: 16),
            Text(
              l10n.translate("historyError"),
              style: Theme.of(context).textTheme.titleLarge,
              textAlign: TextAlign.center,
            ),
            const SizedBox(height: 8),
            Text(
              apiErrorText(l10n, _errorCode),
              style: Theme.of(context).textTheme.bodyMedium,
              textAlign: TextAlign.center,
            ),
            const SizedBox(height: 20),
            OutlinedButton.icon(
              onPressed: _load,
              icon: const Icon(Icons.refresh),
              label: Text(l10n.translate("retry")),
            ),
          ],
        ),
      ),
    );
  }

  Widget _emptyView(AppLocalizations l10n) {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(24),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const Icon(Icons.history, size: 48, color: DesignTokens.secondary),
            const SizedBox(height: 12),
            Text(
              l10n.translate("historyEmpty"),
              style: Theme.of(context).textTheme.titleLarge,
              textAlign: TextAlign.center,
            ),
            const SizedBox(height: 8),
            Text(
              l10n.translate("historyEmptyBody"),
              style: Theme.of(context).textTheme.bodyMedium,
              textAlign: TextAlign.center,
            ),
          ],
        ),
      ),
    );
  }

  Widget _historyCard(AppLocalizations l10n, CheckHistoryItem item) {
    final color = resultColorFor(item.classification);
    final title = item.summary.isNotEmpty
        ? item.summary
        : _typeLabel(l10n, item.type);

    return Card(
      margin: const EdgeInsets.only(bottom: 8),
      child: ListTile(
        onTap: () => context.push("/results/${item.checkId}"),
        leading: Container(
          width: 40,
          height: 40,
          decoration: BoxDecoration(
            color: color.withOpacity(0.15),
            borderRadius: BorderRadius.circular(10),
          ),
          child: Icon(_iconForType(item.type), color: color, size: 22),
        ),
        title: Text(
          title,
          maxLines: 2,
          overflow: TextOverflow.ellipsis,
          style: Theme.of(context).textTheme.titleMedium,
        ),
        subtitle: Padding(
          padding: const EdgeInsets.only(top: 4),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Container(
                    width: 8,
                    height: 8,
                    decoration: BoxDecoration(
                      color: color,
                      shape: BoxShape.circle,
                    ),
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: Text(
                      "${_classLabel(l10n, item.classification)} · "
                      "${_typeLabel(l10n, item.type)}",
                      style: Theme.of(context)
                          .textTheme
                          .bodyMedium
                          ?.copyWith(color: color),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 2),
              Text(
                _formatDate(item.createdAt),
                style: Theme.of(context).textTheme.bodySmall?.copyWith(
                      color: DesignTokens.secondary,
                    ),
              ),
            ],
          ),
        ),
        trailing: const Icon(Icons.chevron_right, color: DesignTokens.secondary),
      ),
    );
  }

  String _typeLabel(AppLocalizations l10n, String type) {
    switch (type) {
      case "message":
        return l10n.translate("typeMessage");
      case "url":
        return l10n.translate("typeLink");
      case "qr":
        return l10n.translate("typeQr");
      case "document":
        return l10n.translate("typeDocument");
      case "phone":
        return l10n.translate("typePhone");
      case "job_offer":
        return l10n.translate("typeJobOffer");
      default:
        return type;
    }
  }

  String _classLabel(AppLocalizations l10n, String classification) {
    switch (classification) {
      case "high_risk":
        return l10n.translate("classHighRisk");
      case "suspicious":
        return l10n.translate("classSuspicious");
      case "uncertain":
        return l10n.translate("classUncertain");
      case "no_known_warning_found":
        return l10n.translate("classNoWarning");
      default:
        return classification;
    }
  }

  IconData _iconForType(String type) {
    switch (type) {
      case "message":
        return Icons.message;
      case "url":
        return Icons.link;
      case "qr":
        return Icons.qr_code;
      case "document":
        return Icons.description;
      case "phone":
        return Icons.phone;
      case "job_offer":
        return Icons.work;
      default:
        return Icons.help_outline;
    }
  }

  String _formatDate(String isoString) {
    final date = DateTime.tryParse(isoString);
    if (date == null) return isoString;
    final local = date.toLocal();
    String two(int value) => value.toString().padLeft(2, "0");
    return "${two(local.day)}/${two(local.month)}/${local.year} "
        "${two(local.hour)}:${two(local.minute)}";
  }
}
