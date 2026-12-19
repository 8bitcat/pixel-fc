// Granskningsbilden till köpen i App Store Connect: butiken i spelet på en iPhone (1242×2208 stående, JPEG), engelska.
//   node tools/iap-bild.mjs   → store/iap/granskning.jpg   (laddas upp med node tools/asc-iap.mjs allt / bild)
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startServer } from './serve.mjs';

const require = createRequire(import.meta.url);
let pw; try { pw = require('playwright'); } catch { pw = require('C:/GamesProjects/toy-tycoon/node_modules/playwright'); }
const PORT = +(process.env.PP_PORT || 8986);
const UT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'store', 'iap', 'granskning.jpg');
fs.mkdirSync(path.dirname(UT), { recursive: true });
const srv = await startServer(PORT);
const browser = await pw.chromium.launch({ channel: 'msedge' }).catch(() => pw.chromium.launch());
try {
  const page = await browser.newPage({ viewport: { width: 414, height: 736 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  await page.route('https://stats.8bitcat.io/**', (r) => r.fulfill({ status: 204, body: '' }));
  await page.addInitScript(() => { if (!sessionStorage.getItem('ib')) { sessionStorage.setItem('ib', '1'); localStorage.clear(); localStorage.setItem('pixelfc.guide', JSON.stringify({ step: 99, done: true })); } });
  await page.goto(`http://127.0.0.1:${PORT}/index.html?sprak=en&testkop=1`);
  await page.waitForSelector('#klubbnamn');
  await page.fill('#klubbnamn', 'Pixel FC');
  await page.click('[data-act=start]', { force: true });
  await page.waitForSelector('#b-butik');
  await page.waitForTimeout(600);
  if (await page.$('[data-g=hoppa]')) await page.click('[data-g=hoppa]', { force: true });
  await page.waitForTimeout(300);
  await page.click('#b-butik', { force: true });
  await page.waitForTimeout(900);
  await page.screenshot({ path: UT, type: 'jpeg', quality: 92 });
  console.log('✓', UT);
} finally { await browser.close().catch(() => {}); srv.close?.(); process.exit(0); }
