// MÅNADENS KLUBBPASS (apprapporten p8, 21 dec). En stege med 20 steg per kalendermånad: en gratis rad (belöning på
// vartannat steg) och en betald rad (belöning på varje steg). Stegen låses upp med passpoäng från vanligt spelande:
// match, vinst, hämtat dagens uppdrag och nått säsongsmål (krokarna i js/game/mal.js). Ingen slump någonstans.
// Den betalda raden låses upp med ett engångsköp (consumable, io.eightbitcat.pixelfc.klubbpass) som gäller den
// kalendermånad då köpet kommer in – ingen prenumeration och ingen automatisk förnyelse (kop.js passAktiv).
// Belöningar som nåtts men inte hämtats går att hämta resten av månaden. Den 1:a börjar en ny stege från noll.
// Läget sparas för sig (pixelfc.pass), inte i sparfilen, så att «Börja om» inte ger passets belöningar en gång till.
// Märkena och dräkterna man har fått finns kvar för alltid.
import { passManad, passAktiv } from './kop.js';
import { passKrok } from './game/mal.js';
import { makePlayer, rng, DIVS } from './game/data.js';
import { nyttKontrakt } from './game/transfer.js';

export const PASS_KEY = 'pixelfc.pass';
export const STEG = 20, PER_STEG = 150;
// passpoängen: en match 20, en vinst 15 till, ett hämtat uppdrag 25, ett nått säsongsmål 60
export const POANG = { match: 20, vinst: 15, uppdrag: 25, mal: 60 };
// bollmynten växer med serien som Dagens gåva (Byserien ×1 … Pixelligan ×6)
export const passMul = (div) => [6, 4, 2.6, 1.6, 1][div] ?? 1;
const SQUAD_MAX = 22;   // samma som sim.SQUAD_MAX (sim.js importeras inte här, så att modulen går att läsa utan spelet)

// belöningarna: { typ: 'mynt', kr } (grundbelopp i Byserien), { typ: 'guld' } (en guldspelare), { typ: 'drakt' }
// (månadens dräkt), { typ: 'marke', kr } (månadens märke och lite mynt). null = inget på det steget.
// Gratis: vartannat steg, 200 … 600 och märket på steg 20 (4 600 i Byserien). Betalt: varje steg, 540 … 1 260,
// guldspelaren på steg 10 och månadens dräkt på steg 20 (16 580 i Byserien).
export const FRI = Array.from({ length: STEG }, (_, i) => ((i + 1) % 2 ? null : i + 1 === STEG ? { typ: 'marke', kr: 800 } : { typ: 'mynt', kr: 150 + 25 * (i + 1) }));
export const BET = Array.from({ length: STEG }, (_, i) => (i + 1 === 10 ? { typ: 'guld' } : i + 1 === STEG ? { typ: 'drakt' } : { typ: 'mynt', kr: 500 + 40 * (i + 1) }));
export const krFor = (bel, div) => Math.round((bel?.kr || 0) * passMul(div) / 10) * 10;

// ---------- läget ----------
function las() {
  try { const x = JSON.parse(localStorage.getItem(PASS_KEY) || '{}'); return { man: x.man || '', p: x.p | 0, fri: x.fri || [], bet: x.bet || [], marken: x.marken || [], drakter: x.drakter || [] }; } catch { return { man: '', p: 0, fri: [], bet: [], marken: [], drakter: [] }; }
}
export const L = las();
const spara = () => { try { localStorage.setItem(PASS_KEY, JSON.stringify(L)); } catch { /* ingen lagring */ } };
// en ny månad börjar en ny stege (det som inte hämtades förra månaden försvinner, märken och dräkter finns kvar)
export function sakerstall(now = Date.now()) {
  const man = passManad(now);
  if (L.man === man) return false;
  L.man = man; L.p = 0; L.fri = []; L.bet = []; spara();
  return true;
}
export const steg = () => Math.min(STEG, Math.floor(L.p / PER_STEG));
export const tillNasta = () => (steg() >= STEG ? 0 : PER_STEG - (L.p % PER_STEG));
export const betald = () => passAktiv(L.man || passManad());
// dagar kvar av månaden (i dag räknas med)
export function dagarKvar(now = Date.now()) { const d = new Date(now), slut = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(); return slut - d.getDate() + 1; }
// hämtade och möjliga: { fri, bet } = antal belöningar som går att hämta just nu
export function attHamta() {
  sakerstall();
  const s = steg(); let fri = 0, bet = 0;
  for (let i = 0; i < s; i++) { if (FRI[i] && !L.fri.includes(i)) fri++; if (BET[i] && !L.bet.includes(i)) bet++; }
  return { fri, bet: betald() ? bet : 0, betLast: betald() ? 0 : bet };
}

// passpoäng (från krokarna i mal.js). Poäng efter steg 20 sparas inte längre.
export function poang(typ, n = 1) {
  const v = (POANG[typ] || 0) * n; if (!v) return 0;
  sakerstall();
  const max = STEG * PER_STEG, fore = steg();
  L.p = Math.min(max, L.p + v); spara();
  const nu = steg();
  if (nu > fore) lyss.forEach((f) => { try { f({ fore, nu }); } catch { /* ok */ } });
  return v;
}
const lyss = new Set();
export const narNyttSteg = (f) => { lyss.add(f); return () => lyss.delete(f); };
passKrok.f = (typ) => poang(typ);

// månadens guldspelare: samma spelare hela månaden för samma klubb (fröet = klubbens frö och månaden)
export function guldspelare(S, man = L.man) {
  let h = (S.seed >>> 0) || 1; for (const c of 'pass' + man) h = Math.imul(h ^ c.charCodeAt(0), 2654435761) >>> 0;
  const r = rng(h), pos = ['FW', 'MF', 'DF', 'FW', 'MF', 'GK'][h % 6];
  const p = makePlayer(r, pos, DIVS[S.div].lvl + 6, { gold: true, age: 20 + (h % 5), home: S.club.nat, div: S.div });
  nyttKontrakt(p);
  return p;
}

// hämta en belöning: rad 'fri' eller 'bet', steg i (0–19) → { ok, typ, kr, spelare } eller { fel: 'last' | 'betala' | 'tagen' | 'full' }
export function hamta(S, rad, i, now = Date.now()) {
  sakerstall(now);
  const lista = rad === 'bet' ? BET : FRI, tagna = rad === 'bet' ? L.bet : L.fri, bel = lista[i];
  if (!bel) return { fel: 'tagen' };
  if (tagna.includes(i)) return { fel: 'tagen' };
  if (i >= steg()) return { fel: 'last' };
  if (rad === 'bet' && !betald()) return { fel: 'betala' };
  if (!S) return { fel: 'last' };
  const ut = { ok: true, typ: bel.typ, kr: 0 };
  if (bel.typ === 'guld') {
    if (S.squad.length >= SQUAD_MAX) return { fel: 'full' };
    const p = guldspelare(S); p.fit = 1; S.squad.push(p); ut.spelare = p;
  } else if (bel.typ === 'drakt') { if (!L.drakter.includes(L.man)) L.drakter.push(L.man); }
  else if (bel.typ === 'marke') { if (!L.marken.includes(L.man)) L.marken.push(L.man); }
  if (bel.kr) { ut.kr = krFor(bel, S.div); S.cash += ut.kr; }
  tagna.push(i); spara();
  return ut;
}
// summan av bollmynten i en rad för klubbens serie (till köptexten i butiken)
export const radSumma = (rad, div) => (rad === 'bet' ? BET : FRI).reduce((a, b) => a + krFor(b, div), 0);
export { passManad };
