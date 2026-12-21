// Matchens animationer, bild för bild: spelar en match där nästan allt händer (mål åt båda hållen, räddningar, hörna,
// inkast, frispark med mur, straff, kort, skada, byte) och tar skärmbilder i rätt ögonblick: keeperns kast och grepp,
// bollen i nätet, målfirandet, inkastet, domaren med kortet, muren, hörnan, glidtacklingen, den skadade, bytet,
// halvtid, slutsignalen och kameraåkningen vid avsparken. Motorn stegas för hand (V.update), så bilderna är exakta.
//   PP_PORT=8986 node tools/match-anim.mjs [--lang=3 --kort=2 --ljus=2 --fans=900] [--ut=shots/anim]
import { createRequire } from 'node:module';
import fs from 'node:fs';
import { startServer } from './serve.mjs';

const require = createRequire(import.meta.url);
let pw; try { pw = require('playwright'); } catch { pw = require('C:/GamesProjects/toy-tycoon/node_modules/playwright'); }
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith(`--${k}=`)); return a ? a.slice(k.length + 3) : d; };
const OUT = arg('ut', 'shots/anim');
const B = { lang: +arg('lang', 3), kort: +arg('kort', 2), ljus: +arg('ljus', 2), traning: +arg('traning', 3) }, FANS = +arg('fans', 900);
fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
const PORT = +(process.env.PP_PORT || 8986);
const srv = await startServer(PORT);
const browser = await pw.chromium.launch({ channel: 'msedge', args: ['--use-angle=d3d11'] }).catch(() => pw.chromium.launch());
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
const page = await ctx.newPage();
const errors = [];
page.on('console', (m) => { if (m.type() === 'error' && !/favicon/.test(m.location()?.url || '')) errors.push(m.text()); });
page.on('pageerror', (e) => errors.push('[pageerror] ' + e.message));
const tap = async (sel) => { await page.waitForSelector(sel, { timeout: 5000 }); await page.click(sel); await page.waitForTimeout(200); };

await page.goto(`http://127.0.0.1:${PORT}/index.html?sprak=sv`);
await page.evaluate(() => { localStorage.clear(); localStorage.setItem('pixelfc.guide', JSON.stringify({ step: 99, done: true })); });
await page.goto(`http://127.0.0.1:${PORT}/index.html?sprak=sv`);
await page.waitForSelector('#klubbnamn', { timeout: 8000 });
await page.fill('#klubbnamn', 'Ängsby FC');
await tap('[data-act=nat][data-n="SE"]'); await tap('#ny-nasta'); await tap('#ny-nasta'); await tap('[data-act=start]');
await page.waitForTimeout(600);

// ett frö där nästan allt händer, på hemmaplan
const found = await page.evaluate(([B, FANS]) => {
  const { G, sim } = window.__pfc, S = G.S, base = S.seed;
  Object.assign(S.buildings, B); S.fans = FANS;
  const W = { goal0: 4, goal1: 3, save: 2, corner: 1, throw: 1, red: 2, penalty: 2, fkd: 3, wall: 1, yellow: 2, injury: 3, sub: 2, home: 6 };
  let best = null;
  for (let k = 0; k < 300; k++) {
    S.seed = (base + k * 7919) >>> 0;
    const fits = S.squad.map((p) => p.fit);
    const M = sim.prepareMatch(S); sim.playAll(M);
    S.squad.forEach((p, i) => { p.fit = fits[i]; });
    const E = M.events, has = (f) => E.some(f);
    const got = { goal0: has((e) => e.type === 'goal' && e.team === 0), goal1: has((e) => e.type === 'goal' && e.team === 1), save: has((e) => e.type === 'save'), corner: has((e) => e.type === 'corner'),
      throw: has((e) => e.type === 'throw'), red: has((e) => e.type === 'red'), penalty: has((e) => e.type === 'penalty'), fkd: has((e) => e.type === 'freekick' && e.danger), wall: has((e) => e.type === 'wall'),
      yellow: has((e) => e.type === 'yellow'), injury: has((e) => e.type === 'injury'), sub: has((e) => e.type === 'sub'), home: !!M.meta.home };
    const sc = Object.keys(W).reduce((a, q) => a + (got[q] ? W[q] : 0), 0);
    if (!best || sc > best.sc) best = { sc, seed: S.seed, got, score: M.score.slice() };
  }
  S.seed = best.seed;
  return best;
}, [B, FANS]);
console.log('frö:', JSON.stringify(found));

