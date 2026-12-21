// Skärmbilder till App Store ur riktigt spel (aldrig startskärmen, APPLE-FEL B 2.3.3), stående, utan rubriker: exakt
// så som spelet ser ut på telefonen. En klubb spelas fram med spelets egen simulering som en flitig spelare (tränar,
// bygger, anställer, värvar, budar, lånar) tills den gått vidare i Världscupen och har en arena på nivå 8+, och laddas in i
// spelet som sparfil. Klubben startas i landet för varje språk, så att lagnamn, serier och spelarnamn stämmer.
// Bilderna (p3 i apprapporten, det bästa i 0.3.0):
//   1. matchen live hemma: full arena, målfirandet efter vårt mål
//   2. klubbskärmen: arenan på nivå 8–10 (säsong 9–10), VIP-loge, storbildsskärm, museum, pokalskåpet
//   3. avgörande ögonblick: vår straff/frispark, siktet i målets hörn
//   4. kompisligan: tabellen och omgångarna (serversvaren låtsas lokalt, inget anrop når pixelfc.8bitcat.io)
//   5. transfermarknaden: en toppklubb lägger bud på vår bästa spelare
//   6. Världscupen: lottningen efter vunnen kvartsfinal
//   node tools/storebilder.mjs [en|sv|de …] [iphone|ipad] [--bara=1,3] [--cache]
//   → store/skarmbilder/<locale>/iphone-N.png (1320×2868) och ipad-N.png (2064×2752)
//   --cache sparar/läser klubbarna i shots/storebilder-cache/ (snabbare när bara bilderna ändras)
// Laddas upp med: node tools/asc-app.mjs bilder [--om]
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startServer } from './serve.mjs';
import * as G from '../js/game/sim.js';
import * as TR from '../js/game/transfer.js';
import { MY_KITS, rng } from '../js/game/data.js';
import { nationForLang } from '../js/game/nationer.js';
import { lagNamn } from '../js/game/lagnamn.js';
import { ligaSchema, ligaTabell } from '../js/game/kompis.js';

const require = createRequire(import.meta.url);
let pw; try { pw = require('playwright'); } catch { pw = require('C:/GamesProjects/toy-tycoon/node_modules/playwright'); }
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const LOCALE = { en: 'en-US', sv: 'sv', da: 'da', de: 'de-DE', es: 'es-ES', fr: 'fr-FR', id: 'id', it: 'it', nb: 'no', nl: 'nl-NL', pl: 'pl', pt: 'pt-BR', tr: 'tr', vi: 'vi', ar: 'ar-SA' };
const BROWSER_LOCALE = { en: 'en-US', sv: 'sv-SE', da: 'da-DK', de: 'de-DE', es: 'es-ES', fr: 'fr-FR', id: 'id-ID', it: 'it-IT', nb: 'nb-NO', nl: 'nl-NL', pl: 'pl-PL', pt: 'pt-BR', tr: 'tr-TR', vi: 'vi-VN', ar: 'ar-EG' };
const argv = process.argv.slice(2);
const SPRAK = argv.filter((a) => LOCALE[a]);
const ENHET = { iphone: { vp: [440, 956], dpr: 3 }, ipad: { vp: [1032, 1376], dpr: 2 } };
const ENHETER = argv.filter((a) => ENHET[a]);
const BARA = (argv.find((a) => a.startsWith('--bara=')) || '').slice(7).split(',').filter(Boolean).map(Number);
const CACHE = argv.includes('--cache') ? path.join(ROOT, 'shots', 'storebilder-cache') : null;
const KLUBB = 'Pixel FC', KIT = MY_KITS[0], CREST = [2, 5];

