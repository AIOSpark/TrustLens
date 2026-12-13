import { readFileSync, readdirSync } from 'fs';
import { join, basename } from 'path';

const ROOT = join(import.meta.dirname, '..');
const L10N_DIR = join(ROOT, 'apps/mobile/lib/l10n');
// Protocol names such as https are the same in every language. https comes
// before http so the shared part is removed in one step.
const ALLOWED_WORDS = ['https', 'http', 'TrustLens', 'AIOSpark', 'UPI', 'OTP', 'SMS', 'WhatsApp', 'QR', 'PDF', 'PIN', 'KYC', 'CCTV', 'English'];
const TEMPLATE_PLACEHOLDER = /\{\{[^}]+\}\}/g;

function parseArb(text) {
  const json = JSON.parse(text);
  const keys = Object.keys(json).filter(k => !k.startsWith('@'));
  const values = {};
  for (const k of keys) values[k] = json[k];
  return { keys, values };
}

function stripAllowed(text) {
  let s = text;
  for (const w of ALLOWED_WORDS) {
    s = s.replace(new RegExp(w, 'g'), '');
  }
  s = s.replace(TEMPLATE_PLACEHOLDER, '');
  // Placeholders such as {code} and {url} are not user-visible text.
  s = s.replace(/\{[^}]+\}/g, '');
  s = s.replace(/[0-9]/g, '');
  return s;
}

function hasLatin(s) {
  return /[A-Za-z]/.test(s);
}

function hasDevanagari(s) {
  // Allow shared punctuation marks that appear in both Devanagari and Bengali
  // U+0964 (। Devanagari danda) and U+0965 (॥ Devanagari double danda) are shared
  const sharedPunctuation = /[\u0964\u0965]/g;
  const withoutShared = s.replace(sharedPunctuation, '');
  return /[\u0900-\u097F]/.test(withoutShared);
}

function fail(msg) {
  console.error(msg);
  process.exit(1);
}

const enPath = join(L10N_DIR, 'app_en.arb');
const { keys: enKeys, values: enValues } = parseArb(readFileSync(enPath, 'utf8'));

const langFiles = readdirSync(L10N_DIR)
  .filter(f => f.startsWith('app_') && f.endsWith('.arb') && f !== 'app_en.arb')
  .sort();

let allOk = true;

for (const file of langFiles) {
  const { keys, values } = parseArb(readFileSync(join(L10N_DIR, file), 'utf8'));

  // Key completeness
  for (const k of enKeys) {
    if (!(k in values)) fail(`${file}: missing key "${k}"`);
  }
  for (const k of keys) {
    if (!(k in enValues)) fail(`${file}: extra key "${k}" not in English`);
  }

  // Empty values
  for (const k of enKeys) {
    if (values[k] == null || values[k].trim() === '') fail(`${file}: key "${k}" is empty`);
  }

  // Latin letters after stripping allowed words
  for (const k of enKeys) {
    const stripped = stripAllowed(values[k]);
    if (hasLatin(stripped)) {
      fail(`${file}: key "${k}" has Latin letters after stripping allowed words: "${values[k]}"`);
    }
  }

  // Devanagari in Tamil, Telugu, Bengali (except hindi and marathi keys)
  const langName = file.replace('app_', '').replace('.arb', '');
  if (langName === 'ta' || langName === 'te' || langName === 'bn') {
    for (const k of enKeys) {
      if (k === 'hindi' || k === 'marathi') continue;
      if (hasDevanagari(values[k])) {
        fail(`${file}: key "${k}" has Devanagari script (should be ${langName === 'ta' ? 'Tamil' : langName === 'te' ? 'Telugu' : 'Bengali'} script): "${values[k]}"`);
      }
    }
  }
}

console.log(`✓ All ${langFiles.length} language files pass translation checks (${enKeys.length} keys each)`);
