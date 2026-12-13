import 'dart:io';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('All language files have exactly the same keys as English', () {
    final l10nDir = Directory('lib/l10n');
    if (!l10nDir.existsSync()) throw Exception('l10n directory not found');

    final enFile = File('lib/l10n/app_en.arb');
    if (!enFile.existsSync()) throw Exception('English ARB file not found');

    final enJson = _parseArb(enFile.readAsStringSync());
    final enKeys = enJson.keys.where((k) => !k.startsWith('@')).toSet();

    final languageFiles = [
      'app_hi.arb',
      'app_mr.arb',
      'app_ta.arb',
      'app_te.arb',
      'app_bn.arb',
    ];

    for (final langFile in languageFiles) {
      final file = File('lib/l10n/$langFile');
      if (!file.existsSync()) throw Exception('$langFile not found');

      final langJson = _parseArb(file.readAsStringSync());
      final langKeys = langJson.keys.where((k) => !k.startsWith('@')).toSet();

      final missingKeys = enKeys.difference(langKeys);
      final extraKeys = langKeys.difference(enKeys);

      if (missingKeys.isNotEmpty) fail('$langFile missing keys: $missingKeys');
      if (extraKeys.isNotEmpty) fail('$langFile extra keys: $extraKeys');
    }
  });

  test('Non-English translations have no Latin letters except allowed words',
      () {
    final allowedWords = [
      'https',
      'http',
      'TrustLens',
      'AIOSpark',
      'UPI',
      'OTP',
      'SMS',
      'WhatsApp',
      'QR',
      'PDF',
      'PIN',
      'KYC',
      'CCTV',
      'English',
    ];
    final templatePattern = RegExp(r'\{[^}]+\}');

    final languageFiles = [
      'app_hi.arb',
      'app_mr.arb',
      'app_ta.arb',
      'app_te.arb',
      'app_bn.arb',
    ];

    for (final langFile in languageFiles) {
      final file = File('lib/l10n/$langFile');
      if (!file.existsSync()) throw Exception('$langFile not found');

      final content = file.readAsStringSync();
      final json = _parseArb(content);

      for (final entry in json.entries) {
        final key = entry.key;
        final value = entry.value;
        if (key.startsWith('@')) continue;
        if (value == null || value.isEmpty) continue;

        // Strip allowed words, template placeholders, and numbers
        var stripped = value;
        for (final w in allowedWords) {
          stripped = stripped.replaceAll(w, '');
        }
        stripped = stripped.replaceAll(templatePattern, '');
        stripped = stripped.replaceAll(RegExp(r'\d+'), '');

        // Check for remaining Latin letters
        if (RegExp(r'[A-Za-z]').hasMatch(stripped)) {
          fail('$langFile key "$key" has Latin letters after stripping: "$value"');
        }
      }
    }
  });

  test('Language files for Tamil, Telugu, Bengali have no Devanagari except for '
      'hindi and marathi keys', () {
    final languageFiles = ['app_ta.arb', 'app_te.arb', 'app_bn.arb'];
    final devanagariPattern = RegExp(r'[\u0900-\u097F]');

    for (final langFile in languageFiles) {
      final file = File('lib/l10n/$langFile');
      if (!file.existsSync()) throw Exception('$langFile not found');

      final content = file.readAsStringSync();
      final json = _parseArb(content);

      for (final entry in json.entries) {
        final key = entry.key;
        final value = entry.value;
        if (key.startsWith('@')) continue;
        if (value == null || value.isEmpty) continue;
        if (key == 'hindi' || key == 'marathi') continue;

        if (devanagariPattern.hasMatch(value)) {
          fail(
              '$langFile key "$key" has Devanagari script: "$value"');
        }
      }
    }
  });
}

Map<String, dynamic> _parseArb(String content) {
  final json = <String, dynamic>{};
  final regex = RegExp(r'"([^"]+)":\s*"([^"]*)"');
  for (final match in regex.allMatches(content)) {
    json[match.group(1)!] = match.group(2)!;
  }
  return json;
}
