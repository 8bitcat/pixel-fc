// VÄRLDSCUPEN (apprapporten s9): när klubben slutar topp 2 i Pixelligan spelas efter säsongen en cup med 8 lag
// (kvartsfinal, semifinal, final) mot påhittade toppklubbar från spelets länder. Inget här ritar något.
//   S.vc = { s, lag: [7 datorlag], ronder: [[{ h, a, s, v, skott }]], rond, ute, utRond, vann, klar, sett, bas }
// Lagen har id 100–106 och finns bara i S.vc.lag (sim.teamById letar även där), så att matchen, lagkortet och
// truppen (sim.aiSquad, med lagets eget land) fungerar som för seriens lag. Cupen skapas när sista serieomgången är
// spelad (sim.nextMatch) och är klar innan säsongen kan avslutas, så att den sparas och fortsätter mitt i.
import { rng, clamp } from './rng.js';
import { DIVS, KIT_COLORS, PATTERNS, CREST_FORMS, CREST_SYMBOLS, makeKit } from './data.js';
import { LAG } from './lagnamn.js';
import { NATIONS } from './nationer.js';
import { quickResult } from './match.js';

export const VC_ID = 100;
export const RUNDOR = 3;                         // kvartsfinal, semifinal, final
export const PRIS = [25000, 50000, 100000];      // prispengar per vunnen runda
export const POKAL = 150000;                     // vinsten i finalen, utöver prispengarna
export const RESA = 6000;                        // bortamatch: resa och hotell
export const FANS = [0.04, 0.05, 0.12];          // fler supportrar per vunnen runda (finalen: vinsten)
// fotbollsländerna kommer oftare med (vikt), alla länder kan komma
const VIKT = { BR: 6, FR: 5, ES: 5, DE: 5, EN: 5, IT: 5, NL: 4, TR: 3, PL: 2, DK: 2, SE: 2, NO: 2, US: 2, EG: 2, CA: 1, ID: 1, VN: 1 };

export const kvalad = (S, pos) => S.div === 0 && pos >= 1 && pos <= 2;
export const iAr = (S) => (S.vc && S.vc.s === S.season ? S.vc : null);
export const lagById = (S, id) => (S.vc?.lag || []).find((t) => t.id === id);

function blanda(a, r) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
// ett klubbnamn i landets stil, som inte finns i serierna
function namn(r, nat, lang, upptagna) {
  const L = LAG[nat] || LAG.EN, ar = nat === 'EG' && lang === 'ar';
  const txt = (v) => (v.includes('|') ? v.split('|')[ar ? 0 : 1] : v);
  for (let i = 0; i < 60; i++) {
    const n = txt(r.pick(L.m)).replace('{o}', txt(r.pick(L.o)));
    if (!upptagna.has(n.toLowerCase())) { upptagna.add(n.toLowerCase()); return n; }
  }
  return 'FC ' + nat;
}
// cupen för den här säsongen: lagen, styrkan och lottningen. Samma frö ger samma cup (klubbens frö och säsongen).
// myStr = lagets styrka just nu: motståndarna är alltid toppklubbar, och ett mycket starkt lag möter starkare lag.
export function skapa(S, myStr = 0, lang = globalThis.sprak?.() ?? 'en') {
  const r = rng(((S.seed ^ 0x5bd1e995) + S.season * 104729) >>> 0);
  const pool = NATIONS.filter((n) => n !== S.club.nat), lander = [];
  while (lander.length < 7 && pool.length) {
    let sum = 0; for (const n of pool) sum += VIKT[n] || 1;
    let x = r() * sum, k = pool.length - 1;
    for (let i = 0; i < pool.length; i++) { x -= VIKT[pool[i]] || 1; if (x <= 0) { k = i; break; } }
    lander.push(pool.splice(k, 1)[0]);
  }
  const upptagna = new Set([S.club.name, ...S.teams.map((t) => t.name)].map((n) => String(n).toLowerCase()));
  const bas = clamp(Math.max(DIVS[0].lvl + 6, (myStr | 0) - 6), 80, 92);
  const styrka = lander.map((_, i) => bas + i + r.int(0, 3)).sort((a, b) => a - b);
  const lag = lander.map((nat, i) => {
    const c1 = r.pick(KIT_COLORS), c2 = r.pick(KIT_COLORS.filter((c) => c !== c1));
    return { id: VC_ID + i, name: namn(r, nat, lang, upptagna), nat, div: 0, vc: 1, str: Math.min(97, styrka[i]), kit: makeKit(c1, c2, r.pick(PATTERNS)), crest: [r.int(0, CREST_FORMS - 1), r.int(0, CREST_SYMBOLS - 1)] };
  });
  // lottningen: klubben möter den svagaste i kvartsfinalen, resten blandas
  const lott = ['me', lag[0].id, ...blanda(lag.slice(1).map((t) => t.id), r)];
  const kf = [0, 2, 4, 6].map((i) => ({ h: lott[i], a: lott[i + 1], s: null, v: null }));
  return { s: S.season, lag, ronder: [kf], rond: 0, ute: false, utRond: -1, vann: false, klar: false, sett: 0, bas, myStr: myStr || bas };
}
// säsongen är slut (sista serieomgången spelad): cupen finns om klubben kvalade
export function sakerstall(S, pos, myStr) {
  if (iAr(S)) return S.vc;
  if (!kvalad(S, pos)) return null;
  S.vc = skapa(S, myStr);
  return S.vc;
}
const minMatch = (v) => v.ronder[v.rond]?.find((m) => m.h === 'me' || m.a === 'me');
// nästa match i cupen (sim.nextMatch), eller null när cupen är klar eller klubben inte är med.
// Kvartsfinalen spelas hemma, semifinalen och finalen borta (en annan arena och en resa).
export function nasta(S, pos, myStr) {
  const v = sakerstall(S, pos, myStr);
  if (!v || v.klar) return null;
  const m = minMatch(v); if (!m) return null;
  return { type: 'vc', opp: m.h === 'me' ? m.a : m.h, home: v.rond === 0, vcRound: v.rond };
}
export const prispengar = (rond, vidare) => (vidare ? PRIS[rond] + (rond === RUNDOR - 1 ? POKAL : 0) : 0);
export const resa = (nm) => (nm.type === 'vc' && !nm.home ? RESA : 0);

