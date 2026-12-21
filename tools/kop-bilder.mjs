// Granskningsbilderna till de nya köpen (p8 klubbpasset, p9 utseendepaketen): butiken i spelet på engelska med
// produktens rad mitt på skärmen och markerad. Exakt 1206×2622 (iPhone 6,3"), JPEG, en bild per produkt.
//   PP_PORT=8987 node tools/kop-bilder.mjs   → docs/kop-bilder/<nyckel>.jpg
// Anropar inga Apple-API:er; bilderna laddas upp först när produkterna skapas.
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startServer } from './serve.mjs';

const require = createRequire(import.meta.url);
let pw; try { pw = require('playwright'); } catch { pw = require('C:/GamesProjects/toy-tycoon/node_modules/playwright'); }
const PORT = +(process.env.PP_PORT || 8987);
const UT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'docs', 'kop-bilder');
fs.mkdirSync(UT, { recursive: true });
const NYCKLAR = ['klubbpass', 'drakter', 'bollar', 'arenor'];
const srv = await startServer(PORT);
const browser = await pw.chromium.launch({ channel: 'msedge', args: ['--use-angle=d3d11'] }).catch(() => pw.chromium.launch());
const fel = [];
try {
  for (const k of NYCKLAR) {
    const page = await browser.newPage({ viewport: { width: 402, height: 874 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
    page.on('pageerror', (e) => fel.push(String(e)));
    page.on('console', (m) => { if (m.type() === 'error') fel.push(m.text()); });
    await page.route('https://stats.8bitcat.io/**', (r) => r.fulfill({ status: 204, body: '' }));
    const url = `http://127.0.0.1:${PORT}/index.html?sprak=en&testkop=1`;
    await page.goto(url);
    await page.waitForFunction(() => window.__pfc?.sim);
    await page.evaluate(() => {   // en ny klubb utan guide och tips
      localStorage.clear();
      localStorage.setItem('pixelfc.guide', JSON.stringify({ step: 99, done: true })); localStorage.setItem('pixelfc.tips', JSON.stringify({ n: 9, tryckt: true }));
      const { sim, G } = window.__pfc; G.S = null;
      const S = sim.newGame({ name: 'Pixel FC', nat: 'GB', kit: { shirt: 0x284a88, shirt2: 0xfff8ec, shorts: 0xfff8ec, socks: 0x284a88, pattern: 'stripes' }, crest: [1, 3] });
      localStorage.setItem('pixelfc.save', sim.serialize(S));
    });
    await page.goto(url);
    await page.waitForFunction(() => window.__pfc?.ready);
    await page.waitForTimeout(700);
    for (let i = 0; i < 3 && await page.$('#ark.oppen'); i++) { await page.click('#ark .stang').catch(() => {}); await page.waitForTimeout(300); }
    await page.click('#b-butik');
    await page.waitForTimeout(900);
    const finns = await page.evaluate((k) => {
      const r = document.getElementById('bu-' + k); if (!r) return false;
      r.scrollIntoView({ block: 'center' });
      r.style.outline = '3px solid #e8a020'; r.style.outlineOffset = '-3px'; r.style.borderRadius = '6px';
      return true;
    }, k);
    if (!finns) { fel.push(`raden #bu-${k} saknas`); await page.close(); continue; }
    await page.waitForTimeout(400);
    const fil = path.join(UT, k + '.jpg');
    await page.screenshot({ path: fil, type: 'jpeg', quality: 92 });
    const b = fs.readFileSync(fil);
    // JPEG-storleken ur SOF0/SOF2-blocket
    let i = 2, w = 0, h = 0;
    while (i < b.length) { const m = b[i + 1], len = b.readUInt16BE(i + 2); if (m >= 0xc0 && m <= 0xc2) { h = b.readUInt16BE(i + 5); w = b.readUInt16BE(i + 7); break; } i += 2 + len; }
    if (w !== 1206 || h !== 2622) fel.push(`${k}.jpg är ${w}×${h}, ska vara 1206×2622`);
    console.log(`${w === 1206 && h === 2622 ? '✓' : '✗'} ${fil} (${w}×${h})`);
    await page.close();
  }
} finally { await browser.close().catch(() => {}); srv.close?.(); }
if (fel.length) { console.log('FEL:\n' + fel.join('\n')); process.exit(1); }
console.log('inga konsolfel');
process.exit(0);
