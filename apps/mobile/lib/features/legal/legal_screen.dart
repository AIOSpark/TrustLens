import 'dart:io';
import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:flutter_gen/gen_l10n/app_localizations.dart';

class LegalScreen extends StatefulWidget {
  const LegalScreen({super.key});

  @override
  State<LegalScreen> createState() => _LegalScreenState();
}

class _LegalScreenState extends State<LegalScreen> {
  String _privacyText = '';
  String _termsText = '';
  bool _privacyLoaded = false;
  bool _termsLoaded = false;
  bool _privacyFailed = false;
  bool _termsFailed = false;

  Future<void> _loadFile(String path, bool privacy) async {
    try {
      final file = File(path);
      if (!await file.exists()) {
        throw Exception('File not found: $path');
      }
      final raw = await file.readAsString();
      final doc = jsonDecode(raw) as Map<String, dynamic>;
      final text = doc['content'] as String?;
      if (privacy != null) {
        setState(() {
          if (privacy) {
            _privacyText = text ?? '';
            _privacyLoaded = true;
          } else {
            _termsText = text ?? '';
            _termsLoaded = true;
          }
        });
      }
    } catch (e) {
      setState(() {
        if (privacy) {
          _privacyFailed = true;
        } else {
          _termsFailed = true;
        }
      });
    }
  }

  @override
  void initState() {
    super.initState();
    _loadFile('assets/legal/privacy-policy.json', true);
    _loadFile('assets/legal/terms-of-service.json', false);
  }

  @override
  Widget build(BuildContext context) {
    final t = AppLocalizations.of(context)!;
    return Scaffold(
      appBar: AppBar(
        title: t.legal,
        leading: IconButton(
          icon: const Icon(Icons.arrow_back),
          onPressed: () => Navigator.of(context).pop(),
        ),
      ),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          _sectionCard(
            context,
            t.privacyPolicy,
            _privacyText,
            _privacyLoaded,
            _privacyFailed,
            'assets/legal/privacy-policy.json',
          ),
          const SizedBox(height: 16),
          _sectionCard(
            context,
            t.termsOfService,
            _termsText,
            _termsLoaded,
            _termsFailed,
            'assets/legal/terms-of-service.json',
          ),
        ],
      ),
    );
  }

  Widget _sectionCard(
    BuildContext context,
    String title,
    String text,
    bool loaded,
    bool failed,
    String path,
  ) {
    final t = AppLocalizations.of(context)!;
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              title,
              style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w600),
            ),
            const SizedBox(height: 8),
            if (loaded)
              SelectableText(
                text,
                style: const TextStyle(fontSize: 15, height: 1.5),
              )
            else if (failed)
              Text(
                t.legalFileLoadFailed,
                style: const TextStyle(color: Colors.red),
              )
            else
              LinearProgressIndicator(
                backgroundColor: Colors.grey[200],
                valueColor: AlwaysStoppedAnimation<Color>(Colors.blue),
              ),
            const SizedBox(height: 8),
            TextButton(
              onPressed: loaded
                  ? null
                  : () => _loadFile(path, title == t.privacyPolicy),
              child: Text(t.legalRetry),
            ),
          ],
        ),
      ),
    );
  }
}
