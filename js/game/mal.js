// SÄSONGSMÅL OCH DAGENS UPPDRAG (apprapporten s1). Styrelsen sätter tre mål per säsong efter serien och lagets
// styrka (placering plus två av: vinster, mål, cupen, en byggnad, supportrar, publik). Ett klart mål ger pengar och
// supportrar direkt och firas på klubbskärmen (S.mal.fira, js/ui/klubbmal.js). Placeringen avgörs när säsongen är slut.
// Tre små uppdrag om dagen (spela, vinn, träna, hämta kassan, värva …) byts vid midnatt på telefonens klocka och
// ger bollmynt när spelaren hämtar dem. Inget straff om något missas. Inget här ritar något.
// Läget ligger i sparfilen: S.mal = { sasong, lista, fira, publik, sett } och S.uppdrag = { dag, lista }.
import { DIVS, ROUNDS } from './data.js';
import { rng } from './rng.js';
import * as SIM from './sim.js';       // cirkulärt men bara vid körning (sim.js anropar den här modulen)

// belöningen för huvudmålet per serie (Pixelligan … Byserien), ungefär en hemmamatchs intäkt; de andra målen 60 %
export const BELONING = [90000, 40000, 12000, 4000, 1200];
export const FANS = [400, 250, 120, 50, 25];
const b = (S) => BELONING[S.div] ?? 1200;
// klubbpasset (p8, js/pass.js) får passpoäng av det som händer här: match, vinst, hämtat uppdrag och nått säsongsmål.
// Kroken är tom i provskripten i Node, och den ändrar aldrig något i sparfilen.
export const passKrok = { f: null };
const pass = (typ) => { try { passKrok.f?.(typ); } catch { /* passet får aldrig stoppa spelet */ } };
const r10 = (n) => Math.max(10, Math.round(n / 10) * 10);