// ---------- en klubb som kommit långt: säsong för säsong som en flitig spelare (samma val som tools/sasong-prov.mjs) ----------
function spelaEn(S, now) {
  G.startTraining(S, ['avslut', 'forsvar', 'teknik', 'kondition', 'malvakt'][S.stats.trained % 5], false, now.t);
  now.t += 35 * 60000; G.tick(S, now.t); G.finishTraining(S, false, now.t); G.collectPending(S);
  G.autoLineup(S);
  const M = G.prepareMatch(S); G.playAll(M); G.applyMatch(S, M);
  const opts = G.BUILD_ORDER.map((k) => ({ k, ...G.buildInfo(S, k) })).filter((x) => !x.max && !x.locked && x.canAfford).sort((a, b) => a.cost - b.cost);
  if (opts[0] && S.cash > opts[0].cost * 1.2) G.build(S, opts[0].k);
  const ps = G.PERSONAL_ORDER.map((k) => ({ k, ...G.personalInfo(S, k) })).filter((x) => !x.max && !x.locked && x.canAfford).sort((a, b) => a.cost - b.cost);
  if (ps[0] && S.cash > ps[0].cost * 1.5) G.anstall(S, ps[0].k);
  const xi = G.lineupPlayers(S), worst = Math.min(...xi.map(G.ovr));
  const cand = S.transfers.list.filter((p) => G.ovr(p) > worst + 3 && G.value(p) < S.cash * 0.6).sort((a, b) => G.ovr(b) - G.ovr(a))[0];
  if (cand && S.squad.length < G.SQUAD_MAX) {
    const v = G.value(cand), mal = { kalla: 'lista', p: cand, pris: v };
    const r = TR.bud(S, mal, Math.round(v * 0.85));
    if (r.svar === 'ja' || r.svar === 'mot') TR.kop(S, mal, r.pris); else G.sign(S, cand.id);
  }
  const T = TR.sakerstall(S);
  if (T.erbj) {
    const topp = S.squad.slice().sort((a, b) => G.ovr(b) - G.ovr(a)).slice(0, 3).map((p) => p.id);
    if (!topp.includes(T.erbj.pid)) TR.svara(S, 'ja'); else { if (!T.erbj.fragat) TR.svara(S, 'mer'); if (T.erbj) TR.svara(S, 'nej'); }
  }
  if (S.round >= TR.PAM_OMG) {
    const basta = S.squad.slice().sort((a, b) => G.ovr(b) - G.ovr(a)).slice(0, 16).map((p) => p.id);
    for (const p of TR.garUt(S)) if (S.lineup.includes(p.id) || basta.includes(p.id)) TR.forlang(S, p.id);
  }
  const x = !TR.kanLanaIn(S) && TR.lanLista(S).find((y) => G.ovr(y.p) > worst + 2 && y.avg * 3 < S.cash);
  if (x && TR.lanaIn(S, x.lag, x.p.id)) G.autoLineup(S);
  if (S.squad.length > 17) { const u = S.squad.find((p) => !TR.kanLanaUt(S, p)); if (u) TR.lanaUt(S, u.id); }
  if (S.squad.length >= G.SQUAD_MAX - 1) { const bad = S.squad.filter((p) => !S.lineup.includes(p.id)).sort((a, b) => G.ovr(a) - G.ovr(b))[0]; if (bad) G.sell(S, bad.id); }
  if (S.youth.list[0] && S.squad.length < G.SQUAD_MAX) G.sign(S, S.youth.list[0].id, 'youth');
  now.t += 24 * 3600e3 / 14; G.tick(S, now.t);
}
// sparfilen som den ser ut när spelaren öppnar appen: utvilat lag, ingen träning, inga rutor som väntar
function sparfil(S) {
  const J = JSON.parse(G.serialize(S));
  for (const p of J.squad) p.fit = 1;
  J.training = null; J.pending = 0; J.lastTick = J.fitTick = J.now = Date.now();
  J.guide = { step: 99, done: true };
  if (J.mal) { J.mal.fira = []; J.mal.sett = J.season; }
  if (J.tr) { J.tr.erbj = null; J.tr.visaPam = false; }
  if (J.akademi) J.akademi.visaKull = 0;
  if (J.vc && J.vc.s === J.season) J.vc.sett = 1;
  const S2 = G.deserialize(JSON.stringify(J));
  G.refreshDaily(S2, Date.now(), true);
  return S2;
}
function klubb(seed, lang) {
  globalThis.sprak = () => lang;
  const nat = nationForLang(lang, lang === 'en' ? 'en-US' : '');
  const S = G.newGame({ seed, name: KLUBB, kit: KIT, crest: CREST, nat, lang });
  const now = { t: Date.now() };
  let vc = null;
  for (let s = 0; s < 16; s++) {
    for (;;) {
      const nm = G.nextMatch(S);
      if (nm.type === 'seasonEnd') break;
      // Världscupen efter vunnen kvartsfinal: semifinalen väntar (bild 6)
      if (nm.type === 'vc' && nm.vcRound === 1 && !vc) vc = G.serialize(sparfil(S));
      spelaEn(S, now);
    }
    G.endSeason(S);
    if (S.div === 0 && S.buildings.lang >= 8 && vc) break;
  }
  if (S.div !== 0 || !vc) return null;
  // en bit in i nästa säsong, och nästa match är en seriematch hemma
  while (S.round < 6 || !(G.nextMatch(S).type === 'league' && G.nextMatch(S).home)) spelaEn(S, now);
  const H = sparfil(S);
  return { save: G.serialize(H), vc, info: `${G.DIVS[H.div].name} plats ${G.myPos(H)}, säsong ${H.season}, styrka ${G.squadStr(H)}, arena ${H.buildings.lang}/${H.buildings.kort}, nya ${H.buildings.vip}${H.buildings.skarm}${H.buildings.museum}${H.buildings.hotell}, kassa ${H.cash}, fans ${H.fans}` };
}
function hamtaKlubb(lang) {
  const fil = CACHE && path.join(CACHE, `${lang}.json`);
  if (fil && fs.existsSync(fil)) return JSON.parse(fs.readFileSync(fil, 'utf8'));
  let K = null;
  for (let seed = 1; !K && seed < 40; seed++) K = klubb(seed, lang);
  if (!K) throw new Error('ingen klubb nådde målet för ' + lang);
  if (fil) { fs.mkdirSync(CACHE, { recursive: true }); fs.writeFileSync(fil, JSON.stringify(K)); }
  return K;
}

