// Plockar ut alla engelska texter ur t('svenska', 'English')-anropen i js/ (nycklarna till i18n/<id>.js) och visar
// vilka som saknas i varje språktabell.
//   node tools/i18n-lista.mjs            → i18n/_nycklar.json (alla engelska nycklar) + saknade per språk
//   node tools/i18n-lista.mjs --saknas de → skriver ut de som saknas på tyska som JSON
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, '$1')), '..');
const files = [];
const walk = (d) => { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); if (f.isDirectory()) { if (f.name !== 'art') walk(p); } else if (p.endsWith('.js')) files.push(p); } };
walk(path.join(ROOT, 'js'));
// t('sv', 'en' …) och tvåelementslistor ['sv', 'en'] (namnen i kop.js och skarmar.js)
const str = String.raw`'((?:[^'\\]|\\.)*)'|"((?:[^"\\]|\\.)*)"`;
const reT = new RegExp(String.raw`\bt\(\s*(?:${str})\s*,\s*(?:${str})`, 'g');
const reP = new RegExp(String.raw`\[\s*(?:${str})\s*,\s*(?:${str})\s*\]`, 'g');
const keys = new Set();
const un = (s) => s.replace(/\\'/g, "'").replace(/\\"/g, '"').replace(/\\\\/g, '\\');
for (const f of files) {
  const src = fs.readFileSync(f, 'utf8');
  for (const re of [reT, reP]) for (const m of src.matchAll(re)) { const en = m[3] ?? m[4]; if (en && /[A-Za-z]/.test(en)) keys.add(un(en)); }
}
const list = [...keys].sort();
fs.writeFileSync(path.join(ROOT, 'i18n', '_nycklar.json'), JSON.stringify(list, null, 1));
const LANGS = ['da', 'de', 'es', 'fr', 'id', 'it', 'nb', 'nl', 'pl', 'pt', 'tr', 'vi', 'ar'];
const loadTab = (id) => { const p = path.join(ROOT, 'i18n', id + '.js'); if (!fs.existsSync(p)) return {}; const ctx = { I18N: {} }; vm.runInNewContext(fs.readFileSync(p, 'utf8'), ctx); return ctx.I18N[id] || {}; };
const want = process.argv.indexOf('--saknas');
if (want > 0) { const id = process.argv[want + 1]; const tab = loadTab(id); console.log(JSON.stringify(list.filter((k) => !tab[k]), null, 1)); process.exit(0); }
console.log(`${list.length} engelska texter → i18n/_nycklar.json`);
for (const id of LANGS) { const tab = loadTab(id); const miss = list.filter((k) => !tab[k]); console.log(`${id}: ${list.length - miss.length}/${list.length}${miss.length ? ` (saknas ${miss.length})` : ' ✓'}`); }
