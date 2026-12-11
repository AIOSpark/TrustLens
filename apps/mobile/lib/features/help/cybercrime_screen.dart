import 'package:flutter/material.dart';
import 'package:url_launcher/url_launcher.dart';
import '../../core/theme.dart';
import '../../l10n/localizations.dart';

class CybercrimeScreen extends StatelessWidget {
  const CybercrimeScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final loc = AppLocalizations.of(context);
    final isHindi = Localizations.localeOf(context).languageCode == 'hi';

    return Scaffold(
      appBar: AppBar(
        title: Text(loc.translate('help')),
      ),
      body: SafeArea(
        child: SingleChildScrollView(
          physics: const AlwaysScrollableScrollPhysics(),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              _Header(loc),
              _EmergencyBox(loc, isHindi),
              _HelplineCard(loc),
              _ReportStepsCard(loc, isHindi),
              _WhatToCollectCard(loc, isHindi),
              _ReportButton(loc),
              const Divider(),
              _Disclaimer(loc, isHindi),
            ],
          ),
        ),
      ),
    );
  }
}

class _Header extends StatelessWidget {
  final AppLocalizations loc;
  const _Header(this.loc);

  @override
  Widget build(BuildContext context) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: DesignTokens.secondary.withOpacity(0.1),
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: DesignTokens.secondary, width: 1),
      ),
      child: Row(
        children: [
          const Icon(Icons.warning_amber_rounded, color: DesignTokens.warning, size: 28),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  loc.translate('cybercrimeTitle'),
                  style: Theme.of(context).textTheme.titleMedium?.copyWith(
                        fontWeight: FontWeight.w600,
                      ),
                ),
                const SizedBox(height: 4),
                Text(
                  loc.translate('cybercrimeSubtitle'),
                  style: Theme.of(context).textTheme.bodySmall,
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _EmergencyBox extends StatelessWidget {
  final AppLocalizations loc;
  final bool isHindi;
  const _EmergencyBox(this.loc, this.isHindi);

  @override
  Widget build(BuildContext context) {
    return Container(
      margin: const EdgeInsets.all(16),
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: DesignTokens.danger.withOpacity(0.1),
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: DesignTokens.danger, width: 1),
      ),
      child: Column(
        children: [
          Text(
            loc.translate('emergencyTitle'),
            style: Theme.of(context).textTheme.titleSmall?.copyWith(
                  color: DesignTokens.danger,
                  fontWeight: FontWeight.w600,
                ),
          ),
          const SizedBox(height: 8),
          Text(
            isHindi
                ? 'अगर आप तुरंत खतरे में हैं, तो नीचे दिए गए नंबर पर कॉल करें।'
                : 'If you are in immediate danger, call the numbers below right now.',
            style: Theme.of(context).textTheme.bodySmall?.copyWith(color: DesignTokens.danger),
          ),
        ],
      ),
    );
  }
}

class _HelplineCard extends StatelessWidget {
  final AppLocalizations loc;
  const _HelplineCard(this.loc);

  void _call1930(BuildContext context) async {
    final uri = Uri(scheme: 'tel', path: '1930');
    if (await canLaunchUrl(uri)) {
      await launchUrl(uri, mode: LaunchMode.externalApplication);
    }
  }

  void _openCybercrimeGovIn(BuildContext context) async {
    final uri = Uri.parse('https://cybercrime.gov.in');
    if (await canLaunchUrl(uri)) {
      await launchUrl(uri, mode: LaunchMode.externalApplication);
    }
  }

  void _openCybercrimePortal(BuildContext context) async {
    final uri = Uri.parse('https://cybercrime.gov.in/complaint/');
    if (await canLaunchUrl(uri)) {
      await launchUrl(uri, mode: LaunchMode.externalApplication);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Card(
      margin: const EdgeInsets.symmetric(horizontal: 16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Padding(
            padding: const EdgeInsets.all(16),
            child: Row(
              children: [
                const Icon(Icons.phone, color: DesignTokens.success, size: 24),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        loc.translate('nationalHelpline'),
                        style: Theme.of(context).textTheme.titleSmall?.copyWith(
                              fontWeight: FontWeight.w600,
                            ),
                      ),
                      const SizedBox(height: 4),
                      Text(
                        '1930',
                        style: Theme.of(context).textTheme.headlineMedium?.copyWith(
                              color: DesignTokens.success,
                              fontWeight: FontWeight.w700,
                            ),
                      ),
                    ],
                  ),
                ),
                ElevatedButton.icon(
                  onPressed: () => _call1930(context),
                  icon: const Icon(Icons.phone_android, size: 20),
                  label: Text(loc.translate('callNow')),
                  style: ElevatedButton.styleFrom(
                    backgroundColor: DesignTokens.success,
                    foregroundColor: Colors.white,
                  ),
                ),
              ],
            ),
          ),
          const Divider(height: 1),
          ListTile(
            leading: const Icon(Icons.language, color: DesignTokens.secondary, size: 20),
            title: Text(loc.translate('cybercrimePortal')),
            subtitle: const Text('cybercrime.gov.in'),
            trailing: const Icon(Icons.open_in_new, color: DesignTokens.secondary),
            onTap: () => _openCybercrimeGovIn(context),
          ),
          ListTile(
            leading: const Icon(Icons.flag, color: DesignTokens.secondary, size: 20),
            title: Text(loc.translate('fileComplaint')),
            subtitle: const Text('Report a complaint online'),
            trailing: const Icon(Icons.open_in_new, color: DesignTokens.secondary),
            onTap: () => _openCybercrimePortal(context),
          ),
        ],
      ),
    );
  }
}