// ---------- kompisligan: vad servern skulle svara (låtsas lokalt) ----------
const LIGANAMN = { sv: 'Fredagsligan', en: 'Friday League', da: 'Fredagsligaen', nb: 'Fredagsligaen', de: 'Freitagsliga', nl: 'Vrijdagliga', fr: 'Ligue du vendredi', es: 'Liga del viernes', it: 'Lega del venerdì', pl: 'Liga piątkowa', pt: 'Liga de sexta', tr: 'Cuma Ligi', id: 'Liga Jumat', vi: 'Pixel Cup', ar: 'دوري الجمعة' };
const MIN_KOD = 'PXF4CM', LIGA_KOD = 'FR7DAY';
function kompisLiga(lang, S) {
  globalThis.sprak = () => lang;
  const r = rng(777);
  const namn = lagNamn(r, S.club.nat, 40, 5, lang, [KLUBB]).slice(20).filter((n) => n.length <= 18).slice(0, 5);   // Byseriens: bara hemlandet
  const koder = ['K3MTQA', 'RW9CEH', 'D6NUYX', 'GH4PVT', 'AQ7KRM'];
  const kits = [MY_KITS[3], MY_KITS[5], MY_KITS[1], MY_KITS[7] || MY_KITS[2], MY_KITS[4]];
  const klubbar = [{ kod: MIN_KOD, namn: KLUBB, kit: S.club.kit, crest: S.club.crest, jag: true, agare: true },
    ...namn.slice(0, 5).map((n, i) => ({ kod: koder[i], namn: n, kit: kits[i], crest: [(i * 3 + 1) % 6, (i * 7 + 2) % 24], jag: false, agare: false }))];
  const alla = klubbar.map((k) => k.kod), schema = ligaSchema(alla, 4711), OMG = 4;
  const styrka = { [MIN_KOD]: 1.5, K3MTQA: 1.35, RW9CEH: 1.1, D6NUYX: 1.0, GH4PVT: 0.9, AQ7KRM: 0.8 };
  const mal = (k) => { let n = 0; for (let i = 0; i < 5; i++) if (r() < styrka[k] * 0.28) n++; return n; };
  const omgangar = [], matcher = [];
  schema.forEach((rd, o) => {
    omgangar[o] = rd.map(([hem, bort], i) => {
      const m = { i, hem, bort, mal: o < OMG ? [mal(hem), mal(bort)] : null };
      if (m.mal) matcher.push({ hem, bort, mh: m.mal[0], mb: m.mal[1] });
      return m;
    });
  });
  const nasta = new Date(); nasta.setHours(18, 0, 0, 0); if (nasta < new Date()) nasta.setDate(nasta.getDate() + 1);
  return {
    mina: { ok: true, ligor: [{ kod: LIGA_KOD, namn: LIGANAMN[lang], status: 'pagar', omg: OMG, antal: schema.length, klubbar: klubbar.length, sasong: 1 }] },
    visa: { ok: true, liga: { kod: LIGA_KOD, namn: LIGANAMN[lang], status: 'pagar', sasong: 1, omg: OMG, antal: schema.length, nasta: nasta.getTime(), agare: true }, klubbar, tabell: ligaTabell(alla, matcher), omgangar, vinnare: [] },
  };
}

