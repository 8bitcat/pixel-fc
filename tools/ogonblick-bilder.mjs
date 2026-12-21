// De avgörande ögonblicken (s4) i webbläsaren: letar upp en match där vårt lag får en straff/frispark/friläge och en
// där motståndarna får det, stegar matchen tills den stannar, tar bilder av panelen, trycker i målet och följer skottet.
// Tar också bilder av hjälptexten (första gången), av tidsgränsen (datorn väljer) och av inställningen i Meny.
//   PP_PORT=8987 node tools/ogonblick-bilder.mjs [--sprak=sv] [--ut=shots/ogonblick]
import { createRequire } from 'node:module';
import fs from 'node:fs';
import { startServer } from './serve.mjs';

const require = createRequire(import.meta.url);
let pw; try { pw = require('playwright'); } catch { pw = require('C:/GamesProjects/toy-tycoon/node_modules/playwright'); }
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith(`--${k}=`)); return a ? a.slice(k.length + 3) : d; };
const SPRAK = arg('sprak', 'sv'), OUT = arg('ut', 'shots/ogonblick' + (SPRAK === 'sv' ? '' : '-' + SPRAK));
fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
const PORT = +(process.env.PP_PORT || 8987);
const srv = await startServer(PORT);
const browser = await pw.chromium.launch({ channel: 'msedge', args: ['--use-angle=d3d11'] }).catch(() => pw.chromium.launch());
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
const page = await ctx.newPage();
const errors = [];
page.on('console', (m) => { if (m.type() === 'error' && !/favicon/.test(m.location()?.url || '')) errors.push(m.text()); });
page.on('pageerror', (e) => errors.push('[pageerror] ' + e.message));
const tap = async (sel) => { await page.waitForSelector(sel, { timeout: 5000 }); await page.click(sel); await page.waitForTimeout(200); };
let n = 0;
const snap = async (name) => { await page.waitForTimeout(140); await page.screenshot({ path: `${OUT}/${String(++n).padStart(2, '0')}-${name}.png` }); };

await page.goto(`http://127.0.0.1:${PORT}/index.html?sprak=${SPRAK}`);
await page.evaluate(() => { localStorage.clear(); localStorage.setItem('pixelfc.guide', JSON.stringify({ step: 99, done: true })); });
await page.goto(`http://127.0.0.1:${PORT}/index.html?sprak=${SPRAK}`);
await page.waitForSelector('#klubbnamn', { timeout: 8000 });
await tap('#ny-nasta'); await tap('#ny-nasta'); await tap('[data-act=start]');
await page.waitForTimeout(600);

// ett frö där det första ögonblicket är vårt (lag 0) eller deras (lag 1), så tidigt som möjligt
const hitta = (lag) => page.evaluate((lag) => {
  const { G, sim } = window.__pfc, S = G.S, base = S.seed;
  sim.tick(S);
  for (const p of S.squad) p.fit = 1;   // utvilat lag, så att matchen i vyn blir samma som i sökningen
  for (let k = 0; k < 400; k++) {
    S.seed = (base + k * 7919) >>> 0;
    const fits = S.squad.map((p) => p.fit);
    const M = sim.prepareMatch(S); M.choose = () => null; sim.playAll(M);
    S.squad.forEach((p, i) => { p.fit = fits[i]; });
    const m0 = M.moments[0];
    if (m0 && m0.team === lag && m0.t < 60) return { seed: S.seed, kind: m0.kind, t: m0.t };
  }
  S.seed = base; return null;
}, lag);
// stega (1/30 s per bild) tills villkoret är sant
const until = async (pred, max = 200) => { const r = await until0(pred, max); if (process.env.DBG) console.log('until', pred, r, await page.evaluate(() => { const M = window.__pfc.G.match.M; return JSON.stringify({ st: M.state, t: M.t, ch: !!M.choose, mo: M.moments.length, ogon: !!document.querySelector('#ogon'), seed: M.seed }); })); return r; };
const until0 = (pred, max = 200) => page.evaluate(([pred, max]) => {
  const { V, M } = window.__pfc.G.match, f = new Function('M', 'V', 'return (' + pred + ')');
  for (let i = 0; i < max * 30; i++) {
    if (M.pauseHalf) { document.querySelector('#ark [data-act=vidare]')?.click(); M.pauseHalf = false; }
    V.update(1 / 30);
    if (f(M, V)) return true;
    if (M.done) break;
  }
  return false;
}, [pred, max]);
const starta = async (seed) => {
  await page.evaluate((seed) => { const { G } = window.__pfc; G.S.seed = seed; G.playMatch(); for (const p of G.S.squad) p.fit = 1; G.match.V.speed = 0; G.match.V.intro = 0; }, seed);
  await page.waitForTimeout(200);
};
// tryck i panelens mål: fx, fy = andel av canvasen
const tryck = async (fx, fy) => {
  const b = await page.locator('#ogon canvas').boundingBox();
  await page.touchscreen.tap(b.x + b.width * fx, b.y + b.height * fy);
};
const forlopp = async (namn) => {
  await page.waitForTimeout(450);   // valet syns, sedan går skottet
  await page.evaluate(() => { window.__pfc.G.match.V.speed = 1; });
  await until('M.state !== "moment" && M.ball.shot && !M.ball.shot.done', 3);
  await until('(V.__u = (V.__u || 0) + 1) >= 4 && !(V.__u = 0)', 2); await snap(namn + '-skott');
  await until('!M.ball.shot || M.ball.shot.done || M.state === "goal"', 4);
  await until('(V.__u = (V.__u || 0) + 1) >= 8 && !(V.__u = 0)', 2); await snap(namn + '-utfall');
  return page.evaluate(() => { const M = window.__pfc.G.match.M, m = M.moments.at(-1); return m && { kind: m.kind, team: m.team, pick: m.pick, aim: m.aim, dive: m.dive, outcome: m.outcome }; });
};
const rapport = [];