class _ReportStepsCard extends StatelessWidget {
  final AppLocalizations loc;
  final bool isHindi;
  const _ReportStepsCard(this.loc, this.isHindi);

  List<String> get steps => isHindi ? _hindiSteps : _englishSteps;

  List<String> get _englishSteps => [
        'Tell your bank right away — by chat, call or app.',
        'Ask them to block or reverse the suspicious transaction.',
        'Save screenshots, SMS, emails and the transaction ID.',
        'Go to your local police station and file a complaint.',
        'You can also report online at cybercrime.gov.in.',
      ];

  List<String> get _hindiSteps => [
        'बैंक को तुरंत सूचित करें — चैट, कॉल या ऐप से।',
        'संदेहास्पद लेनदेन को ब्लॉक या रिवर्स करने के लिए कहें।',
        'स्क्रीनशॉट, SMS, ईमेल और ट्रांजैक्शन आईडी सहेजें।',
        'स्थानीय पुलिस स्टेशन में जाकर शिकायत दर्ज करें।',
        'cybercrime.gov.in पर ऑनलाइन शिकायत भी कर सकते हैं।',
      ];

  @override
  Widget build(BuildContext context) {
    return Card(
      margin: const EdgeInsets.symmetric(horizontal: 16),
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              loc.translate('reportIn30Seconds'),
              style: Theme.of(context).textTheme.titleSmall?.copyWith(
                    fontWeight: FontWeight.w600,
                  ),
            ),
            const SizedBox(height: 12),
            ...List.generate(steps.length, (index) {
              return Padding(
                padding: const EdgeInsets.only(bottom: 10),
                child: Row(
                  children: [
                    Container(
                      width: 24,
                      height: 24,
                      decoration: BoxDecoration(
                        color: DesignTokens.secondary.withOpacity(0.15),
                        shape: BoxShape.circle,
                      ),
                      child: Center(
                        child: Text(
                          '${index + 1}',
                          style: const TextStyle(
                            fontSize: 12,
                            fontWeight: FontWeight.w600,
                            color: DesignTokens.secondary,
                          ),
                        ),
                      ),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Text(steps[index]),
                    ),
                  ],
                ),
              );
            }).toList(),
          ],
        ),
      ),
    );
  }
}

class _WhatToCollectCard extends StatelessWidget {
  final AppLocalizations loc;
  final bool isHindi;
  const _WhatToCollectCard(this.loc, this.isHindi);

  List<String> get items => isHindi ? _hindiItems : _englishItems;

  List<String> get _englishItems => [
        'The transaction ID',
        'The date and time of the transaction',
        'Screenshots of the link or QR code',
        'Any SMS, call recordings or emails received',
        'The amount and account details involved',
      ];

  List<String> get _hindiItems => [
        'लेनदेन का ID (transaction ID)',
        'लेनदेन की तारीख और समय',
        'संदेहास्पद लिंक या QR कोड का स्क्रीनशॉट',
        'प्राप्त SMS, कॉल रिकॉर्ड या ईमेल',
        'राशि और खाता विवरण',
      ];

  @override
  Widget build(BuildContext context) {
    return Card(
      margin: const EdgeInsets.symmetric(horizontal: 16),
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              loc.translate('whatToCollect'),
              style: Theme.of(context).textTheme.titleSmall?.copyWith(
                    fontWeight: FontWeight.w600,
                  ),
            ),
            const SizedBox(height: 12),
            ...List.from(items.map((item) => Padding(
                  padding: const EdgeInsets.only(bottom: 8),
                  child: Row(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Icon(Icons.check_circle_outline, color: DesignTokens.success, size: 16),
                      const SizedBox(width: 8),
                      Expanded(child: Text(item)),
                    ],
                  ),
                ))),
          ],
        ),
      ),
    );
  }
}

class _ReportButton extends StatelessWidget {
  final AppLocalizations loc;
  const _ReportButton(this.loc);

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 16),
      child: OutlinedButton.icon(
        onPressed: () {
          final uri = Uri.parse('https://cybercrime.gov.in/complaint/');
          launchUrl(uri, mode: LaunchMode.externalApplication);
        },
        icon: const Icon(Icons.flag_outlined, color: DesignTokens.secondary),
        label: Text(loc.translate('reportOnline')),
        style: OutlinedButton.styleFrom(
          side: const BorderSide(color: DesignTokens.secondary),
        ),
      ),
    );
  }
}

class _Disclaimer extends StatelessWidget {
  final AppLocalizations loc;
  final bool isHindi;
  const _Disclaimer(this.loc, this.isHindi);

  @override
  Widget build(BuildContext context) {
    return Container(
      margin: const EdgeInsets.all(16),
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: DesignTokens.elevated,
        borderRadius: BorderRadius.circular(8),
      ),
      child: Text(
        isHindi
            ? 'यह जानकारी TrustLens ऐप द्वारा प्रदान की गई है। यह किसी भी सरकारी एजेंसी का आधिकारिक साझेदार नहीं है। आपत्ति मामलों के लिए सरकारी वेबसाइट (cybercrime.gov.in) या हेल्पलाइन 1930 से संपर्क करें।'
            : 'This information is provided by the TrustLens app. It is not an official partnership with any government agency. For official matters, contact cybercrime.gov.in or call 1930.',
        style: Theme.of(context).textTheme.bodySmall?.copyWith(color: DesignTokens.secondary),
        textAlign: TextAlign.center,
      ),
    );
  }
}