// ---------- webbläsaren ----------
const PORT = +(process.env.PP_PORT || 8984);
const vila = (ms) => new Promise((r) => setTimeout(r, ms));
// stega matchen (1/30 s per steg) tills villkoret är sant; halvtidsrutan stängs. Körs i sidan, så att inget ritas emellan.
const steg = (page, pred, maxSek = 200) => page.evaluate(([pred, max]) => {
  const { V, M } = window.__pfc.G.match, f = new Function('M', 'V', 'return (' + pred + ')');
  V.speed = 1;
  let ok = false;
  for (let i = 0; i < max * 30; i++) {
    if (M.pauseHalf) { document.querySelector('#ark [data-act=vidare]')?.click(); M.pauseHalf = false; V.speed = 1; }
    V.update(1 / 30);
    if (f(M, V)) { ok = true; break; }
    if (M.done) break;
  }
  V.speed = 0;
  return ok;
}, [pred, maxSek]);
// nästa match spelas i matchvyn med ett frö i taget (S.seed) tills det vi letar efter händer: pred är läget som söks,
// godta avgör om just det läget duger (annars nästa frö). Matchvyn räknas exakt som i spelet, så läget är äkta.
// Söks i vyn och inte med playAll, eftersom vyn och playAll inte alltid ger samma match.
const hittaLage = (page, pred, godta, ogon) => page.evaluate(async ([pred, godta, ogon]) => {
  localStorage.setItem('pixelfc.ogonblick', ogon ? 'pa' : 'av');
  const { G } = window.__pfc, S = G.S, base = S.seed, Og = await import('/js/ui/ogonblick.js');
  const f = new Function('M', 'V', 'return (' + pred + ')'), ok = new Function('M', 'k', 'return (' + godta + ')');
  for (let k = 0; k < 40; k++) {
    Og.stang(G);
    S.seed = (base + k * 7919) >>> 0;
    for (const p of S.squad) p.fit = 1;
    G.playMatch();
    const { M, V } = G.match;
    V.intro = 0; V.speed = 1;
    for (let i = 0; i < 200 * 30 && !M.done; i++) {
      if (M.pauseHalf) { M.pauseHalf = false; V.speed = 1; }
      V.update(1 / 30);
      if (f(M, V)) break;
    }
    V.speed = 0;
    if (!M.done && f(M, V) && ok(M, k)) return k;
  }
  return -1;
}, [pred, godta, ogon]);

