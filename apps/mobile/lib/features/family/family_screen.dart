import "package:flutter/material.dart";
import "package:flutter/services.dart";
import "../../core/api_client.dart";
import "../../core/api_errors.dart";
import "../../core/api_models.dart";
import "../../core/app_state.dart";
import "../../core/theme.dart";
import "../../l10n/localizations.dart";

class FamilyScreen extends StatefulWidget {
  const FamilyScreen({super.key});

  @override
  State<FamilyScreen> createState() => _FamilyScreenState();
}

class _FamilyScreenState extends State<FamilyScreen> {
  List<FamilyCircle> _circles = [];
  final Map<String, List<FamilyMember>> _members = {};
  final Map<String, List<FamilyAlert>> _alerts = {};
  bool _loading = true;
  ApiErrorCode? _errorCode;

  String? get _userId => AppStateProvider.read(context)?.appState?.userId;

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

    final api = ApiClient.forContext(context);
    final response = await api.getCircles();
    if (!mounted) return;

    if (response.isFailure) {
      setState(() {
        _loading = false;
        _errorCode = response.errorCode;
      });
      return;
    }

    final circles = response.value!;
    final members = <String, List<FamilyMember>>{};
    final alerts = <String, List<FamilyAlert>>{};
    for (final circle in circles) {
      final memberResponse = await api.getMembers(circle.id);
      if (memberResponse.isSuccess) {
        members[circle.id] = memberResponse.value!;
      }
      final alertResponse = await api.getAlerts(circle.id);
      if (alertResponse.isSuccess) {
        alerts[circle.id] = alertResponse.value!;
      }
    }

