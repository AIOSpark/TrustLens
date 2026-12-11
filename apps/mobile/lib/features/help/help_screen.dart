import "package:flutter/material.dart";
import "../../core/theme.dart";

class HelpScreen extends StatelessWidget {
  const HelpScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text("Help")),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          _Section(
            title: "If you already lost money",
            icon: Icons.emergency_outlined,
            color: DesignTokens.danger,
            items: [
              "Call 1930 — the National Cyber Crime helpline.",
              "Report at cybercrime.gov.in.",
              "Contact your bank through its official channel.",
              "Keep your transaction details and evidence.",
            ],
          ),
          const SizedBox(height: 16),
          _Section(
            title: "About TrustLens",
            icon: Icons.info_outlined,
            color: DesignTokens.secondary,
            items: [
              "TrustLens helps you check suspicious messages, links, phone numbers, QR codes, documents and job offers.",
              "It does not claim a message is genuine or that a person is a criminal.",
              "A result that finds no warning does not mean the content is guaranteed safe.",
              "If you are unsure, pause and verify the sender through the organization's official channel.",
            ],
          ),
          const SizedBox(height: 16),
          _Section(
            title: "Safety reminders",
            icon: Icons.lightbulb_outline,
            color: DesignTokens.warning,
            items: [
              "Never share your OTP, PIN, password or CVV with anyone.",
              "A QR code can send money to someone else. You never need to scan a QR code just to receive money.",
              "Shortened links hide the real website. Check them before you tap.",
              "A job offer that asks for a fee is a strong warning sign.",
            ],
          ),
          const SizedBox(height: 16),
          _Section(
            title: "Report a problem with TrustLens",
            icon: Icons.flag_outlined,
            color: DesignTokens.accent,
            items: [
              "Tell us if a check result seems wrong.",
              "Tell us if a result misses an important warning.",
              "Do not use TrustLens to report someone as a scammer without evidence.",
            ],
          ),
          const SizedBox(height: 24),
          const Text(
            "Powered by AIOSpark",
            style: TextStyle(color: DesignTokens.secondary, fontSize: 13),
          ),
        ],
      ),
    );
  }
}

class _Section extends StatelessWidget {
  final String title;
  final IconData icon;
  final Color color;
  final List<String> items;
  const _Section({
    required this.title,
    required this.icon,
    required this.color,
    required this.items,
  });

  @override
  Widget build(BuildContext context) {
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Icon(icon, color: color, size: 22),
                const SizedBox(width: 12),
                Text(title, style: Theme.of(context).textTheme.titleMedium),
              ],
            ),
            const SizedBox(height: 12),
            ...items.map(
              (item) => Padding(
                padding: const EdgeInsets.only(bottom: 8),
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const Text("•  ", style: TextStyle(color: DesignTokens.secondary)),
                    Expanded(
                      child: Text(
                        item,
                        style: Theme.of(context).textTheme.bodyMedium,
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