// ---------- säsongsmålen ----------
// lagets placering i styrka bland seriens lag (1 = starkast)
export function styrkeRang(S) {
  const mig = SIM.squadStr(S);
  return 1 + SIM.divTeams(S).filter((t) => t.id !== 'me' && t.str > mig).length;
}
// tre mål för säsongen: placeringen och två till, valda med säsongens frö (samma klubb och säsong = samma mål)
export function nyaMal(S) {
  const r = rng(((S.seed >>> 0) ^ (S.season * 0x9e3779b1)) >>> 0);
  const rang = styrkeRang(S), div = S.div, pris = b(S);
  const plac = div === 0 && rang === 1 ? 1 : Math.min(7, rang + 1);
  const lista = [{ typ: 'plac', need: plac, belon: pris, fans: FANS[div] }];
  const val = [];
  val.push({ typ: 'vinster', need: Math.max(3, Math.round(ROUNDS * (0.52 - (rang - 1) * 0.06))) });
  val.push({ typ: 'mal', need: Math.max(8, Math.round(ROUNDS * (1.5 - (rang - 1) * 0.1))) });
  if (S.cup?.alive) { const need = rang <= 2 ? 2 : 1; if (S.cup.round < need) val.push({ typ: 'cup', need }); }
  // byggnaden: den billigaste utbyggnaden som serien tillåter
  const bygg = SIM.BUILD_ORDER.map((k) => ({ k, ...SIM.buildInfo(S, k) })).filter((x) => !x.max && !x.locked).sort((a, c) => a.cost - c.cost)[0];
  if (bygg) val.push({ typ: 'bygg', b: bygg.k, need: bygg.lvl + 1 });
  val.push({ typ: 'fans', need: r10(S.fans * 1.3 + 30) });
  if (ROUNDS - S.round >= 4) val.push({ typ: 'publik', need: r10(Math.max(60, Math.min(S.fans, SIM.capacity(S)) * 1.2)) });
  for (let i = 0; i < 2 && val.length; i++) {
    const g = val.splice(Math.floor(r() * val.length), 1)[0];
    lista.push({ ...g, belon: Math.round(pris * 0.6 / 50) * 50, fans: Math.round(FANS[div] * 0.6) });
  }
  for (const g of lista) { g.klar = false; g.t = 0; }
  S.mal = { sasong: S.season, lista, fira: [], publik: 0, sett: S.mal?.sett ?? 0, forra: S.mal?.forra || null };
  return S.mal;
}
// var målet står: { cur, need, klar, miss } (miss = går inte längre att nå, t.ex. utslagen ur cupen)
export function framsteg(S, g) {
  const me = S.table?.me || { w: 0, gf: 0, p: 0 };
  switch (g.typ) {
    case 'plac': { const pos = me.p ? SIM.myPos(S) : 0; return { cur: pos, need: g.need, klar: g.klar, miss: false, lagreBattre: true }; }
    case 'vinster': return { cur: me.w, need: g.need, klar: g.klar || me.w >= g.need, miss: !g.klar && me.w + (ROUNDS - S.round) < g.need };
    case 'mal': return { cur: me.gf, need: g.need, klar: g.klar || me.gf >= g.need };
    case 'cup': return { cur: S.cup?.round ?? 0, need: g.need, klar: g.klar || (S.cup?.round ?? 0) >= g.need, miss: !g.klar && !S.cup?.alive && (S.cup?.round ?? 0) < g.need };
    case 'bygg': return { cur: S.buildings[g.b] | 0, need: g.need, klar: g.klar || (S.buildings[g.b] | 0) >= g.need };
    case 'fans': return { cur: S.fans, need: g.need, klar: g.klar || S.fans >= g.need };
    case 'publik': return { cur: S.mal?.publik || 0, need: g.need, klar: g.klar || (S.mal?.publik || 0) >= g.need };
    default: return { cur: 0, need: 1, klar: !!g.klar };
  }
}
// firandet väntar tills klubbskärmen syns (högst 8 i kö)
const fira = (S, x) => { if (!S.mal) return; (S.mal.fira ||= []).push(x); if (S.mal.fira.length > 8) S.mal.fira.shift(); };
function ge(S, g, now) {
  g.klar = true; g.t = now;
  S.cash += g.belon; S.fans += g.fans || 0;
  pass('mal');
  fira(S, { slag: 'mal', typ: g.typ });
  SIM.news(S, 'mal', { typ: g.typ });
}
// bockar av de mål som nåtts (allt utom placeringen, som avgörs när säsongen är slut)
export function kolla(S, now = Date.now()) {
  if (!S.mal || S.mal.sasong !== S.season) return [];
  const nya = [];
  for (const g of S.mal.lista) if (!g.klar && g.typ !== 'plac' && framsteg(S, g).klar) { ge(S, g, now); nya.push(g); }
  return nya;
}
// säsongsslutet (före tabellen nollas): placeringen avgörs, och summan sparas till säsongsslutets ruta
export function sasongSlut(S, pos, now = Date.now()) {
  if (!S.mal || S.mal.sasong !== S.season) return null;
  kolla(S, now);
  const plac = S.mal.lista.find((g) => g.typ === 'plac');
  if (plac && !plac.klar && pos <= plac.need) ge(S, plac, now);
  const klara = S.mal.lista.filter((g) => g.klar);
  S.mal.fira = S.mal.fira.filter((f) => f.slag !== 'mal' || f.typ !== 'plac');   // placeringen firas i säsongsslutets ruta
  const sum = { sasong: S.season, lista: S.mal.lista.map((g) => ({ ...g })), klara: klara.length, pengar: klara.reduce((a, g) => a + g.belon, 0), fans: klara.reduce((a, g) => a + (g.fans || 0), 0) };
  S.mal.forra = sum;
  return sum;
}
// efter en hemmamatch: publiken räknas till publikmålet
export function publik(S, n) { if (S.mal && n > (S.mal.publik || 0)) S.mal.publik = n; }

