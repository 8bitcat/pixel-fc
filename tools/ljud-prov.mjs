// Ljudprov med iPhones filserver: Capacitors WebViewAssetHandler svarar ljudfiler (och ibland json) utan HTTP-status,
// så fetch() ger status 0 och ok = false fast filen kom (APPLE-FEL.md, Beacon Beat 5c97e93). Provet låtsas vara den
// servern: varje fetch av audio/ och assets/*.json får status 0. Sedan trycker det på skärmen (låser upp ljudet) och
// räknar hur många ljudfiler som avkodades. Alla ska.
//   node tools/ljud-prov.mjs            → rättade koden, ska ge ✓
//   node tools/ljud-prov.mjs --gammal   → kontroll: den gamla raden (`if (!r.ok) throw`), ska ge ✗ (0 avkodade)
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
let pw; try { pw = require('playwright'); } catch { pw = require('C:/GamesProjects/toy-tycoon/node_modules/playwright'); }
const { chromium } = pw;
import { startServer } from './serve.mjs';

const GAMMAL = process.argv.includes('--gammal');
const PORT = 8000 + Math.floor(Math.random() * 900) + 100;
const srv = await startServer(PORT);
const br = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
const page = await br.newPage({ viewport: { width: 812, height: 375 }, locale: 'sv-SE' });
const errs = [];
page.on('pageerror', (e) => errs.push('pageerror: ' + e.message));
await page.route('https://stats.8bitcat.io/**', (r) => r.fulfill({ status: 204, body: '' }));
await page.route('https://appar.8bitcat.io/**', (r) => r.fulfill({ status: 204, body: '' }));
if (GAMMAL) {
  await page.route('**/js/sound.js', async (r) => {
    const res = await r.fetch();
    const body = (await res.text()).replace('(!r.ok && r.status !== 0)', '!r.ok');
    r.fulfill({ response: res, body });
  });
}
await page.addInitScript(() => {
  const st = (window.__ljud = { hamtade: 0, avkodade: 0, json: 0 });
  const orig = window.fetch.bind(window);
  // som Capacitor på iPhone: samma innehåll, men status 0 och ok = false
  window.fetch = async (input, init) => {
    const u = String(input && input.url ? input.url : input);
    const res = await orig(input, init);
    const audio = /(^|\/)audio\//.test(u), js = /(^|\/)assets\/[^?]*\.json/.test(u);
    if (!audio && !js) return res;
    if (audio) st.hamtade++; else st.json++;
    return { ok: false, status: 0, statusText: '', url: u, headers: res.headers,
      arrayBuffer: () => res.arrayBuffer(), json: () => res.json(), text: () => res.text(), blob: () => res.blob() };
  };
  for (const AC of [window.AudioContext, window.webkitAudioContext].filter(Boolean)) {
    const dec = AC.prototype.decodeAudioData;
    AC.prototype.decodeAudioData = function (ab, ok, fel) {
      const p = dec.call(this, ab, (b) => { st.avkodade++; ok && ok(b); }, fel);
      return p;
    };
  }
});
await page.goto(`http://127.0.0.1:${PORT}/`);
await page.waitForTimeout(2000);
const grafik = await page.evaluate(() => document.querySelectorAll('canvas').length);   // Pixel FC ritar allt i kod
await page.mouse.click(400, 300);   // första trycket låser upp ljudet och startar laddningen
let s = {};
for (let i = 0; i < 40; i++) {
  await page.waitForTimeout(500);
  s = await page.evaluate(() => ({ ...window.__ljud }));
  if (s.hamtade > 0 && s.avkodade >= s.hamtade) break;
}
await br.close();
srv.close?.();

console.log(`${GAMMAL ? '[gamla koden] ' : ''}ljudfiler hämtade med status 0: ${s.hamtade}, avkodade: ${s.avkodade}; manifest med status 0: ${s.json}, grafik laddad: ${grafik}`);
const ok = s.hamtade > 0 && s.avkodade === s.hamtade && grafik > 0 && !errs.length;
if (errs.length) console.log(errs.join('\n'));
console.log(ok ? '✓ ljudet och grafiken laddas fast filservern svarar status 0' : '✗ ljud eller grafik kastades bort vid status 0');
process.exit(GAMMAL ? (ok ? 1 : 0) : (ok ? 0 : 1));
