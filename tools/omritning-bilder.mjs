// Före- och efterbilder till omritningen: varje skärm i 390×844 (×2), samma sparfil och samma frö varje gång.
//   node tools/omritning-bilder.mjs fore|efter [scen …]   → tools/out/omritning/<scen>-<fore|efter>.png
import { createRequire } from 'node:module';
import fs from 'node:fs';
import { startServer } from './serve.mjs';
const require = createRequire(import.meta.url);
let pw; try { pw = require('playwright'); } catch { pw = require('C:/GamesProjects/toy-tycoon/node_modules/playwright'); }
const [LAGE = 'efter', ...VILL] = process.argv.slice(2);
const OUT = 'tools/out/omritning'; fs.mkdirSync(OUT, { recursive: true });
const PORT = +(process.env.PP_PORT || 8971), srv = await startServer(PORT);
const br = await pw.chromium.launch({ channel: 'msedge', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const K = JSON.parse(fs.readFileSync('shots/storebilder-cache/en.json', 'utf8'));
const stor = JSON.parse(K.save);
const niva = (n, div, extra = {}) => { const S = structuredClone(stor); for (const k of Object.keys(S.buildings)) S.buildings[k] = Math.min(n, 5); for (const k of ['vip', 'skarm', 'museum', 'hotell']) S.buildings[k] = 0; S.div = stor.div; Object.assign(S, extra); return S; };
const fel = [];
const vila = (p, ms) => p.waitForTimeout(ms);
async function sida(S, extra = {}) {
  const ctx = await br.newContext({ viewport: { width: +(process.env.VW || 390), height: +(process.env.VH || 844) }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'en-US', bypassCSP: true });
  const page = await ctx.newPage(); page.setDefaultTimeout(9000);
  page.on('requestfailed', (r) => process.env.DBG && console.log('RF', r.url(), r.failure()?.errorText)); page.on('pageerror', (e) => fel.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/ERR_FAILED|Failed to load/.test(m.text())) fel.push(m.text()); });
  await page.route((u) => /^http/.test(u.protocol) && u.port !== String(PORT), (r) => r.abort());
  await page.addInitScript(([S, extra]) => {
    // samma slump varje gång, så att före och efter går att jämföra
    let s = 12345; Math.random = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    localStorage.clear();
    if (S) { S.pending = 0; S.lastTick = S.fitTick = S.now = Date.now(); for (const p of S.squad) { p.inj = 0; p.ban = 0; p.fit = 1; }
      localStorage.setItem('pixelfc.save', JSON.stringify(S)); localStorage.setItem('pixelfc.guide', JSON.stringify({ step: 99, done: true })); }
    localStorage.setItem('pixelfc.offer', JSON.stringify({ n: 0, at: 1 })); localStorage.setItem('pixelfc.tips', JSON.stringify({ n: 9, tryckt: true }));
    localStorage.setItem('pixelfc.ogonblick.hjalp', JSON.stringify({ skott: 9, keeper: 9 }));
    for (const [k, v] of Object.entries(extra)) localStorage.setItem(k, v);
  }, [S, extra]);
  await page.goto(`http://127.0.0.1:${PORT}/index.html?sprak=${process.env.SPRAK || 'en'}&testkop=1`);
  if (S) { await page.waitForFunction(() => window.__pfc?.ready); await vila(page, 700);
    for (let i = 0; i < 3 && (await page.$('#ark.oppen, #ruta.oppen')); i++) { await page.evaluate(() => (document.querySelector('#ark.oppen .stang') || document.querySelector('#ruta.oppen [data-r=stang]'))?.click()); await vila(page, 350); } }
  else await page.waitForSelector('#klubbnamn');
  await page.evaluate(() => document.fonts.ready);
  return page;
}
const vill = (n) => !VILL.length || VILL.some((v) => n.startsWith(v));
const snap = async (p, n) => { if (!vill(n)) return; await vila(p, 300); await p.screenshot({ path: `${OUT}/${n}-${LAGE}.png` }); };
const ny = structuredClone(stor); // liten klubb i början: alla byggnader på 0
for (const k of Object.keys(ny.buildings)) ny.buildings[k] = 0; ny.div = 4; ny.cash = 2000; ny.fans = 150;
const LAGE_MATCH = async (p, pred, fro = 40) => p.evaluate(async ([pred, fro]) => {
  localStorage.setItem('pixelfc.ogonblick', /moment/.test(pred) ? 'pa' : 'av');
  const { G } = window.__pfc, S = G.S, base = S.seed, Og = await import('/js/ui/ogonblick.js'), f = new Function('M', 'V', 'return (' + pred + ')');
  for (let k = 0; k < fro; k++) { Og.stang(G); S.seed = (base + k * 7919) >>> 0; for (const q of S.squad) q.fit = 1; G.playMatch(); const { M, V } = G.match; V.intro = 0; V.speed = 1;
    for (let i = 0; i < 6000 && !M.done; i++) { if (M.pauseHalf) { M.pauseHalf = false; V.speed = 1; } V.update(1 / 30); if (f(M, V)) break; } V.speed = 0; if (f(M, V)) return k; } return -1; }, [pred, fro]);