// ---------- dagens uppdrag ----------
const dagNyckel = (ms) => { const d = new Date(ms); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
// tid kvar till midnatt (lokal tid), då uppdragen byts
export const tillMidnatt = (now = Date.now()) => { const d = new Date(now); d.setHours(24, 0, 0, 0); return d.getTime() - now; };
export const UPPDRAG = ['match', 'vinst', 'traning', 'kassa', 'varva', 'bygg', 'malx', 'gava', 'nolla'];
const VIKT = { match: 0.12, vinst: 0.25, traning: 0.15, kassa: 0.12, varva: 0.18, bygg: 0.2, malx: 0.25, gava: 0.12, nolla: 0.3 };
export function nyDag(S, now = Date.now(), force = false) {
  const dag = dagNyckel(now);
  if (!force && S.uppdrag?.dag === dag) return false;
  let h = (S.seed >>> 0) || 1; for (const c of dag) h = Math.imul(h ^ c.charCodeAt(0), 2654435761) >>> 0;
  const r = rng(h);
  const pool = UPPDRAG.filter((k) => k !== 'match' && (k !== 'kassa' || SIM.incomePerHour(S) > 0) && (k !== 'bygg' || SIM.BUILD_ORDER.some((x) => { const I = SIM.buildInfo(S, x); return !I.max && !I.locked; })));
  const valda = [{ typ: 'match', need: r() < 0.5 ? 1 : 2 }];
  while (valda.length < 3 && pool.length) {
    const typ = pool.splice(Math.floor(r() * pool.length), 1)[0];
    valda.push({ typ, need: typ === 'malx' ? 3 : typ === 'traning' && r() < 0.4 ? 2 : 1 });
  }
  const bas = b(S);
  S.uppdrag = { dag, lista: valda.map((u) => ({ ...u, cur: 0, belon: Math.max(50, Math.round(bas * VIKT[u.typ] * (u.need > 1 && u.typ !== 'malx' ? 1.5 : 1) / 10) * 10), klar: false, hamtad: false })) };
  return true;
}
// något hände: uppdragen räknar upp (typ, antal) och säsongsmålen kollas
export function handelse(S, typ, n = 1, now = Date.now()) {
  if (!S) return;
  nyDag(S, now);
  for (const u of S.uppdrag?.lista || []) {
    if (u.typ !== typ || u.klar) continue;
    u.cur = Math.min(u.need, u.cur + n);
    if (u.cur >= u.need) { u.klar = true; fira(S, { slag: 'uppdrag', typ }); }
  }
  kolla(S, now);
}
// efter en match: spelad, vunnen, mål och hållen nolla (alla matcher räknas, även cupen)
export function efterMatch(S, R, now = Date.now()) {
  if (R.attendance != null) publik(S, R.attendance);
  handelse(S, 'match', 1, now);
  pass('match');
  if (R.win) { handelse(S, 'vinst', 1, now); pass('vinst'); }
  if (R.score[0] > 0) handelse(S, 'malx', R.score[0], now);
  if (R.score[1] === 0) handelse(S, 'nolla', 1, now);
  kolla(S, now);
}
// hämta ett klart uppdrag → beloppet, eller 0
export function hamta(S, i) {
  const u = S.uppdrag?.lista?.[i];
  if (!u || !u.klar || u.hamtad) return 0;
  u.hamtad = true; S.cash += u.belon;
  pass('uppdrag');
  return u.belon;
}
export const attHamta = (S) => (S.uppdrag?.lista || []).filter((u) => u.klar && !u.hamtad).length;

// sparfiler utan mål eller uppdrag (före 0.3): målen för säsongen som pågår och dagens uppdrag
export function sakerstall(S, now = Date.now()) {
  if (!S.mal || S.mal.sasong !== S.season || !Array.isArray(S.mal.lista)) nyaMal(S);
  if (!Array.isArray(S.mal.fira)) S.mal.fira = [];
  nyDag(S, now);
}
export { DIVS };