const str = (v, id) => (id === 'me' ? v.myStr ?? v.bas : (v.lag.find((t) => t.id === id)?.str ?? v.bas));
// de andra matcherna i rundan: snabbt resultat efter styrkan, oavgjort avgörs av skotten (slumpen)
function spelaRund(v, r) {
  for (const m of v.ronder[v.rond]) {
    if (m.s) continue;
    m.s = quickResult(str(v, m.h), str(v, m.a), r);
    m.skott = m.s[0] === m.s[1];
    m.v = m.s[0] > m.s[1] ? m.h : m.s[0] < m.s[1] ? m.a : (r() < 0.5 ? m.h : m.a);
  }
}
function nyRund(v) {
  const w = v.ronder[v.rond].map((m) => m.v), ut = [];
  for (let i = 0; i < w.length; i += 2) ut.push({ h: w[i], a: w[i + 1], s: null, v: null });
  v.ronder.push(ut); v.rond++;
}
// efter klubbens match (sim.applyMatch). gf/ga = klubbens mål, vidare = vann (eller oavgjort med fler skott, som i
// Bycupen). Ger tillbaka det som ska stå i matchrapporten.
export function efterMatch(S, gf, ga, vidare) {
  const v = iAr(S); if (!v || v.klar) return {};
  const m = minMatch(v), rond = v.rond;
  const r = rng(((S.seed ^ 0x27d4eb2d) + S.season * 31 + rond * 7) >>> 0);
  m.s = m.h === 'me' ? [gf, ga] : [ga, gf];
  m.skott = gf === ga;
  m.v = vidare ? 'me' : (m.h === 'me' ? m.a : m.h);
  spelaRund(v, r);
  const out = { vcRound: rond };
  if (vidare) S.fans = Math.round(S.fans * (1 + FANS[rond]));
  if (vidare && rond < RUNDOR - 1) { nyRund(v); out.vcThrough = true; }
  else if (vidare) { v.vann = true; v.klar = true; out.vcWon = true; S.stats.vc = (S.stats.vc || 0) + 1; }
  else {
    v.ute = true; v.utRond = rond; out.vcOut = true;
    // resten av cupen spelas klart, så att lottningen visar vem som vann
    while (v.rond < RUNDOR - 1) { nyRund(v); spelaRund(v, r); }
    v.klar = true;
  }
  return out;
}
// hur långt klubben kom i årets cup: 0 = inte med, 1 kvartsfinal, 2 semifinal, 3 final, 4 vann
export function resultat(S) {
  const v = iAr(S); if (!v) return 0;
  return v.vann ? 4 : v.ute ? v.utRond + 1 : v.rond + 1;
}
// vinnaren av cupen (när den är klar), annars null
export const vinnare = (v) => (v?.klar ? v.ronder[RUNDOR - 1]?.[0]?.v ?? null : null);
