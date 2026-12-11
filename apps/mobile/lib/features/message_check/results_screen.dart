import "package:flutter/material.dart";
import "package:go_router/go_router.dart";
import "../../core/api_client.dart";
import "../../core/api_errors.dart";
import "../../core/theme.dart";
import "../../l10n/localizations.dart";
import "models.dart";

class ResultsScreen extends StatefulWidget {
  final String checkId;
  final String? checkType;
  const ResultsScreen({
    super.key,
    required this.checkId,
    this.checkType,
  });

  @override
  State<ResultsScreen> createState() => _ResultsScreenState();
}

class _ResultsScreenState extends State<ResultsScreen> {
  CheckResult? _result;
  ApiErrorCode? _errorCode;
  bool _isLoading = true;
  int? _feedbackRating;
  bool _feedbackSaved = false;

  @override
  void initState() {
    super.initState();
    _loadResult();
  }

  Future<void> _loadResult() async {
    final cached = ApiClient.getCachedResult(widget.checkId);
    if (cached != null) {
      setState(() {
        _result = cached;
        _errorCode = null;
        _isLoading = false;
      });
      return;
    }

    setState(() {
      _isLoading = true;
      _errorCode = null;
    });

    final response =
        await ApiClient.forContext(context).getCheck(widget.checkId);
    if (!mounted) return;

    setState(() {
      _isLoading = false;
      if (response.isFailure) {
        _errorCode = response.errorCode;
      } else {
        _result = response.value;
      }
    });
  }

  String _headline(AppLocalizations l10n, CheckResult result) {
    switch (result.classification) {
      case "high_risk":
        return l10n.translate("highRisk");
      case "suspicious":
        return l10n.translate("suspicious");
      case "uncertain":
        return l10n.translate("uncertain");
      case "no_known_warning_found":
        return l10n.translate("noKnownWarning");
      default:
        return l10n.translate("resultTitle");
    }
  }

  Color _headlineColor(CheckResult result) {
    switch (result.classification) {
      case "high_risk":
        return DesignTokens.danger;
      case "suspicious":
        return DesignTokens.warning;
      case "uncertain":
        return DesignTokens.secondary;
      case "no_known_warning_found":
        return DesignTokens.success;
      default:
        return DesignTokens.secondary;
    }
  }

