// Samma match i olika JavaScript-motorer: Node (V8) mot WebKit (JavaScriptCore, som iPhone) och Edge (V8).
// Kompisligan spelas på servern (V8 i Cloudflare) och spelas upp på telefonen (JavaScriptCore), så resultatet
// måste bli bit för bit detsamma. Skriver ut en kontrollsumma per match och jämför.
//   node tools/motor-motorer.mjs [antal]
import { createRequire } from 'node:module';
import { startServer } from './serve.mjs';
const require = createRequire(import.meta.url);
let pw; try { pw = require('playwright'); } catch { pw = require('C:/GamesProjects/toy-tycoon/node_modules/playwright'); }
const N = +process.argv[2] || 30;
const PORT = +(process.env.PP_PORT || 8986);
// körs både i Node och i webbläsaren (samma kod, ingen DOM)
async function kor(n, bas) {
  const { createMatch, playAll } = await import(bas + 'js/game/match.js');
  const { makeSquad, rng } = await import(bas + 'js/game/data.js');
  const lag = (lvl, seed) => { const sq = makeSquad(rng(seed), lvl); const by = (p) => sq.filter((q) => q.pos === p);
    const xi = [by('GK')[0], ...by('DF').slice(0, 4), ...by('MF').slice(0, 4), ...by('FW').slice(0, 2)];
    return { name: 'L', formation: '4-4-2', tactic: 'bal', tackling: 'norm', players: xi, bench: sq.filter((p) => !xi.includes(p)) }; };
  const ut = [];
  for (let i = 0; i < n; i++) {
    const M = playAll(createMatch(lag(40 + (i % 20), 100 + i), lag(45, 900 + i), 7000 + i * 13));
    let h = 0; for (const e of M.events) h = (Math.imul(h, 31) + Math.round(e.t * 1000) + e.type.length * 7 + (e.pid || 0)) | 0;
    const p = M.pl.map((s) => s.x.toFixed(9) + s.y.toFixed(9)).join('');
    for (let k = 0; k < p.length; k++) h = (Math.imul(h, 33) + p.charCodeAt(k)) | 0;
    ut.push(`${M.score.join('-')}:${M.events.length}:${h >>> 0}`);
  }
  return ut;
}
const node = await kor(N, new URL('../', import.meta.url).href);
const srv = await startServer(PORT);
const res = { node };
for (const [namn, start] of [['webkit', () => pw.webkit.launch().catch(() => pw.webkit.launch({ executablePath: 'C:/Users/palss/AppData/Local/ms-playwright/webkit-2359/Playwright.exe' }))], ['edge', () => pw.chromium.launch({ channel: 'msedge' })]]) {
  let b; try { b = await start(); } catch (e) { console.log(namn, 'gick inte att starta:', e.message.split('\n')[0]); continue; }
  const p = await b.newPage();
  await p.goto(`http://127.0.0.1:${PORT}/art-prov.html`).catch(() => {});
  res[namn] = await p.evaluate(`(${kor.toString()})(${N}, 'http://127.0.0.1:${PORT}/')`);
  await b.close();
}
srv.close();
let fel = 0;
for (const k of Object.keys(res)) if (k !== 'node') { const olika = res[k].filter((x, i) => x !== node[i]).length; console.log(`${k}: ${N - olika}/${N} matcher bit för bit lika med Node${olika ? ' – OLIKA' : ''}`); fel += olika; }
console.log('exempel', node.slice(0, 3).join('  '));
process.exit(fel ? 1 : 0);
