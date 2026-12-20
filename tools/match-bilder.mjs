// Skärmbilder av matchens nya moment: dribbling (gul ring), frispark (domaren blåser), mur, gult och rött kort
// (spelaren går av), straff, skada och inkast (bollen över huvudet). Letar först upp en match där allt händer,
// spelar den sedan i matchvyn och fryser bilden vid varje moment. Bilder i shots/match/.
//   node tools/match-bilder.mjs
import { createRequire } from 'node:module';
import fs from 'node:fs';
import { startServer } from './serve.mjs';

const require = createRequire(import.meta.url);
let pw; try { pw = require('playwright'); } catch { pw = require('C:/GamesProjects/toy-tycoon/node_modules/playwright'); }
const OUT = 'shots/match';
fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
const PORT = +(process.env.PP_PORT || 8994);
const srv = await startServer(PORT);
const browser = await pw.chromium.launch({ channel: 'msedge', args: ['--use-angle=d3d11'] }).catch(() => pw.chromium.launch());
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true });
const page = await ctx.newPage();
const errors = [];
page.on('console', (m) => { if (m.type() === 'error' && !/favicon/.test(m.location()?.url || '')) errors.push(m.text() + ' ' + (m.location()?.url || '')); });   // provservern har ingen favicon
page.on('pageerror', (e) => errors.push('[pageerror] ' + e.message));
page.on('response', (r) => { if (r.status() >= 400 && !/favicon/.test(r.url())) errors.push(`${r.status()} ${r.url()}`); });
const tap = async (sel) => { await page.waitForSelector(sel, { timeout: 5000 }); await page.click(sel); await page.waitForTimeout(200); };

await page.goto(`http://localhost:${PORT}/index.html?sprak=sv`);
await page.evaluate(() => { localStorage.clear(); localStorage.setItem('pixelfc.guide', JSON.stringify({ step: 99, done: true })); });
await page.goto(`http://localhost:${PORT}/index.html?sprak=sv`);
await page.waitForSelector('#klubbnamn', { timeout: 8000 }).catch(async (e) => { await page.screenshot({ path: OUT + '/fel.png' }); console.log('FEL', errors.join(' | ')); throw e; });
await page.fill('#klubbnamn', 'Ängsby FC');
await tap('[data-act=nat][data-n="SE"]'); await tap('#ny-nasta'); await tap('#ny-nasta'); await tap('[data-act=start]');
await page.waitForTimeout(600);

// leta upp en match med rött kort, straff, frispark i skottläge och skada
const found = await page.evaluate(() => {
  const { G, sim } = window.__pfc, S = G.S, base = S.seed;
  for (let k = 0; k < 400; k++) {
    S.seed = (base + k * 7919) >>> 0;
    const fits = S.squad.map((p) => p.fit);
    const M = sim.prepareMatch(S); sim.playAll(M);
    S.squad.forEach((p, i) => { p.fit = fits[i]; });
    const has = (t) => M.events.some((e) => e.type === t);
    if (has('red') && has('penalty') && M.events.some((e) => e.type === 'freekick' && e.danger) && has('yellow') && has('dribble') && has('throw')) return { k, ev: M.events.length };
  }
  S.seed = base; return null;
});
console.log('match:', JSON.stringify(found));

await page.evaluate(() => {
  const { G } = window.__pfc; G.playMatch();
  const V = G.match.V, on = V.onEvent;
  window.__q = [];
  const WANT = ['dribble', 'foul', 'yellow', 'red', 'freekick', 'penalty', 'injury', 'throw', 'wall'];
  V.onEvent = (e) => { on(e); if (WANT.includes(e.type)) { window.__q.push(e); V.speed = 0; } };
  V.speed = 3;
});
const taken = {};
const LIMIT = { dribble: 3, foul: 2, yellow: 2, red: 1, freekick: 2, penalty: 1, injury: 1, throw: 2, wall: 1 };
let n = 0;
const snap = async (name) => { await page.waitForTimeout(120); await page.screenshot({ path: `${OUT}/${String(++n).padStart(2, '0')}-${name}.png` }); };
// spela i vanlig fart tills fasta situationen nästan ska slås (muren står, inkastaren har bollen över huvudet)
const untilTaken = async () => { await page.evaluate(() => { window.__pfc.G.match.V.speed = 1; });
  await page.waitForFunction(() => { const M = window.__pfc.G.match?.M; return !M || M.state !== 'restart' || (M.restart && M.restart.wait < 0.35); }, null, { timeout: 15000 }).catch(() => {});
  await page.evaluate(() => { const G = window.__pfc.G; if (G.match) G.match.V.speed = 0; }); };
const run = async (ms) => { await page.evaluate(() => { window.__pfc.G.match.V.speed = 1; }); await page.waitForTimeout(ms); await page.evaluate(() => { window.__pfc.G.match.V.speed = 0; }); };
for (let guard = 0; guard < 4000; guard++) {
  const st = await page.evaluate(() => ({ e: window.__q.shift() || null, done: !window.__pfc.G.match || window.__pfc.G.match.M.done, half: window.__pfc.G.match?.M.pauseHalf }));
  if (st.done) break;
  if (st.half) { await page.evaluate(() => { const G = window.__pfc.G; document.querySelector('#ark [data-act=vidare]')?.click(); G.match.M.pauseHalf = false; G.match.V.speed = 3; }); await page.waitForTimeout(300); continue; }
  if (!st.e) { await page.waitForTimeout(60); continue; }
  const e = st.e;
  if ((taken[e.type] || 0) < LIMIT[e.type]) {
    taken[e.type] = (taken[e.type] || 0) + 1;
    const tag = `${e.type}-${taken[e.type]}`;
    if (e.type === 'dribble') { await run(250); await snap(tag); }
    else if (e.type === 'foul') { await snap(tag); }
    else if (e.type === 'yellow') { await run(200); await snap(tag); }
    else if (e.type === 'red') { await run(200); await snap(tag); await run(1300); await snap(tag + '-gar-av'); }
    else if (e.type === 'freekick') { if (!e.danger) { taken.freekick--; } else { await untilTaken(); await snap(tag + '-mur'); } }
    else if (e.type === 'penalty') { await untilTaken(); await snap(tag); }
    else if (e.type === 'injury') { await run(300); await snap(tag); }
    else if (e.type === 'throw') { await untilTaken(); await snap(tag); }
    else if (e.type === 'wall') { await snap(tag); }
  }
  await page.evaluate(() => { const V = window.__pfc.G.match?.V; if (V && !window.__q.length) V.speed = 3; });
}
console.log('bilder:', JSON.stringify(taken));
console.log(errors.length ? 'KONSOLFEL:\n' + errors.join('\n') : 'inga konsolfel');
await browser.close(); srv.close();
process.exit(errors.length ? 1 : 0);