const kam = (p, y) => p.evaluate((y) => { window.__pfc.G.view.cam.y = y; }, y).catch(() => {});
const SCENER = {
  async nyklubb() { const p = await sida(null); await snap(p, 'ny-klubb-land'); await p.click('#ny-nasta'); await snap(p, 'ny-klubb-troja'); await p.click('#ny-nasta'); await snap(p, 'ny-klubb-marke'); await p.click('[data-act=start]'); await vila(p, 700); await snap(p, 'guide'); },
  async liten() { const p = await sida(ny); await snap(p, 'klubb-0'); },
  async niva() { for (const n of [2, 4]) { const p = await sida(niva(n)); await snap(p, 'klubb-' + n); await p.context().close(); } },
  async topp() { const p = await sida(stor); await snap(p, 'klubb-topp'); await p.touchscreen.tap(195, 420).catch(() => {}); },
  async tema() { for (const t of ['vinter', 'host', 'kvall']) { const p = await sida(stor); await p.evaluate(async (t) => { const k = await import('/js/kop.js'), m = await import('/js/utseende.js'); k.kop.own.arenor = 1; m.valj('tema', t); }, t); await vila(p, 900); await snap(p, 'tema-' + t); await p.context().close(); } },
  async ark1() { const p = await sida(stor);
    for (const [sel, n] of [['#f-laget', 'laget'], ['#f-traning', 'traning'], ['#f-varva', 'varva'], ['#f-bygg', 'bygg'], ['#f-tabell', 'tabell']]) { await p.click(sel); await vila(p, 300); await snap(p, n); if (n === 'laget') { await p.click('#lt-elva'); await snap(p, 'uppstallning'); } await p.click('#ark .stang'); await vila(p, 300); } },
  async ark2() { const p = await sida(stor);
    for (const [sel, n] of [['#b-gava', 'gava'], ['#b-butik', 'butik'], ['#b-inst', 'meny'], ['#b-kompis', 'kompisar'], ['#b-mal', 'mal']]) { const e = await p.$(sel); if (!e) { console.log('saknas', sel); continue; } await p.click(sel); await vila(p, 300); await snap(p, n); await p.click('#ark .stang'); await vila(p, 300); }
    await p.click('#f-laget'); await vila(p, 300); await p.click('#ark [data-act=spelare]'); await vila(p, 300); await snap(p, 'spelarkort'); },
  async match0() { const p = await sida(ny); await LAGE_MATCH(p, 'M.state==="play" && M.t > 8 && Math.abs(M.ball.y-52) < 12', 3); await snap(p, 'match-angen'); },
  async match1() { const p = await sida(stor); await LAGE_MATCH(p, 'M.state==="play" && M.t > 8 && M.ball.y < 20', 3); await snap(p, 'match-anfall'); await LAGE_MATCH(p, 'M.state==="goal" && M.celebrate===0'); await p.evaluate(() => { const V = window.__pfc.G.match.V; V.speed = 1; for (let i = 0; i < 40; i++) V.update(1 / 30); V.speed = 0; }); await snap(p, 'match-mal'); },
  async match2() { const p = await sida(stor); await LAGE_MATCH(p, 'M.state==="moment" && M.moment.kind==="pen"'); await vila(p, 500); await snap(p, 'ogonblick'); },
  async slut() { const p = await sida(stor); await p.click('#spela'); await vila(p, 500); await p.evaluate(() => { window.__pfc.G.match.V.speed = 0; }); await p.click('#m-slut'); await p.waitForSelector('#rapport-ok', { timeout: 15000 }); await snap(p, 'rapport'); },
  async vc() { const p = await sida(JSON.parse(K.vc)); await p.evaluate(async () => { const m = await import('/js/ui/varldscup.js'); m.openVarldscup(window.__pfc.G); }); await snap(p, 'varldscupen'); },
  async pokal() { const p = await sida(stor); await p.evaluate(async () => { const m = await import('/js/ui/pokalskap.js'); const f = Object.values(m).find((x) => typeof x === 'function'); f(window.__pfc.G); }); await snap(p, 'pokalskapet'); },
};
const kor = Object.entries(SCENER).filter(([n]) => (!process.env.KOR || process.env.KOR.split(',').includes(n)));
for (let i = 0; i < kor.length; i += 4) await Promise.all(kor.slice(i, i + 4).map(async ([n, f]) => { try { await f(); } catch (e) { fel.push(n + ': ' + e.message.split('\n')[0]); } }));
console.log(fel.length ? 'FEL:\n' + [...new Set(fel)].join('\n') : 'inga fel'); setTimeout(() => process.exit(0), 3000); await br.close(); process.exit(0);