  void _saveFeedback(int rating) {
    if (_feedbackSaved) return;
    setState(() {
      _feedbackRating = rating;
      _feedbackSaved = true;
    });
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final result = _result;

    return Scaffold(
      appBar: AppBar(title: Text(l10n.translate("resultTitle"))),
      body: SafeArea(
        child: _isLoading
            ? const Center(child: CircularProgressIndicator())
            : _errorCode != null || result == null
                ? _errorView(l10n)
                : _resultView(l10n, result),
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
            const Icon(Icons.error_outline, size: 48, color: DesignTokens.danger),
            const SizedBox(height: 12),
            Text(
              l10n.translate("errorCouldNotLoadResult"),
              style: Theme.of(context).textTheme.titleLarge,
              textAlign: TextAlign.center,
            ),
            const SizedBox(height: 8),
            Text(
              apiErrorText(l10n, _errorCode),
              style: Theme.of(context).textTheme.bodyMedium,
              textAlign: TextAlign.center,
            ),
            const SizedBox(height: 24),
            ElevatedButton(
              onPressed: _loadResult,
              child: Text(l10n.translate("retry")),
            ),
            const SizedBox(height: 8),
            OutlinedButton(
              onPressed: () => context.go("/home"),
              child: Text(l10n.translate("goHome")),
            ),
          ],
        ),
      ),
    );
  }

  Widget _resultView(AppLocalizations l10n, CheckResult result) {
    final headlineColor = _headlineColor(result);
    final headline = _headline(l10n, result);

    return RefreshIndicator(
      onRefresh: _loadResult,
      child: SingleChildScrollView(
        physics: const AlwaysScrollableScrollPhysics(),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Container(
              width: double.infinity,
              margin: const EdgeInsets.all(16),
              padding: const EdgeInsets.all(18),
              decoration: BoxDecoration(
                color: headlineColor.withOpacity(0.12),
                borderRadius: BorderRadius.circular(16),
                border: Border.all(color: headlineColor, width: 1.5),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    headline,
                    style: Theme.of(context).textTheme.headlineSmall?.copyWith(
                          color: headlineColor,
                          fontWeight: FontWeight.w700,
                        ),
                  ),
                  const SizedBox(height: 6),
                  _ConfidenceChip(confidence: result.confidence),
                  const SizedBox(height: 12),
                  Text(
                    result.summary,
                    style: Theme.of(context).textTheme.bodyLarge,
                  ),
                  const SizedBox(height: 12),
                  OutlinedButton(
                    onPressed: () => context.go("/home"),
                    child: Text(l10n.translate("runAnotherCheck")),
                  ),
                ],
              ),
            ),
            Padding(
              padding: const EdgeInsets.all(20),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    l10n.translate("whyThisResult"),
                    style: Theme.of(context).textTheme.titleLarge,
                  ),
                  const SizedBox(height: 12),
                  if (result.signals.isEmpty)
                    Card(
                      child: Padding(
                        padding: const EdgeInsets.all(16),
                        child: Text(
                          l10n.translate("noWarningSignFound"),
                          style: Theme.of(context).textTheme.bodyLarge,
                        ),
                      ),
                    )
                  else
                    ...result.signals.map((s) => _SignalCard(signal: s)),
                  const SizedBox(height: 20),
                  Text(
                    l10n.translate("whatToDoNow"),
                    style: Theme.of(context).textTheme.titleLarge,
                  ),
                  const SizedBox(height: 12),
                  ...result.recommendedActions.map((a) => _ActionCard(text: a)),
                  const SizedBox(height: 20),
                  Text(
                    l10n.translate("whatWeCouldNotCheck"),
                    style: Theme.of(context).textTheme.titleLarge,
                  ),
                  const SizedBox(height: 12),
                  if (result.limitations.isEmpty)
                    Card(
                      child: Padding(
                        padding: const EdgeInsets.all(16),
                        child: Text(
                          l10n.translate("checkAllClear"),
                          style: Theme.of(context).textTheme.bodyLarge,
                        ),
                      ),
                    )
                  else
                    ...result.limitations.map((l) => _LimitationCard(text: l)),
                  const SizedBox(height: 24),
                  _FeedbackButton(
                    checkId: result.checkId,
                    currentRating: _feedbackRating,
                    saved: _feedbackSaved,
                    onSave: _saveFeedback,
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _ConfidenceChip extends StatelessWidget {
  final String confidence;
  const _ConfidenceChip({required this.confidence});

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    String label;
    switch (confidence) {
      case "high":
        label = l10n.translate("confidenceHigh");
        break;
      case "medium":
        label = l10n.translate("confidenceMedium");
        break;
      case "low":
        label = l10n.translate("confidenceLow");
        break;
      default:
        label = l10n.translate("confidenceLow");
    }
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
      decoration: BoxDecoration(
        color: Theme.of(context).colorScheme.secondary.withOpacity(0.12),
        borderRadius: BorderRadius.circular(12),
      ),
      child: Text(
        label,
        style: Theme.of(context).textTheme.bodySmall?.copyWith(
              color: Theme.of(context).colorScheme.secondary,
            ),
      ),
    );
  }
}

class _SignalCard extends StatelessWidget {
  final ResultSignal signal;
  const _SignalCard({required this.signal});

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final severityColor = _severityColor(signal.severity);

    return Card(
      margin: const EdgeInsets.only(bottom: 8),
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Container(
                  width: 8,
                  height: 8,
                  decoration: BoxDecoration(
                    color: severityColor,
                    shape: BoxShape.circle,
                  ),
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: Text(
                    _labelFor(l10n, signal.type),
                    style: Theme.of(context).textTheme.titleMedium,
                  ),
                ),
                Chip(
                  label: Text(
                    _severityLabel(l10n, signal.severity),
                    style: TextStyle(fontSize: 12, color: severityColor),
                  ),
                  backgroundColor: severityColor.withOpacity(0.12),
                  side: BorderSide.none,
                  materialTapTargetSize: MaterialTapTargetSize.shrinkWrap,
                  padding: EdgeInsets.zero,
                  visualDensity: VisualDensity.compact,
                ),
              ],
            ),
            const SizedBox(height: 8),
            Text(
              signal.explanation,
              style: Theme.of(context).textTheme.bodyMedium,
            ),
            const SizedBox(height: 8),
            Row(
              children: [
                const Icon(Icons.source, size: 14, color: DesignTokens.secondary),
                const SizedBox(width: 6),
                Expanded(
                  child: Text(
                    l10n
                        .translate("fromSource")
                        .replaceAll("{source}", signal.source),
                    style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                          color: DesignTokens.secondary,
                          fontSize: 13,
                        ),
                  ),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }

  Color _severityColor(String severity) {
    switch (severity) {
      case "high":
        return DesignTokens.danger;
      case "medium":
        return DesignTokens.warning;
      case "low":
      default:
        return DesignTokens.secondary;
    }
  }

  String _severityLabel(AppLocalizations l10n, String severity) {
    switch (severity) {
      case "high":
        return l10n.translate("severityHigh");
      case "medium":
        return l10n.translate("severityMedium");
      case "low":
      default:
        return l10n.translate("severityLow");
    }
  }

  String _labelFor(AppLocalizations l10n, String type) {
    const keys = {
      "known_malicious_url": "signalKnownMaliciousUrl",
      "domain_impersonation": "signalDomainImpersonation",
      "lookalike_domain": "signalLookalikeDomain",
      "credential_request": "signalCredentialRequest",
      "payment_pressure": "signalPaymentPressure",
      "recruitment_fee": "signalRecruitmentFee",
      "qr_payment_intent": "signalQrPaymentIntent",
      "suspicious_contact": "signalSuspiciousContact",
      "document_inconsistency": "signalDocumentInconsistency",
      "urgent_account_claim": "signalUrgentAccountClaim",
      "unexpected_payment_request": "signalUnexpectedPaymentRequest",
      "suspicious_recruitment_link": "signalSuspiciousRecruitmentLink",
      "company_domain_mismatch": "signalCompanyDomainMismatch",
      "generic_sender": "signalGenericSender",
      "shortened_url": "signalShortenedUrl",
    };
    final key = keys[type];
    return key == null ? type : l10n.translate(key);
  }
}