    if (!mounted) return;
    setState(() {
      _loading = false;
      _circles = circles;
      _members
        ..clear()
        ..addAll(members);
      _alerts
        ..clear()
        ..addAll(alerts);
    });
  }

  Future<void> _createCircle() async {
    final l10n = AppLocalizations.of(context);
    final controller = TextEditingController();
    final name = await showDialog<String>(
      context: context,
      builder: (dialogContext) => AlertDialog(
        title: Text(l10n.translate("createCircle")),
        content: TextField(
          controller: controller,
          autofocus: true,
          decoration: InputDecoration(
            labelText: l10n.translate("circleName"),
          ),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(dialogContext).pop(),
            child: Text(l10n.translate("cancel")),
          ),
          ElevatedButton(
            onPressed: () =>
                Navigator.of(dialogContext).pop(controller.text.trim()),
            child: Text(l10n.translate("create")),
          ),
        ],
      ),
    );
    controller.dispose();

    if (name == null || name.isEmpty || !mounted) return;

    final response = await ApiClient.forContext(context).createCircle(name);
    if (!mounted) return;
    if (response.isFailure) {
      _showMessage(apiErrorText(l10n, response.errorCode));
      return;
    }
    _showMessage(l10n.translate("circleCreated"));
    await _load();
  }

  Future<void> _joinCircle() async {
    final l10n = AppLocalizations.of(context);
    final controller = TextEditingController();
    final code = await showDialog<String>(
      context: context,
      builder: (dialogContext) => AlertDialog(
        title: Text(l10n.translate("joinCircle")),
        content: TextField(
          controller: controller,
          autofocus: true,
          textCapitalization: TextCapitalization.characters,
          decoration: InputDecoration(
            labelText: l10n.translate("enterInviteCode"),
          ),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(dialogContext).pop(),
            child: Text(l10n.translate("cancel")),
          ),
          ElevatedButton(
            onPressed: () =>
                Navigator.of(dialogContext).pop(controller.text.trim()),
            child: Text(l10n.translate("join")),
          ),
        ],
      ),
    );
    controller.dispose();

    if (code == null || code.isEmpty || !mounted) return;

    final response = await ApiClient.forContext(context).joinCircle(code);
    if (!mounted) return;
    if (response.isFailure) {
      _showMessage(apiErrorText(l10n, response.errorCode));
      return;
    }
    _showMessage(l10n.translate("joinedCircle"));
    await _load();
  }

  Future<void> _leaveCircle(FamilyCircle circle) async {
    final l10n = AppLocalizations.of(context);
    final response = await ApiClient.forContext(context).leaveCircle(circle.id);
    if (!mounted) return;
    if (response.isFailure) {
      _showMessage(apiErrorText(l10n, response.errorCode));
      return;
    }
    _showMessage(l10n.translate("leftCircle"));
    await _load();
  }

  Future<void> _deleteCircle(FamilyCircle circle) async {
    final l10n = AppLocalizations.of(context);
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (dialogContext) => AlertDialog(
        title: Text(l10n.translate("deleteCircle")),
        content: Text(l10n.translate("deleteCircleConfirm")),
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

    final response = await ApiClient.forContext(context).deleteCircle(circle.id);
    if (!mounted) return;
    if (response.isFailure) {
      _showMessage(apiErrorText(l10n, response.errorCode));
      return;
    }
    _showMessage(l10n.translate("circleDeleted"));
    await _load();
  }

  Future<void> _removeMember(
    FamilyCircle circle,
    FamilyMember member,
  ) async {
    final l10n = AppLocalizations.of(context);
    final response =
        await ApiClient.forContext(context).removeMember(circle.id, member.id);
    if (!mounted) return;
    if (response.isFailure) {
      _showMessage(apiErrorText(l10n, response.errorCode));
      return;
    }
    _showMessage(l10n.translate("memberRemoved"));
    await _load();
  }

  Future<void> _toggleShare(
    FamilyCircle circle,
    FamilyAlert alert,
    bool shareContent,
  ) async {
    final l10n = AppLocalizations.of(context);
    final response = await ApiClient.forContext(context)
        .setAlertShare(circle.id, alert.id, shareContent);
    if (!mounted) return;
    if (response.isFailure) {
      _showMessage(apiErrorText(l10n, response.errorCode));
      return;
    }

    setState(() {
      final list = _alerts[circle.id];
      if (list == null) return;
      final index = list.indexWhere((item) => item.id == alert.id);
      if (index >= 0) {
        list[index] = list[index].copyWith(sharedContent: response.value);
      }
    });
  }

  void _copyInviteCode(String code) {
    final l10n = AppLocalizations.of(context);
    Clipboard.setData(ClipboardData(text: code));
    _showMessage(l10n.translate("inviteCodeCopied"));
  }

  void _shareInviteCode(String code) {
    final l10n = AppLocalizations.of(context);
    _showMessage(
      l10n.translate("shareCodeMessage").replaceAll("{code}", code),
    );
  }

  void _showMessage(String message) {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text(message)),
    );
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);

    return Scaffold(
      appBar: AppBar(
        title: Text(l10n.translate("family")),
        actions: [
          IconButton(
            icon: const Icon(Icons.group_add_outlined),
            tooltip: l10n.translate("joinCircle"),
            onPressed: _joinCircle,
          ),
          IconButton(
            icon: const Icon(Icons.add),
            tooltip: l10n.translate("createCircle"),
            onPressed: _createCircle,
          ),
        ],
      ),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : _errorCode != null
              ? _errorView(l10n)
              : _circles.isEmpty
                  ? _emptyView(l10n)
                  : RefreshIndicator(
                      onRefresh: _load,
                      child: ListView.builder(
                        padding: const EdgeInsets.all(16),
                        itemCount: _circles.length,
                        itemBuilder: (context, index) =>
                            _circleCard(l10n, _circles[index]),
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
              l10n.translate("familyError"),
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
            const Icon(Icons.family_restroom,
                size: 64, color: DesignTokens.secondary),
            const SizedBox(height: 16),
            Text(
              l10n.translate("family"),
              style: Theme.of(context).textTheme.headlineSmall,
            ),
            const SizedBox(height: 8),
            Text(
              l10n.translate("familyEmpty"),
              style: Theme.of(context).textTheme.bodyMedium,
              textAlign: TextAlign.center,
            ),
            const SizedBox(height: 24),
            ElevatedButton.icon(
              onPressed: _createCircle,
              icon: const Icon(Icons.add),
              label: Text(l10n.translate("createCircle")),
            ),
            const SizedBox(height: 8),
            OutlinedButton.icon(
              onPressed: _joinCircle,
              icon: const Icon(Icons.group_add_outlined),
              label: Text(l10n.translate("joinCircle")),
            ),
          ],
        ),
      ),
    );
  }

  Widget _circleCard(AppLocalizations l10n, FamilyCircle circle) {
    final isOwner = circle.ownerId == _userId;
    final members = _members[circle.id] ?? const <FamilyMember>[];
    final alerts = _alerts[circle.id] ?? const <FamilyAlert>[];

    return Card(
      margin: const EdgeInsets.only(bottom: 16),
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        l10n.translate("familyCircle"),
                        style: Theme.of(context).textTheme.labelMedium?.copyWith(
                              color: DesignTokens.secondary,
                            ),
                      ),
                      const SizedBox(height: 4),
                      Text(
                        circle.name,
                        style: Theme.of(context).textTheme.titleMedium,
                      ),
                      if (isOwner)
                        Text(
                          l10n.translate("owner"),
                          style: Theme.of(context)
                              .textTheme
                              .labelSmall
                              ?.copyWith(color: DesignTokens.secondary),
                        ),
                      const SizedBox(height: 4),
                      Text(
                        l10n
                            .translate("memberCount")
                            .replaceAll("{count}", "${circle.memberCount}"),
                        style: Theme.of(context).textTheme.bodySmall,
                      ),
                    ],
                  ),
                ),
                if (isOwner)
                  IconButton(
                    icon: const Icon(Icons.delete_outline),
                    tooltip: l10n.translate("deleteCircle"),
                    onPressed: () => _deleteCircle(circle),
                  )
                else
                  IconButton(
                    icon: const Icon(Icons.logout),
                    tooltip: l10n.translate("leaveCircle"),
                    onPressed: () => _leaveCircle(circle),
                  ),
              ],
            ),
            if (isOwner && circle.inviteCode != null) ...[
              const Divider(height: 32),
              Text(
                l10n.translate("inviteCode"),
                style: Theme.of(context).textTheme.labelMedium?.copyWith(
                      color: DesignTokens.secondary,
                    ),
              ),
              const SizedBox(height: 4),
              Container(
                padding:
                    const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                decoration: BoxDecoration(
                  border: Border.all(color: DesignTokens.border),
                  borderRadius: BorderRadius.circular(8),
                ),
                child: Row(
                  children: [
                    Expanded(
                      child: Text(
                        circle.inviteCode!,
                        style: Theme.of(context).textTheme.titleLarge,
                      ),
                    ),
                    IconButton(
                      icon: const Icon(Icons.copy),
                      onPressed: () => _copyInviteCode(circle.inviteCode!),
                      tooltip: l10n.translate("copyCode"),
                    ),
                    IconButton(
                      icon: const Icon(Icons.share),
                      onPressed: () => _shareInviteCode(circle.inviteCode!),
                      tooltip: l10n.translate("shareCode"),
                    ),
                  ],
                ),
              ),
            ],
            const Divider(height: 32),
            Row(
              children: [
                Text(
                  l10n.translate("members"),
                  style: Theme.of(context).textTheme.labelMedium?.copyWith(
                        color: DesignTokens.secondary,
                      ),
                ),
                const Spacer(),
                Text(
                  "${members.length}/5",
                  style: Theme.of(context).textTheme.bodySmall?.copyWith(
                        color: members.length >= 5
                            ? DesignTokens.danger
                            : DesignTokens.secondary,
                      ),
                ),
              ],
            ),
            const SizedBox(height: 8),
            if (members.isEmpty)
              Text(
                l10n.translate("noMembers"),
                style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                      color: DesignTokens.secondary,
                    ),
              )
            else
              ...members.map(
                (member) => _memberRow(l10n, circle, member, isOwner),
              ),
            const Divider(height: 32),
            Text(
              l10n.translate("alerts"),
              style: Theme.of(context).textTheme.labelMedium?.copyWith(
                    color: DesignTokens.secondary,
                  ),
            ),
            const SizedBox(height: 8),
            if (alerts.isEmpty)
              Text(
                l10n.translate("noAlerts"),
                style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                      color: DesignTokens.secondary,
                    ),
              )
            else
              ...alerts.map((alert) => _alertRow(l10n, circle, alert)),
          ],
        ),
      ),
    );
  }

  Widget _memberRow(
    AppLocalizations l10n,
    FamilyCircle circle,
    FamilyMember member,
    bool isOwner,
  ) {
    final initial =
        member.displayName.isNotEmpty ? member.displayName[0] : "?";

    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 4),
      child: Row(
        children: [
          CircleAvatar(
            radius: 16,
            child: Text(
              initial,
              style: const TextStyle(fontWeight: FontWeight.bold),
            ),
          ),
          const SizedBox(width: 8),
          Expanded(
            child: Text(
              member.id == _userId
                  ? "${member.displayName} (${l10n.translate("you")})"
                  : member.displayName,
              style: Theme.of(context).textTheme.bodyMedium,
            ),
          ),
          if (isOwner && member.id != _userId)
            IconButton(
              icon: const Icon(
                Icons.person_remove,
                color: DesignTokens.danger,
                size: 20,
              ),
              onPressed: () => _removeMember(circle, member),
              tooltip: l10n.translate("removeMember"),
            ),
        ],
      ),
    );
  }

  /// The API creates alerts only for high_risk checks, and only the person
  /// who created an alert may share its content.
  bool _canShareAlert(FamilyAlert alert) {
    final isCreator = alert.userId.isNotEmpty && alert.userId == _userId;
    return isCreator && alert.classification == "high_risk";
  }

  Widget _alertRow(
    AppLocalizations l10n,
    FamilyCircle circle,
    FamilyAlert alert,
  ) {
    final isCreator = alert.userId.isNotEmpty && alert.userId == _userId;
    final canShare = _canShareAlert(alert);

    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 8),
      child: Card(
        color: DesignTokens.danger.withOpacity(0.1),
        child: Padding(
          padding: const EdgeInsets.all(12),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  const Icon(Icons.warning,
                      size: 16, color: DesignTokens.danger),
                  const SizedBox(width: 8),
                  Expanded(
                    child: Text(
                      _typeLabel(l10n, alert.checkType),
                      style: Theme.of(context).textTheme.labelMedium?.copyWith(
                            color: DesignTokens.danger,
                          ),
                    ),
                  ),
                  Text(
                    _classLabel(l10n, alert.classification),
                    style: Theme.of(context).textTheme.labelSmall?.copyWith(
                          color: DesignTokens.danger,
                        ),
                  ),
                ],
              ),
              const SizedBox(height: 4),
              Text(
                alert.reason,
                style: Theme.of(context).textTheme.bodySmall,
              ),
              const SizedBox(height: 4),
              Text(
                _formatDate(alert.createdAt),
                style: Theme.of(context).textTheme.bodySmall?.copyWith(
                      color: DesignTokens.secondary,
                    ),
              ),
              const SizedBox(height: 8),
              Row(
                children: [
                  Expanded(
                    child: Text(
                      alert.sharedContent
                          ? l10n.translate("contentShared")
                          : l10n.translate("contentNotShared"),
                      style: Theme.of(context).textTheme.bodySmall?.copyWith(
                            color: DesignTokens.secondary,
                          ),
                    ),
                  ),
                  if (canShare)
                    Switch(
                      value: alert.sharedContent,
                      onChanged: (value) => _toggleShare(circle, alert, value),
                      activeColor: DesignTokens.secondary,
                    ),
                ],
              ),
              if (!isCreator)
                Padding(
                  padding: const EdgeInsets.only(top: 4),
                  child: Text(
                    l10n.translate("errorNotAuthor"),
                    style: Theme.of(context).textTheme.bodySmall?.copyWith(
                          color: DesignTokens.secondary,
                        ),
                  ),
                ),
            ],
          ),
        ),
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

  String _formatDate(String isoString) {
    final date = DateTime.tryParse(isoString);
    if (date == null) return isoString;
    final local = date.toLocal();
    String two(int value) => value.toString().padLeft(2, "0");
    return "${two(local.day)}/${two(local.month)}/${local.year} "
        "${two(local.hour)}:${two(local.minute)}";
  }
}