// 1) vårt ögonblick: sikta uppe i vänstra hörnet
const f0 = await hitta(0);
console.log('vårt ögonblick:', JSON.stringify(f0));
if (f0) {
  await starta(f0.seed);
  await page.evaluate(() => { window.__pfc.G.match.V.speed = 1; });
  const ok = await until('M.state === "moment"', 400);
  await page.evaluate(() => { window.__pfc.G.match.V.speed = 0; });
  await page.waitForSelector('#ogon canvas', { timeout: 3000 });
  await snap('skott-panel');
  await tryck(0.2, 0.3);
  await page.waitForTimeout(120); await snap('skott-valt');
  rapport.push({ ok, ...(await forlopp('skott')) });
}
// 2) deras ögonblick: keepern kastar sig åt höger
const f1 = await hitta(1);
console.log('deras ögonblick:', JSON.stringify(f1));
if (f1) {
  await starta(f1.seed);
  await page.evaluate(() => { window.__pfc.G.match.V.speed = 1; });
  const ok = await until('M.state === "moment"', 400);
  await page.evaluate(() => { window.__pfc.G.match.V.speed = 0; });
  await page.waitForSelector('#ogon canvas', { timeout: 3000 });
  await snap('keeper-panel');
  await tryck(0.8, 0.5);
  await page.waitForTimeout(120); await snap('keeper-valt');
  rapport.push({ ok, ...(await forlopp('keeper')) });
}
// 3) tidsgränsen: ingen trycker, datorn väljer efter 4 s
if (f0) {
  await starta(f0.seed);
  await page.evaluate(() => { window.__pfc.G.match.V.speed = 1; });
  await until('M.state === "moment"', 400);
  await page.evaluate(() => { window.__pfc.G.match.V.speed = 0; });
  await page.waitForSelector('#ogon canvas', { timeout: 3000 });
  await page.waitForTimeout(2000); await snap('tid-halvvags');
  await page.waitForTimeout(2600);
  const efter = await page.evaluate(() => { const M = window.__pfc.G.match.M; return { state: M.state, ready: !!M.moment?.ready, panel: !!document.querySelector('#ogon'), sista: M.moments.at(-1) && { pick: M.moments.at(-1).pick, outcome: M.moments.at(-1).outcome } }; });
  await page.evaluate(() => { window.__pfc.G.match.V.speed = 1; });
  await until('M.moments.length > 0', 3);
  const m = await page.evaluate(() => { const M = window.__pfc.G.match.M; return { state: M.state, panel: !!document.querySelector('#ogon'), sista: M.moments.at(-1) && { pick: M.moments.at(-1).pick, outcome: M.moments.at(-1).outcome } }; });
  rapport.push({ tidsgrans: efter, efterSteg: m });
}
// 4) «Till slut» mitt i ett ögonblick: panelen stängs och matchen räknas klart utan val
if (f0) {
  await starta(f0.seed);
  await page.evaluate(() => { window.__pfc.G.match.V.speed = 1; });
  await until('M.state === "moment"', 400);
  await page.evaluate(() => { window.__pfc.G.match.V.speed = 0; });
  await page.waitForSelector('#ogon canvas', { timeout: 3000 });
  await page.click('#m-slut'); await page.waitForTimeout(300);
  rapport.push({ tillSlut: await page.evaluate(() => { const M = window.__pfc.G.match?.M; return { done: M?.done, choose: !!M?.choose, panel: !!document.querySelector('#ogon'), moments: M?.moments.map((m) => m.pick === null ? 'dator' : 'val') }; }) });
  await page.waitForTimeout(3800);
  await page.click('#rapport-ok').catch(() => {});
  await page.waitForTimeout(500);
}
// 5) inställningen i Meny (av → ingen panel)
// stäng det som är öppet (rapporten, frågor, guiden)
for (let i = 0; i < 6; i++) {
  const open = await page.evaluate(() => !!document.querySelector('#ark.oppen, #ruta.oppen'));
  if (!open) break;
  await page.evaluate(() => { (document.querySelector('#ark.oppen [data-act=nej]') || document.querySelector('#ark.oppen [data-act=ok]') || document.querySelector('#ark.oppen [data-act=stang]') || document.querySelector('#ruta.oppen [data-r=stang]'))?.click(); });
  await page.waitForTimeout(450);
}
await page.click('[data-g=hoppa]', { timeout: 1500 }).catch(() => {});
await page.waitForTimeout(300);
await tap('#b-inst');
await page.locator('#ark [data-act=ogon]').scrollIntoViewIfNeeded();
await snap('meny');
await page.click('#ark [data-act=ogon]'); await page.waitForTimeout(200); await snap('meny-av');
if (f0) {
  await starta(f0.seed);
  const av = await page.evaluate(() => { const { G } = window.__pfc, M = G.match.M; const had = !!M.choose; G.match.V.speed = 1; for (let i = 0; i < 400 * 30 && M.moments.length === 0 && !M.done; i++) { if (M.pauseHalf) M.pauseHalf = false; G.match.V.update(1 / 30); } return { choose: had, state: M.state, panel: !!document.querySelector('#ogon'), moments: M.moments.map((m) => m.pick) }; });
  rapport.push({ avstangt: av });
}
console.log(JSON.stringify(rapport, null, 1));
console.log(errors.length ? 'KONSOLFEL:\n' + errors.join('\n') : 'inga konsolfel');
await browser.close(); srv.close();