class _LimitationCard extends StatelessWidget {
  final String text;
  const _LimitationCard({required this.text});

  @override
  Widget build(BuildContext context) {
    return Card(
      margin: const EdgeInsets.only(bottom: 8),
      color: DesignTokens.elevated,
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Icon(Icons.warning_amber_outlined,
                color: DesignTokens.warning, size: 20),
            const SizedBox(width: 12),
            Expanded(
              child: Text(
                text,
                style: Theme.of(context).textTheme.bodyMedium,
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _ActionCard extends StatelessWidget {
  final String text;
  const _ActionCard({required this.text});

  @override
  Widget build(BuildContext context) {
    return Card(
      margin: const EdgeInsets.only(bottom: 8),
      child: ListTile(
        leading: const Icon(Icons.check_circle_outline,
            color: DesignTokens.success, size: 24),
        title: Text(
          text,
          style: Theme.of(context).textTheme.bodyLarge,
        ),
        dense: true,
      ),
    );
  }
}

class _FeedbackButton extends StatefulWidget {
  final String checkId;
  final int? currentRating;
  final bool saved;
  final void Function(int) onSave;

  const _FeedbackButton({
    required this.checkId,
    this.currentRating,
    required this.saved,
    required this.onSave,
  });

  @override
  State<_FeedbackButton> createState() => _FeedbackButtonState();
}

class _FeedbackButtonState extends State<_FeedbackButton> {
  int? _currentRating;

  @override
  void initState() {
    super.initState();
    _currentRating = widget.currentRating;
  }

  void _showDialog() {
    final l10n = AppLocalizations.of(context);
    showDialog(
      context: context,
      builder: (dialogContext) => AlertDialog(
        title: Text(l10n.translate("feedbackTitle")),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(l10n.translate("feedbackBody")),
            const SizedBox(height: 16),
            Text(
              l10n.translate("feedbackRatingPrompt"),
              style: const TextStyle(fontWeight: FontWeight.w500),
            ),
            const SizedBox(height: 12),
            Row(
              mainAxisAlignment: MainAxisAlignment.center,
              children: List.generate(5, (index) {
                final star = index + 1;
                return IconButton(
                  icon: Icon(
                    star <= (_currentRating ?? 0)
                        ? Icons.star
                        : Icons.star_border,
                    color: DesignTokens.warning,
                    size: 40,
                  ),
                  onPressed: () {
                    setState(() {
                      _currentRating = star;
                    });
                  },
                );
              }),
            ),
            const SizedBox(height: 8),
            Text(
              l10n.translate("feedbackScale"),
              style: Theme.of(context).textTheme.bodySmall,
            ),
          ],
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(dialogContext).pop(),
            child: Text(l10n.translate("cancel")),
          ),
          ElevatedButton(
            onPressed: _currentRating == null
                ? null
                : () {
                    widget.onSave(_currentRating!);
                    Navigator.of(dialogContext).pop();
                  },
            child: Text(l10n.translate("sendFeedback")),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              l10n.translate("feedbackTitle"),
              style: Theme.of(context).textTheme.titleMedium,
            ),
            const SizedBox(height: 8),
            Text(
              l10n.translate("feedbackBody"),
              style: Theme.of(context).textTheme.bodyMedium,
            ),
            const SizedBox(height: 12),
            OutlinedButton.icon(
              onPressed: widget.saved ? null : _showDialog,
              icon: Icon(
                widget.saved ? Icons.check : Icons.rate_review,
                color: widget.saved ? DesignTokens.success : null,
              ),
              label: Text(
                widget.saved
                    ? l10n.translate("feedbackSent")
                    : (_currentRating != null
                        ? l10n.translate("rateThisResult")
                        : l10n.translate("feedbackRatingPrompt")),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
