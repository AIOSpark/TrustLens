import "package:flutter/material.dart";
import "package:go_router/go_router.dart";
import "../../core/api_client.dart";
import "../../core/api_errors.dart";
import "../../core/api_models.dart";
import "../../core/app_state.dart";
import "../../core/theme.dart";
import "../../l10n/localizations.dart";

class HomeScreen extends StatelessWidget {
  const HomeScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final appState = AppStateProvider.of(context)?.appState;

    return Scaffold(
      body: SafeArea(
        child: CustomScrollView(
          slivers: [
            SliverAppBar(
              floating: true,
              title: const Text("TrustLens"),
              actions: [
                if (appState?.isSignedIn == true)
                  TextButton.icon(
                    onPressed: () => context.push("/settings"),
                    icon: const Icon(Icons.person_outline, size: 22),
                    label: const Text("Account"),
                  ),
              ],
            ),
            SliverToBoxAdapter(
              child: _HeroSection(onCheck: () => context.push("/message")),
            ),
            SliverToBoxAdapter(
              child: _QuickChecksSection(),
            ),
            SliverToBoxAdapter(
              child: _RecentChecksSection(),
            ),
            SliverToBoxAdapter(
              child: _SafetyTipSection(),
            ),
            SliverToBoxAdapter(
              child: _EmergencyBanner(),
            ),
            const SliverPadding(padding: EdgeInsets.only(bottom: 24)),
          ],
        ),
      ),
    );
  }
}

class _HeroSection extends StatelessWidget {
  final VoidCallback onCheck;
  const _HeroSection({required this.onCheck});

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.fromLTRB(20, 8, 20, 8),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Text(
            "Check something",
            style: TextStyle(
              fontSize: 28,
              fontWeight: FontWeight.w700,
              color: DesignTokens.text,
            ),
          ),
          const SizedBox(height: 8),
          Text(
            "Paste a message, link, QR code, phone number, document or job offer.",
            style: Theme.of(context).textTheme.bodyMedium,
          ),
          const SizedBox(height: 16),
          SizedBox(
            width: double.infinity,
            child: ElevatedButton.icon(
              onPressed: onCheck,
              icon: const Icon(Icons.search, size: 24),
              label: const Text("Check now"),
            ),
          ),
        ],
      ),
    );
  }
}

class _QuickChecksSection extends StatelessWidget {
  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 12),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            "Quick check",
            style: Theme.of(context).textTheme.titleLarge,
          ),
          const SizedBox(height: 12),
          GridView.count(
            physics: const NeverScrollableScrollPhysics(),
            crossAxisCount: 2,
            shrinkWrap: true,
            mainAxisSpacing: 12,
            crossAxisSpacing: 12,
            childAspectRatio: 1.15,
            children: [
              _QuickTile(
                icon: Icons.message_outlined,
                label: "Message",
                onTap: () => context.push("/message"),
              ),
              _QuickTile(
                icon: Icons.link_outlined,
                label: "Link",
                onTap: () => context.push("/link"),
              ),
              _QuickTile(
                icon: Icons.qr_code_outlined,
                label: "QR code",
                onTap: () => context.push("/qr"),
              ),
              _QuickTile(
                icon: Icons.description_outlined,
                label: "Document",
                onTap: () => context.push("/document"),
              ),
              _QuickTile(
                icon: Icons.phone_outlined,
                label: "Phone",
                onTap: () => context.push("/phone"),
              ),
              _QuickTile(
                icon: Icons.work_outlined,
                label: "Job offer",
                onTap: () => context.push("/job-offer"),
              ),
            ],
          ),
        ],
      ),
    );
  }
}

class _QuickTile extends StatelessWidget {
  final IconData icon;
  final String label;
  final VoidCallback onTap;
  const _QuickTile({required this.icon, required this.label, required this.onTap});

  @override
  Widget build(BuildContext context) {
    return Card(
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(16),
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Icon(icon, size: 32, color: DesignTokens.accent),
              const SizedBox(height: 8),
              Text(label, style: Theme.of(context).textTheme.titleMedium),
            ],
          ),
        ),
      ),
    );
  }
}

class _RecentChecksSection extends StatefulWidget {
  @override
  State<_RecentChecksSection> createState() => _RecentChecksSectionState();
}

