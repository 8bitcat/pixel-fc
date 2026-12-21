// AKADEMIN (apprapporten s8): akademins egen trupp, inriktningen och «Årets kull». Inget här ritar något.
//   S.akademi = { fokus, list: [spelare], kullar: [{ s, n, guld, ids }], visaKull }
// Spelarna i akademin är vanliga spelare (data.makePlayer) med p.ak = { in, s, fjol, kull }: betyget när de kom, säsongen
// de kom, betyget när säsongen började och säsongen för kullen de kom med. De spelar inga matcher utan utvecklas efter
// varje match som A-laget spelar, mest i den position akademin tränar. Vid säsongsslutet blir de ett år äldre, och de som
// fyllt 20 går ut akademin: upp i A-laget om det finns plats, annars säljs de. Akademins nivå (byggnaden) avgör hur
// många som kommer i kullen, hur bra de är och chansen till en guldtalang.
import { rng, freshSeed, clamp } from './rng.js';
import { DIVS, makePlayer, ovr, value } from './data.js';

export const FOKUS = ['jamn', 'GK', 'DF', 'MF', 'FW'];
export const MAX_ALDER = 19;          // fyller man 20 går man ut akademin
export const MAX_ANTAL = 30;          // fler än så ryms inte (gamla kullar trängs ut först om ingen flyttats upp)
const BLAND = ['DF', 'MF', 'FW', 'MF', 'GK'];   // samma blandning som dagens talang alltid haft
// förmågorna som akademin tränar per position
const HUVUD = { GK: 'gk def', DF: 'def spd', MF: 'pas spd', FW: 'att spd' };

export const niva = (S) => S.buildings?.akademi || 0;
// kullens storlek och chansen till en guldtalang per nivå
export const kullStorlek = (lv) => (lv > 0 ? 1 + lv : 0);                 // 2–6 talanger
export const guldChans = (lv) => (lv > 0 ? 0.04 + 0.02 * lv : 0);         // 6–14 % per kull
// utvecklingen per match: grunden efter nivån, gånger inriktningen
export const fart = (lv) => 0.06 + 0.03 * lv;
export const fokusFaktor = (fokus, pos) => (fokus === 'jamn' ? 1 : fokus === pos ? 1.7 : 0.6);

export function sakerstall(S) {
  const A = (S.akademi && typeof S.akademi === 'object') ? S.akademi : (S.akademi = {});
  if (!FOKUS.includes(A.fokus)) A.fokus = 'jamn';
  if (!Array.isArray(A.list)) A.list = [];
  if (!Array.isArray(A.kullar)) A.kullar = [];
  return A;
}

function valjPos(fokus, r) {
  if (fokus !== 'jamn' && r.chance(0.6)) return fokus;
  return r.pick(BLAND);
}
// en ny talang från akademin. opt: { plus (betyg), age, gold, pos }
export function talang(S, r, opt = {}) {
  const A = sakerstall(S), lv = niva(S);
  const pos = opt.pos || valjPos(A.fokus, r);
  const lvl = DIVS[S.div].lvl - 12 + lv * 4 + (opt.plus || 0);
  const p = makePlayer(r, pos, lvl, { age: opt.age ?? r.int(16, 18), home: S.club.nat, div: 4, gold: !!opt.gold });
  p.pot = clamp(p.pot + 8 + lv * 3 + (A.fokus === pos ? 4 : 0), 10, 99);
  return p;
}
// dagens talang (sim.refreshDaily): som förut, men positionen följer inriktningen
export const dagensTalang = (S, r) => talang(S, r);

const markera = (S, p, kull = 0) => { const o = ovr(p); p.ak = { in: o, s: S.season, fjol: o, kull }; p.fit = 1; return p; };

// dagens talang in i akademin i stället för till A-laget
export function tillAkademin(S, pid) {
  const A = sakerstall(S), L = S.youth?.list || [], ix = L.findIndex((p) => p.id === pid);
  if (ix < 0 || !niva(S) || A.list.length >= MAX_ANTAL) return false;
  const p = L.splice(ix, 1)[0];
  A.list.push(markera(S, p));
  return true;
}
// en talang upp i A-laget (max = truppens tak)
export function uppflytta(S, pid, max) {
  const A = sakerstall(S), ix = A.list.findIndex((p) => p.id === pid);
  if (ix < 0 || S.squad.length >= max) return null;
  const p = A.list.splice(ix, 1)[0];
  p.fit = 1; S.squad.push(p);
  return p;
}
// en talang som slagit igenom säljs dyrt: priset växer med det som finns kvar till potentialen
export const saljPris = (p) => Math.round((value(p) * 0.7 * (1 + Math.max(0, p.pot - ovr(p)) / 30)) / 5) * 5;
export function salj(S, pid) {
  const A = sakerstall(S), ix = A.list.findIndex((p) => p.id === pid);
  if (ix < 0) return 0;
  const p = A.list.splice(ix, 1)[0], n = saljPris(p);
  S.cash += n;
  return n;
}
export function byttFokus(S, f) { if (!FOKUS.includes(f)) return false; sakerstall(S).fokus = f; return true; }

