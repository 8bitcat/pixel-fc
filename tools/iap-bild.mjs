// Granskningsbilden till köpen i App Store Connect: butiken i spelet på en iPhone (2208×1242, JPEG), engelska.
//   node tools/iap-bild.mjs   → app/store/iap/granskning.jpg   (laddas upp med node app/tools/asc-iap.mjs allt / bild)
//   node tools/iap-bild.mjs retro → app/store/iap/retro.jpg: designern med Retropaketets delar och butiken öppen vid paketet
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startServer } from './serve.mjs';

const PORT = +(process.env.PP_PORT || 8986);   // aldrig 8792
const RETRO = process.argv[2] === 'retro';
const UT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'app', 'store', 'iap', RETRO ? 'retro.jpg' : 'granskning.jpg');
fs.mkdirSync(path.dirname(UT), { recursive: true });
const srv = await startServer(PORT);
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 736, height: 414 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, locale: 'en-US' });
  await page.addInitScript(() => { try { localStorage.clear(); localStorage.setItem('toytycoon.lang', 'en'); } catch { /* */ } });
  await page.route('https://stats.8bitcat.io/**', (r) => r.fulfill({ status: 204, body: '' }));
  await page.goto(`http://127.0.0.1:${PORT}/index.html?testkop=1`);
  await page.waitForFunction(() => window.__st?.scene === 'start');
  // ett spel på gång bakom butiken
  if (RETRO) await page.evaluate(() => { const G = window.__st.G; G.persist = () => {}; G.playLevel(0, true); G.game.st.toast = null; G.game.openDesigner(); G.game.st.designer.start('figure'); G.game.st.designer.ds.step = 10; G.openShop('retro', 'designer'); });
  else await page.evaluate(() => { const G = window.__st.G; G.persist = () => {}; G.playLevel(0, true); G.game.st.toast = null; G.openShop(); });
  await page.waitForTimeout(800);
  await page.screenshot({ path: UT, type: 'jpeg', quality: 92 });
  console.log('✓', UT);
} finally { await browser.close(); srv.close?.(); }