class _RecentChecksSectionState extends State<_RecentChecksSection> {
  List<CheckHistoryItem>? _items;
  ApiErrorCode? _errorCode;
  bool _loading = true;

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
    final response = await ApiClient.forContext(context).getHistory(limit: 3);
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

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final items = _items ?? const <CheckHistoryItem>[];

    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(
                l10n.translate("recentChecks"),
                style: Theme.of(context).textTheme.titleLarge,
              ),
              TextButton(
                onPressed: () => context.push("/history"),
                child: Text(l10n.translate("seeAll")),
              ),
            ],
          ),
          const SizedBox(height: 8),
          if (_loading)
            const Padding(
              padding: EdgeInsets.all(16),
              child: Center(child: CircularProgressIndicator()),
            )
          else if (_errorCode != null)
            Card(
              child: Padding(
                padding: const EdgeInsets.all(16),
                child: Row(
                  children: [
                    const Icon(Icons.warning_amber_rounded,
                        size: 20, color: DesignTokens.warning),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Text(
                        apiErrorText(l10n, _errorCode),
                        style: Theme.of(context).textTheme.bodyMedium,
                      ),
                    ),
                    TextButton(
                      onPressed: _load,
                      child: Text(l10n.translate("retry")),
                    ),
                  ],
                ),
              ),
            )
          else if (items.isEmpty)
            Card(
              child: Padding(
                padding: const EdgeInsets.all(16),
                child: Row(
                  children: [
                    const Icon(Icons.history,
                        size: 20, color: DesignTokens.secondary),
                    const SizedBox(width: 12),
                    Text(
                      l10n.translate("noRecentChecks"),
                      style: Theme.of(context).textTheme.bodyMedium,
                    ),
                  ],
                ),
              ),
            )
          else
            ...items.map((item) => _RecentCheckCard(check: item)),
        ],
      ),
    );
  }
}

class _RecentCheckCard extends StatelessWidget {
  final CheckHistoryItem check;
  const _RecentCheckCard({required this.check});

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final color = resultColorFor(check.classification);
    final title = check.summary.isNotEmpty
        ? check.summary
        : _typeLabel(l10n, check.type);

    return Card(
      margin: const EdgeInsets.only(bottom: 8),
      child: ListTile(
        onTap: () => context.push("/results/${check.checkId}"),
        leading: Container(
          width: 40,
          height: 40,
          decoration: BoxDecoration(
            color: color.withOpacity(0.15),
            borderRadius: BorderRadius.circular(10),
          ),
          child: Icon(
            _iconForType(check.type),
            color: color,
            size: 22,
          ),
        ),
        title: Text(
          title,
          maxLines: 1,
          overflow: TextOverflow.ellipsis,
          style: Theme.of(context).textTheme.titleMedium,
        ),
        subtitle: Row(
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
                _typeLabel(l10n, check.type),
                style: Theme.of(context)
                    .textTheme
                    .bodyMedium
                    ?.copyWith(color: color),
              ),
            ),
          ],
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
}

class _SafetyTipSection extends StatelessWidget {
  final _tip = SafetyTip.ofTheDay();
  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 8),
      child: Card(
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  const Icon(Icons.lightbulb_outline, size: 20, color: DesignTokens.warning),
                  const SizedBox(width: 8),
                  Text(
                    "Safety tip of the day",
                    style: Theme.of(context).textTheme.titleMedium,
                  ),
                ],
              ),
              const SizedBox(height: 12),
              Text(
                _tip.text,
                style: Theme.of(context).textTheme.bodyLarge,
              ),
              const SizedBox(height: 12),
              OutlinedButton(
                onPressed: () => context.push("/help"),
                child: const Text("More safety tips"),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class SafetyTip {
  final String text;
  const SafetyTip(this.text);
  static final _tips = [
    SafetyTip("Never share your OTP, PIN, password or CVV with anyone. A real bank will never ask for it in a message."),
    SafetyTip("A QR code can send money to someone else. If you only want to receive money, you never need to scan a QR code or enter a UPI PIN."),
    SafetyTip("If a message creates urgency and asks you to act fast, pause. Scammers use urgency to stop you from checking."),
    SafetyTip("Shortened links hide the real website. Use a link expander or check the link on the TrustLens app before you tap it."),
    SafetyTip("A job offer that asks for a registration fee, training fee or deposit is a strong warning sign."),
  ];
  static SafetyTip ofTheDay() {
    final day = DateTime.now().day % _tips.length;
    return _tips[day];
  }
}

class _EmergencyBanner extends StatelessWidget {
  @override
  Widget build(BuildContext context) {
    return Container(
      margin: const EdgeInsets.symmetric(horizontal: 20),
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: DesignTokens.background.withOpacity(0.6),
        border: Border.all(color: DesignTokens.border),
        borderRadius: BorderRadius.circular(12),
      ),
      child: Row(
        children: [
          const Icon(Icons.emergency_outlined, color: DesignTokens.warning, size: 22),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text(
                  "If you already lost money",
                  style: TextStyle(fontWeight: FontWeight.w600, color: DesignTokens.text),
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                ),
                Text(
                  "Contact 1930, report at cybercrime.gov.in, call your bank through its official channel, and preserve your transaction details.",
                  style: Theme.of(context).textTheme.bodyMedium,
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