// efter varje match som A-laget spelar: talangerna blir lite bättre, mest de i akademins inriktning och de som har
// långt kvar till sin potential. Egen slump, så att matchens och seriens slump inte påverkas.
export function utveckla(S, r = rng(freshSeed())) {
  const A = sakerstall(S), lv = niva(S);
  if (!lv || !A.list.length) return;
  for (const p of A.list) {
    const g = fart(lv) * fokusFaktor(A.fokus, p.pos);
    for (const k of (HUVUD[p.pos] || HUVUD.MF).split(' ')) {
      const room = p.pot - p[k]; if (room <= 0) continue;
      p[k] = clamp(Math.round((p[k] + Math.min(room, g * (0.6 + room / 25) * (0.7 + r() * 0.6))) * 10) / 10, 1, 99);
    }
  }
}

// Årets kull: kommer vid säsongsslutet. Något sämre än dagens talang från start (15–16 år), men med högre potential.
export function nyKull(S, r = rng(freshSeed())) {
  const A = sakerstall(S), lv = niva(S), n = kullStorlek(lv);
  if (!n) return null;
  const guldIx = r.chance(guldChans(lv)) ? r.int(0, n - 1) : -1;
  const ids = [];
  for (let i = 0; i < n; i++) {
    const p = markera(S, talang(S, r, { plus: -6, age: r.int(15, 16), gold: i === guldIx }), S.season);
    p.pot = clamp(p.pot + 3, 10, 99);
    A.list.push(p); ids.push(p.id);
  }
  // ryms de inte: de äldsta från tidigare kullar går till andra klubbar (aldrig de nya)
  while (A.list.length > MAX_ANTAL) {
    const ix = A.list.reduce((b, p, i) => (!ids.includes(p.id) && (b < 0 || p.age > A.list[b].age) ? i : b), -1);
    if (ix < 0) break;
    A.list.splice(ix, 1);
  }
  const kull = { s: S.season, n, guld: guldIx >= 0 ? 1 : 0, ids };
  A.kullar.push(kull); if (A.kullar.length > 12) A.kullar.shift();
  A.visaKull = S.season;   // ceremonin visas när säsongsslutet stängs
  return kull;
}

// säsongsslutet (sim.endSeason, när S.season redan är den nya säsongen): talangerna åldras och växer som de unga i
// A-laget, de som fyllt 20 går ut akademin, och en ny kull kommer. Returnerar vad som hände till säsongsslutets ruta.
// opt = { max: truppens tak, salj: (p) => priset om A-laget är fullt }
export function sasongSlut(S, opt = {}, r = rng(freshSeed())) {
  const A = sakerstall(S), ut = { upp: [], salda: [], kull: null };
  for (const p of A.list.slice()) {
    p.age++;
    for (const k of ['att', 'def', 'pas', 'spd', 'gk']) if (k !== 'gk' || p.pos === 'GK') p[k] = clamp(Math.round((p[k] + Math.min(2.2, Math.max(0, p.pot - p[k]))) * 10) / 10, 1, 99);
    if (p.ak) p.ak.fjol = ovr(p);
    if (p.age > MAX_ALDER) {
      A.list.splice(A.list.indexOf(p), 1);
      if (S.squad.length < (opt.max ?? 22)) { p.fit = 1; S.squad.push(p); ut.upp.push(`${p.fn} ${p.ln}`); }
      else { const n = opt.salj ? opt.salj(p) : saljPris(p); S.cash += n; ut.salda.push({ namn: `${p.fn} ${p.ln}`, pris: n }); }
    }
  }
  ut.kull = nyKull(S, r);
  return ut;
}
// spelarna i en kull (de som fortfarande är kvar i akademin)
export const kullSpelare = (S, kull) => (kull ? sakerstall(S).list.filter((p) => kull.ids.includes(p.id)) : []);
// talangernas utveckling: { iAr, totalt }
export const utveckling = (p) => { const o = ovr(p); return { iAr: o - (p.ak?.fjol ?? o), totalt: o - (p.ak?.in ?? o) }; };
