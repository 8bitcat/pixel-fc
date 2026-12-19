// Skärmbilder till App Store ur riktigt spel (aldrig startskärmen, APPLE-FEL B 2.3.3), stående, utan rubriker: exakt
// så som spelet ser ut på telefonen. En klubb spelas fram i fyra säsonger med spelets egen simulering (bygger,
// tränar, värvar som en vanlig spelare) tills den nått Regionen och laddas in i spelet som sparfil.
//   node tools/storebilder.mjs [en|sv|de …] [iphone|ipad]
//   → store/skarmbilder/<locale>/iphone-N.png (1320×2868) och ipad-N.png (2064×2752)
// Laddas upp med: node tools/asc-app.mjs bilder [--om]
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startServer } from './serve.mjs';
import * as G from '../js/game/sim.js';
import { MY_KITS } from '../js/game/data.js';

const require = createRequire(import.meta.url);
let pw; try { pw = require('playwright'); } catch { pw = require('C:/GamesProjects/toy-tycoon/node_modules/playwright'); }
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const LOCALE = { en: 'en-US', sv: 'sv', da: 'da', de: 'de-DE', es: 'es-ES', fr: 'fr-FR', id: 'id', it: 'it', nb: 'no', nl: 'nl-NL', pl: 'pl', pt: 'pt-BR', tr: 'tr', vi: 'vi', ar: 'ar-SA' };
const argv = process.argv.slice(2);
const SPRAK = argv.filter((a) => LOCALE[a]);
const ENHET = { iphone: { vp: [440, 956], dpr: 3 }, ipad: { vp: [1032, 1376], dpr: 2 } };
const ENHETER = argv.filter((a) => ENHET[a]);

// ---------- en klubb som kommit en bit: fyra säsonger som en flitig spelare ----------
function klubb(seed) {
  const S = G.newGame({ seed, name: 'Pixel FC', kit: MY_KITS[0] });
  let now = Date.now();
  const spela = () => {
    G.startTraining(S, ['avslut', 'forsvar', 'teknik', 'kondition', 'malvakt'][S.stats.trained % 5], false, now);
    now += 35 * 60000; G.tick(S, now); G.finishTraining(S, false, now); G.collectPending(S);
    G.autoLineup(S);
    const M = G.prepareMatch(S); G.playAll(M); G.applyMatch(S, M);
    const opts = G.BUILD_ORDER.map((k) => ({ k, ...G.buildInfo(S, k) })).filter((x) => !x.max && !x.locked && x.canAfford).sort((a, b) => a.cost - b.cost);
    if (opts[0] && S.cash > opts[0].cost * 1.2) G.build(S, opts[0].k);
    const xi = G.lineupPlayers(S), worst = Math.min(...xi.map(G.ovr));
    const cand = S.transfers.list.filter((p) => G.ovr(p) > worst + 3 && G.value(p) < S.cash * 0.6).sort((a, b) => G.ovr(b) - G.ovr(a))[0];
    if (cand && S.squad.length < G.SQUAD_MAX) G.sign(S, cand.id);
    if (S.squad.length >= G.SQUAD_MAX - 1) { const bad = S.squad.filter((p) => !S.lineup.includes(p.id)).sort((a, b) => G.ovr(a) - G.ovr(b))[0]; if (bad) G.sell(S, bad.id); }
    now += 24 * 3600e3 / 14; G.tick(S, now);
  };
  for (let s = 0; s < 8 && S.div > 2; s++) { while (G.nextMatch(S).type !== 'seasonEnd') spela(); G.endSeason(S); }
  if (S.div > 2) return null;
  for (let i = 0; i < 6; i++) spela();   // en bit in i säsong 5, så tabellen har poäng
  // laget är utvilat och ingen träning pågår när bilderna tas
  for (const p of S.squad) p.fit = 1;
  S.cash = 18750; S.training = null; S.pending = 0; S.lastTick = S.fitTick = S.now = Date.now();
  G.refreshDaily(S, Date.now(), true);
  return S;
}

// första fröet vars klubb når Regionen inom åtta säsonger
let S = null; for (let seed = 4242; !S; seed++) S = klubb(seed);
console.log(`klubben: ${G.DIVS[S.div].name}, styrka ${G.squadStr(S)}, byggnader ${Object.entries(S.buildings).map(([k, v]) => k + v).join(' ')}, kassa ${S.cash}`);
const SAVEJSON = G.serialize(S);

