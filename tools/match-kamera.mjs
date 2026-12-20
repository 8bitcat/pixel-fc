// Kameran och avsparken: skärmbilder av varje mål och skott mot det övre målet (syns hela målet under resultatraden?)
// och av avsparken efter ett mål (står alla på egen planhalva?). Loggar hur många som står fel vid varje avspark.
//   node tools/match-kamera.mjs [--sprak=ar]   bilder i shots/kamera/ (eller shots/kamera-<språk>/)
import { createRequire } from 'node:module';
import fs from 'node:fs';
import { startServer } from './serve.mjs';

const require = createRequire(import.meta.url);
let pw; try { pw = require('playwright'); } catch { pw = require('C:/GamesProjects/toy-tycoon/node_modules/playwright'); }
const SPRAK = (process.argv.find((a) => a.startsWith('--sprak=')) || '--sprak=sv').slice(8);
const OUT = SPRAK === 'sv' ? 'shots/kamera' : 'shots/kamera-' + SPRAK;
fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
const PORT = +(process.env.PP_PORT || 8995);
const srv = await startServer(PORT);
const browser = await pw.chromium.launch({ channel: 'msedge', args: ['--use-angle=d3d11'] }).catch(() => pw.chromium.launch());
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true });
const page = await ctx.newPage();
const errors = [];
page.on('console', (m) => { if (m.type() === 'error' && !/favicon/.test(m.location()?.url || '')) errors.push(m.text()); });
page.on('pageerror', (e) => errors.push('[pageerror] ' + e.message));
const tap = async (sel) => { await page.waitForSelector(sel, { timeout: 5000 }); await page.click(sel); await page.waitForTimeout(200); };

await page.goto(`http://localhost:${PORT}/index.html?sprak=${SPRAK}`);
await page.evaluate(() => { localStorage.clear(); localStorage.setItem('pixelfc.guide', JSON.stringify({ step: 99, done: true })); });
await page.goto(`http://localhost:${PORT}/index.html?sprak=${SPRAK}`);
await page.waitForSelector('#klubbnamn', { timeout: 8000 });
await page.fill('#klubbnamn', 'Ängsby FC');
await tap('[data-act=nat][data-n="SE"]'); await tap('#ny-nasta'); await tap('#ny-nasta'); await tap('[data-act=start]');
await page.waitForTimeout(600);

// en match med många mål åt båda hållen
await page.evaluate(() => {
  const { G, sim } = window.__pfc, S = G.S, base = S.seed;
  let best = null;
  for (let k = 0; k < 200; k++) {
    S.seed = (base + k * 7919) >>> 0;
    const fits = S.squad.map((p) => p.fit);
    const M = sim.prepareMatch(S); sim.playAll(M);
    S.squad.forEach((p, i) => { p.fit = fits[i]; });
    const g = M.score[0] + M.score[1] * 1.2 + Math.min(M.score[0], M.score[1]);
    if (!best || g > best.g) best = { g, seed: S.seed };
  }
  S.seed = best.seed;
});

await page.evaluate(() => {
  const { G } = window.__pfc; G.playMatch();
  const V = G.match.V, M = G.match.M, on = V.onEvent;
  window.__q = []; window.__ko = [];
  V.onEvent = (e) => { on(e); if (e.type === 'goal' || e.type === 'shot') { window.__q.push({ type: e.type, team: e.team, by: M.ball.y }); V.speed = 0; } };
  // avsparken: när spelet börjar efter ett mål, räkna spelarna på fel planhalva
  let was = M.state;
  setInterval(() => {
    if (was === 'kickoff' && M.state === 'play' && M.t > 1) {
      const fel = M.pl.filter((s) => (s.team === 0 ? s.y < 52.5 - 0.5 : s.y > 52.5 + 0.5)).length;
      window.__ko.push({ t: +M.t.toFixed(1), fel }); window.__q.push({ type: 'avspark', fel }); V.speed = 0;
    }
    was = M.state;
  }, 5);
  V.speed = 3;
});
let n = 0;
const snap = async (name) => { await page.waitForTimeout(150); await page.screenshot({ path: `${OUT}/${String(++n).padStart(2, '0')}-${name}.png` }); };
const run = async (ms) => { await page.evaluate(() => { window.__pfc.G.match.V.speed = 1; }); await page.waitForTimeout(ms); await page.evaluate(() => { window.__pfc.G.match.V.speed = 0; }); };
const tagna = { upp: 0, ned: 0, ko: 0 };
for (let guard = 0; guard < 6000; guard++) {
  const st = await page.evaluate(() => ({ e: window.__q.shift() || null, done: !window.__pfc.G.match || window.__pfc.G.match.M.done, half: window.__pfc.G.match?.M.pauseHalf }));
  if (st.done) break;
  if (st.half) { await page.evaluate(() => { const G = window.__pfc.G; document.querySelector('#ark [data-act=vidare]')?.click(); G.match.M.pauseHalf = false; G.match.V.speed = 3; }); await page.waitForTimeout(300); continue; }
  if (!st.e) { await page.waitForTimeout(40); continue; }
  const e = st.e;
  if (e.type === 'shot' && e.team === 0 && tagna.upp < 4) { await run(350); await snap(`skott-upp-${++tagna.upp}`); }
  else if (e.type === 'shot' && e.team === 1 && tagna.ned < 2) { await run(350); await snap(`skott-ned-${++tagna.ned}`); }
  else if (e.type === 'goal') { await snap(`mal-lag${e.team}`); }
  else if (e.type === 'avspark' && tagna.ko < 4) { await snap(`avspark-${++tagna.ko}-fel${e.fel}`); }
  await page.evaluate(() => { const V = window.__pfc.G.match?.V; if (V && !window.__q.length) V.speed = 3; });
}
// rapporten efter matchen: Resultat och Matchanalys
await page.waitForSelector('#rapport-ok', { timeout: 20000 }).catch(() => {});
const skipGuide = async () => { const h = await page.$('#guide [data-g=hoppa]'); if (h && await h.isVisible()) { await h.click(); await page.waitForTimeout(200); } };
await skipGuide();
await snap('rapport-resultat');
if (await page.$('#rt-analys')) {
  await page.click('#rt-analys'); await snap('rapport-analys');
  await page.evaluate(() => { const b = document.querySelector('#ark .bladkropp'); if (b) b.scrollTop = 9999; }); await snap('rapport-analys-spelare');
}
console.log('avsparkar (spelare på fel planhalva när spelet börjar):', JSON.stringify(await page.evaluate(() => window.__ko).catch(() => [])));
console.log('bilder:', n, JSON.stringify(tagna));
console.log(errors.length ? 'KONSOLFEL:\n' + errors.join('\n') : 'inga konsolfel');
await browser.close(); srv.close();
process.exit(errors.length ? 1 : 0);