// spela på hemmaplan (våra läktare och vår publik), om inte --borta
await page.evaluate((borta) => {
  const P = window.__pfc, G = P.G; G.playMatch();
  const M = G.match.M;
  if (!borta && !M.meta.home) { M.meta.home = true; const on = G.match.V.onEvent; const ln = [...document.querySelectorAll('#mhud .lagn')]; if (ln.length === 2) [ln[0].textContent, ln[1].textContent] = [ln[1].textContent, ln[0].textContent];
    G.match.V = P.makeMatchView(M, { pitchLvl: Math.min(4, Math.floor((G.S.buildings.lang + G.S.buildings.traning) / 2)), arena: P.arenaOf(G.S, M), onEvent: on }); }
  G.match.V.speed = 0;
}, process.argv.includes('--borta'));
let n = 0;
const snap = async (name) => { await page.waitForTimeout(120); await page.screenshot({ path: `${OUT}/${String(++n).padStart(2, '0')}-${name}.png` }); };
// stega matchen (1/30 s per bild) tills villkoret är sant; villkoret skrivs som en funktionskropp med M och V
const until = (pred, max = 400) => page.evaluate(([pred, max]) => {
  const { V, M } = window.__pfc.G.match, f = new Function('M', 'V', 'return (' + pred + ')');
  V.speed = 1;
  for (let i = 0; i < max * 30; i++) {
    if (M.pauseHalf) { document.querySelector('#ark [data-act=vidare]')?.click(); M.pauseHalf = false; }
    V.update(1 / 30);
    if (f(M, V)) { V.speed = 0; return true; }
    if (M.done && !(M.post && M.post.t < 4)) break;
  }
  V.speed = 0; return false;
}, [pred, max]);
const fwd = (sec) => until(`(V.__u = (V.__u || 0) + 1) >= ${Math.round(sec * 30)} && !(V.__u = 0)`, sec + 1);

// kameraåkningen in i matchen
await page.evaluate(() => { const { V } = window.__pfc.G.match; V.update(0.4); }); await snap('intro-laktaren');
await until('V.intro <= 0'); await snap('intro-avspark');

const tagna = {};
const want = [
  ['dyk', "M.pl.some((s) => s.keeper && s.anim === 'dive' && s.at > 0.3)"],
  ['grepp', "M.pl.some((s) => s.keeper && s.anim === 'hold') && M.ball.owner && M.ball.owner.keeper"],
  ['inkast-haller', "M.pl.some((s) => s.throwHold) && M.restart && M.restart.wait < 0.3"],
  ['inkast-kast', "M.pl.some((s) => s.anim === 'throw' && s.throwF === 1)"],
  ['kort', "M.ref.anim === 'kort' && M.ref.card"],
  ['mur', "M.state === 'restart' && M.restart && M.restart.danger && M.restart.wait < 0.15"],
  ['horna', "M.state === 'restart' && M.restart && M.restart.kind === 'corner' && M.restart.wait < 0.2"],
  ['glid', "M.pl.some((s) => s.anim === 'slide' && s.at > 0.12)"],
  ['skadad', "M.pl.some((s) => s.hurt && s.anim === 'fall' && s.injT > 0 && s.injT < 1.6)"],
  ['byte', "M.walkers.some((w) => !w.card && w.at > 1.5)"],
  ['utvisad', "M.walkers.some((w) => w.card && w.moving && w.at > 1)"],
];
const lagg = async (name) => { tagna[name] = (tagna[name] || 0) + 1; await snap(`${name}-${tagna[name]}`); };
for (let guard = 0; guard < 400; guard++) {
  const pred = `M.state === 'goal' || M.pauseHalf || M.done || ` + want.filter(([k]) => (tagna[k] || 0) < 2).map(([, p]) => `(${p})`).join(' || ');
  const ok = await until(pred, 200);
  const st = await page.evaluate((w) => { const { M, V } = window.__pfc.G.match; const f = (p) => new Function('M', 'V', 'return (' + p + ')')(M, V); return { goal: M.state === 'goal', half: !!M.pauseHalf, done: M.done, hit: w.filter(([k, p]) => f(p)).map(([k]) => k) }; }, want);
  if (!ok || st.done) break;
  if (st.half) { await snap('halvtid'); await page.evaluate(() => { document.querySelector('#ark [data-act=vidare]')?.click(); window.__pfc.G.match.M.pauseHalf = false; }); await page.waitForTimeout(250); continue; }
  if (st.goal) {
    await fwd(0.25); await lagg('mal-natet');
    await fwd(1.6); await lagg('mal-firande');
    await until("M.state !== 'goal'", 10);
    continue;
  }
  const k = st.hit.find((q) => (tagna[q] || 0) < 2);
  if (k) { await lagg(k); await fwd(0.5); } else await fwd(0.2);
}
// slutsignalen: vinnarna jublar, förlorarna sitter
await until('M.done', 200);
await page.evaluate(() => { const { V } = window.__pfc.G.match; for (let i = 0; i < 60; i++) V.update(1 / 30); });
await snap('slutsignal');
console.log('bilder:', n, JSON.stringify(tagna));
console.log(errors.length ? 'KONSOLFEL:\n' + errors.join('\n') : 'inga konsolfel');
await browser.close(); srv.close();
process.exit(errors.length ? 1 : 0);
