// Lagnamn och serier per land (s5): startar en ny klubb i några länder och språk och tar bilder av tabellen och
// serierna. Visar också namnen i konsolen.
//   PP_PORT=8987 node tools/lagnamn-bilder.mjs [--ut=shots/lagnamn]
import { createRequire } from 'node:module';
import fs from 'node:fs';
import { startServer } from './serve.mjs';

const require = createRequire(import.meta.url);
let pw; try { pw = require('playwright'); } catch { pw = require('C:/GamesProjects/toy-tycoon/node_modules/playwright'); }
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith(`--${k}=`)); return a ? a.slice(k.length + 3) : d; };
const OUT = arg('ut', 'shots/lagnamn');
fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
const PORT = +(process.env.PP_PORT || 8987);
const srv = await startServer(PORT);
const browser = await pw.chromium.launch({ channel: 'msedge', args: ['--use-angle=d3d11'] }).catch(() => pw.chromium.launch());
const errors = [];
const FALL = [['sv', 'SE'], ['de', 'DE'], ['ar', 'EG'], ['en', 'US'], ['sv', 'DE']];
for (const [sprak, land] of FALL) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  const page = await ctx.newPage();
  page.on('console', (m) => { if (m.type() === 'error' && !/favicon/.test(m.location()?.url || '')) errors.push(`${sprak}/${land}: ${m.text()}`); });
  page.on('pageerror', (e) => errors.push(`${sprak}/${land}: [pageerror] ${e.message}`));
  const tap = async (sel) => { await page.waitForSelector(sel, { timeout: 5000 }); await page.click(sel); await page.waitForTimeout(250); };
  await page.goto(`http://127.0.0.1:${PORT}/index.html?sprak=${sprak}`);
  await page.evaluate(() => { localStorage.clear(); localStorage.setItem('pixelfc.guide', JSON.stringify({ step: 99, done: true })); });
  await page.goto(`http://127.0.0.1:${PORT}/index.html?sprak=${sprak}`);
  await page.waitForSelector('#klubbnamn', { timeout: 8000 });
  await tap(`[data-act=nat][data-n="${land}"]`); await tap('#ny-nasta'); await tap('#ny-nasta'); await tap('[data-act=start]');
  await page.waitForTimeout(700);
  const lag = await page.evaluate(() => window.__pfc.G.S.teams.map((t) => `${t.div}:${t.name}`));
  console.log(`${sprak}/${land}:`);
  for (let d = 0; d < 5; d++) console.log(`  ${d}: ${lag.filter((x) => x.startsWith(d + ':')).map((x) => x.slice(2)).join(', ')}`);
  await page.evaluate(() => { document.querySelector('#ruta.oppen [data-r=stang]')?.click(); document.querySelector('#ark.oppen [data-act=stang]')?.click(); });
  await page.click('[data-g=hoppa]', { timeout: 2000 }).catch(() => {});
  await page.waitForTimeout(400);
  await page.evaluate(() => { document.querySelector('#ruta.oppen [data-r=stang]')?.click(); document.querySelector('#ark.oppen [data-act=nej]')?.click(); });
  await page.waitForTimeout(400);
  await tap('#f-tabell');
  await page.screenshot({ path: `${OUT}/${sprak}-${land}-tabell.png` });
  await tap('#ark [data-act=tab][data-t=serier]');
  await page.screenshot({ path: `${OUT}/${sprak}-${land}-serier.png` });
  await ctx.close();
}
console.log(errors.length ? 'KONSOLFEL:\n' + errors.join('\n') : 'inga konsolfel');
await browser.close(); srv.close();