const PORT = +(process.env.PP_PORT || 8984);
const srv = await startServer(PORT);
const br = await pw.chromium.launch({ channel: 'msedge', args: ['--use-angle=d3d11'] }).catch(() => pw.chromium.launch());
const vila = (ms) => new Promise((r) => setTimeout(r, ms));
try {
  for (const lang of SPRAK.length ? SPRAK : ['en', 'sv']) {
    for (const enhet of ENHETER.length ? ENHETER : Object.keys(ENHET)) {
      const e = ENHET[enhet];
      const ut = path.join(ROOT, 'store', 'skarmbilder', LOCALE[lang]);
      fs.mkdirSync(ut, { recursive: true });
      for (const f of fs.readdirSync(ut)) if (f.startsWith(enhet + '-')) fs.rmSync(path.join(ut, f));
      const ctx = await br.newContext({ viewport: { width: e.vp[0], height: e.vp[1] }, deviceScaleFactor: e.dpr, isMobile: true, hasTouch: true });
      const page = await ctx.newPage();
      const fel = [];
      page.on('pageerror', (x) => fel.push(x.message));
      await page.route('https://stats.8bitcat.io/**', (r) => r.fulfill({ status: 204, body: '' }));
      await page.addInitScript(([save]) => {
        if (sessionStorage.getItem('sb')) return;
        sessionStorage.setItem('sb', '1');
        localStorage.clear();
        localStorage.setItem('pixelfc.save', save);
        localStorage.setItem('pixelfc.guide', JSON.stringify({ step: 99, done: true }));
        localStorage.setItem('pixelfc.offer', JSON.stringify({ n: 0, at: 1 }));
      }, [SAVEJSON]);
      await page.goto(`http://127.0.0.1:${PORT}/index.html?sprak=${lang}`);
      await page.waitForFunction(() => window.__pfc?.ready);
      await vila(800);
      const stang = async () => { for (let i = 0; i < 3; i++) { if (!(await page.$('#ark.oppen'))) return; await page.click('#ark.oppen .stang', { force: true }).catch(() => {}); await vila(400); } };
      await stang();
      let n = 0;
      const bild = async () => { await vila(450); await page.screenshot({ path: path.join(ut, `${enhet}-${++n}.png`) }); };
      // 1. matchen: vänta på ett läge där bollen är nära ett mål och spelarna är samlade
      await page.screenshot({ path: path.join(ROOT, 'shots', 'sb-start.png') });
      await page.click('#spela', { force: true }); await page.waitForFunction(() => window.__pfc.G.scene === 'match');
      await page.waitForFunction(() => { const M = window.__pfc.G.match?.M; if (!M || M.state !== 'play') return false; const y = M.ball.y; return M.t > 25 && (y < 22 || y > 83); }, null, { timeout: 120000, polling: 100 });
      await page.evaluate(() => { window.__pfc.G.match.V.speed = 0; });
      await bild();
      // 2. ett mål: spola fram till nästa mål och ta bilden mitt i jublet
      await page.evaluate(() => { window.__pfc.G.match.V.speed = 4; });
      const mal = await page.waitForFunction(() => window.__pfc.G.match?.M?.state === 'goal', null, { timeout: 90000, polling: 50 }).then(() => true, () => false);
      if (mal) { await vila(700); await page.evaluate(() => { window.__pfc.G.match.V.speed = 0; }); await bild(); }
      await page.evaluate(() => { window.__pfc.G.match.V.speed = 1; });
      // till slut: stäng halvtidsrutan om den kommer, tills rapporten syns
      for (let i = 0; i < 40 && !(await page.$('#rapport-ok')); i++) {
        if (await page.$('#ark.oppen .stang')) await page.click('#ark.oppen .stang', { force: true }).catch(() => {});
        else if (await page.$('#m-slut')) await page.click('#m-slut', { force: true }).catch(() => {});
        await vila(1000);
      }
      await page.waitForSelector('#rapport-ok', { timeout: 5000 });
      await bild();                                                  // 3. matchrapporten
      await page.click('#rapport-ok', { force: true }); await vila(600); await stang();
      await bild();                                                  // 4. klubben och arenan
      await page.click('#f-laget', { force: true }); await page.click('#lt-elva', { force: true }); await bild();   // 5. uppställningen
      await stang();
      await page.click('#f-bygg', { force: true }); await bild(); await stang();       // 6. bygg
      await page.click('#f-varva', { force: true }); await bild(); await stang();      // 7. värva
      await page.click('#f-tabell', { force: true }); await bild(); await stang();     // 8. tabellen
      console.log(`${lang} ${enhet}: ${n} bilder${fel.length ? ` · FEL: ${fel.join(' | ')}` : ''}`);
      await ctx.close();
    }
  }
} catch (e) { console.log('FEL:', e.message.split('\n')[0]); } finally {
  await br.close().catch(() => {});
  srv.close?.();
  process.exit(0);
}