async function bilder(br, lang, enhet, K, liga) {
  const e = ENHET[enhet];
  const ut = path.join(ROOT, 'store', 'skarmbilder', LOCALE[lang]);
  fs.mkdirSync(ut, { recursive: true });
  if (!BARA.length) for (const f of fs.readdirSync(ut)) if (f.startsWith(enhet + '-')) fs.rmSync(path.join(ut, f));
  const fel = [];
  // en ny sida per bild: sparfilen laddas, inget annat ligger kvar från förra bilden
  const sida = async (save, extra = {}) => {
    const ctx = await br.newContext({ viewport: { width: e.vp[0], height: e.vp[1] }, deviceScaleFactor: e.dpr, isMobile: true, hasTouch: true, locale: BROWSER_LOCALE[lang], bypassCSP: true });   // bypassCSP: provets villkor skickas som text (new Function)
    const page = await ctx.newPage();
    page.on('pageerror', (x) => fel.push(x.message));
    page.on('console', (m) => { if (m.type() === 'error') fel.push(m.text()); });
    // ingenting lämnar datorn: statistiken svarar 204, kompisservern svarar med låtsade svar, allt annat externt stoppas
    await page.route((u) => !/^http:\/\/127\.0\.0\.1:\d+\//.test(u.href), (r) => {
      const u = new URL(r.request().url());
      if (u.hostname === 'pixelfc.8bitcat.io') {
        const svar = { '/klubb': { ok: true }, '/van/lista': { ok: true, matcher: [] }, '/liga/mina': liga.mina, '/liga/visa': liga.visa }[u.pathname] || { ok: false };
        return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(svar) });
      }
      if (u.hostname === 'stats.8bitcat.io') return r.fulfill({ status: 204, body: '' });
      return r.abort();
    });
    await page.addInitScript(([save, extra]) => {
      if (sessionStorage.getItem('sb')) return;
      sessionStorage.setItem('sb', '1');
      localStorage.clear();
      // sparfilen öppnas «nu»: kassaskåpet tomt och klockorna på sidans tid (klubben kan vara sparad i cachen sedan länge)
      const S = JSON.parse(save); S.pending = 0; S.lastTick = S.fitTick = S.now = Date.now();
      for (const p of S.squad) { p.inj = 0; p.ban = 0; }   // hela truppen spelbar: ingen lapp om skadade före avsparken
      localStorage.setItem('pixelfc.save', JSON.stringify(S));
      localStorage.setItem('pixelfc.guide', JSON.stringify({ step: 99, done: true }));
      localStorage.setItem('pixelfc.offer', JSON.stringify({ n: 0, at: 1 }));
      localStorage.setItem('pixelfc.tips', JSON.stringify({ n: 9, tryckt: true }));
      localStorage.setItem('pixelfc.ogonblick.hjalp', JSON.stringify({ skott: 9, keeper: 9 }));
      for (const [k, v] of Object.entries(extra)) localStorage.setItem(k, v);
    }, [save, extra]);
    await page.goto(`http://127.0.0.1:${PORT}/index.html?sprak=${lang}`);
    await page.waitForFunction(() => window.__pfc?.ready);
    await vila(900);
    for (let i = 0; i < 3 && (await page.$('#ark.oppen, #ruta.oppen')); i++) {
      await page.evaluate(() => (document.querySelector('#ark.oppen .stang') || document.querySelector('#ruta.oppen [data-r=stang]'))?.click());
      await vila(400);
    }
    return { ctx, page };
  };
  const bild = async (page, n) => { await vila(350); await page.screenshot({ path: path.join(ut, `${enhet}-${n}.png`) }); };
  const med = (n) => !BARA.length || BARA.includes(n);
  const logg = [];

  // 1. matchen live: vårt mål, firandet framför full arena
  if (med(1)) {
    const { ctx, page } = await sida(K.save);
    // vårt mål (lag 0 är alltid vårt), inget självmål, och vi leder efter målet
    const ok = (await hittaLage(page, 'M.state === "goal"', 'M.celebrate === 0 && M.score[0] > M.score[1] && !M.events.filter((e) => e.type === "goal").at(-1)?.own', false)) >= 0;
    await vila(200);
    await steg(page, `(V.__n = (V.__n || 0) + 1) >= ${+(process.env.SB_FIRA || 45)}`, 4);       // 1,5 s in i firandet: konfettin över läktaren, laget jublar
    await bild(page, 1); logg.push(`1 mål ${ok ? 'ja' : 'NEJ'}`);
    await ctx.close();
  }
  // 2. klubbskärmen med den utbyggda arenan
  if (med(2)) {
    const { ctx, page } = await sida(K.save);
    await vila(1200);
    await bild(page, 2); await ctx.close();
  }
  // 3. avgörande ögonblick: vår straff (eller frispark), skottet siktas i det övre högra hörnet
  if (med(3)) {
    const { ctx, page } = await sida(K.save);
    // första ögonblicket i matchen ska vara vårt: helst en straff, efter 20 frön duger en frispark
    const ok = (await hittaLage(page, 'M.state === "moment"', 'M.moment.mo.team === 0 && (M.moment.kind === "pen" || (k >= 20 && M.moment.kind === "fk"))', true)) >= 0;
    await page.waitForSelector('#ogon canvas', { timeout: 3000 });
    await vila(500);
    const b = await page.locator('#ogon canvas').boundingBox();
    await page.touchscreen.tap(b.x + b.width * 0.83, b.y + b.height * 0.3);
    await vila(80);
    await page.screenshot({ path: path.join(ut, `${enhet}-3.png`) }); logg.push(`3 ögonblick ${ok ? 'ja' : 'NEJ'}`);
    await ctx.close();
  }
  // 4. kompisligan
  if (med(4)) {
    const { ctx, page } = await sida(K.save, { 'pixelfc.kompis': JSON.stringify({ kod: MIN_KOD, nyckel: 'lokal', vanner: [], ligor: [LIGA_KOD], hash: 0, t: 0 }) });
    await page.evaluate(async (kod) => { const m = await import('/js/ui/kompisar.js'); await m.openLiga(window.__pfc.G, kod); }, LIGA_KOD);
    await page.waitForSelector('#l-kod', { timeout: 5000 });
    await bild(page, 4); await ctx.close();
  }
  // 5. transfermarknaden: en toppklubb vill köpa vår bästa spelare (budet kommer som efter en vinst)
  if (med(5)) {
    const S = JSON.parse(K.save);
    const topp = S.squad.filter((p) => !p.lan && !p.star && p.pos !== 'GK').sort((a, b) => G.ovr(b) - G.ovr(a));
    const p = topp[0];   // bästa utespelaren
    const lag = S.teams.filter((t) => t.id !== 'me' && t.div === S.div).sort((a, b) => b.str - a.str)[0];
    const pris = Math.round(G.value(p) * 1.18 / 50) * 50;
    S.tr.erbj = { lag: lag.id, pid: p.id, pris, max: Math.round(pris * 1.25 / 50) * 50, fragat: 0, utgar: S.stats.matches + 3, ny: true };
    const { ctx, page } = await sida(JSON.stringify(S));
    await page.waitForSelector('#erbj-ja', { timeout: 6000 });
    await bild(page, 5); await ctx.close();
  }
  // 6. Världscupen: lottningen, semifinalen väntar
  if (med(6)) {
    const { ctx, page } = await sida(K.vc);
    await page.evaluate(async () => { const m = await import('/js/ui/varldscup.js'); m.openVarldscup(window.__pfc.G); });
    await page.waitForSelector('#ark.oppen .vcgrid', { timeout: 5000 });
    await bild(page, 6); await ctx.close();
  }
  console.log(`${lang} ${enhet}: ${logg.join(' · ')}${fel.length ? ` · FEL: ${[...new Set(fel)].join(' | ')}` : ' · inga konsolfel'}`);
}

const srv = await startServer(PORT);
const br = await pw.chromium.launch({ channel: 'msedge', args: ['--use-angle=d3d11'] }).catch(() => pw.chromium.launch());
try {
  for (const lang of SPRAK.length ? SPRAK : Object.keys(LOCALE)) {
    const t0 = Date.now();
    const K = hamtaKlubb(lang);
    const liga = kompisLiga(lang, G.deserialize(K.save));
    console.log(`${lang}: ${K.info} (${Math.round((Date.now() - t0) / 1000)} s)`);
    for (const enhet of ENHETER.length ? ENHETER : Object.keys(ENHET)) await bilder(br, lang, enhet, K, liga);
  }
} catch (e) { console.log('FEL:', e.stack); } finally {
  await br.close().catch(() => {});
  srv.close?.();
  process.exit(0);
}
