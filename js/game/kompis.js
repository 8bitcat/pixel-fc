// KOMPISARNA (apprapporten s10 och s12): klubbens ögonblicksbild, koderna och kompismatchen. Ren JS utan DOM, så att
// samma fil körs i telefonen och i servern (server/src/index.js importerar den). Servern sparar bara bilder som
// gått igenom `validera`, och både servern och telefonen bygger matchlagen ur den sparade bilden med `matchLag`.
// Då blir en kompisligamatch exakt densamma när servern spelar den och när telefonen spelar upp den i efterhand
// (matchmotorn räknar likadant i alla motorer, se detmath.js).
//
// Bilden: { v, name, kit, keeperKit, crest, nat, formation, tactic, tackling, div, arena: {lang, kort, ljus, fans},
//           players: [11 i elvan (formationens ordning) + högst 7 avbytare] }
// Spelare: { fn, ln, nat, pos, age, att, def, pas, spd, gk, form, gold, look: {skin, hair, hairCol, beard} }
// Inga personuppgifter: bara klubbnamnet är fri text. Spelarnamn som inte kommer från spelets namnlistor (spelaren har
// döpt om någon) byts mot ett påhittat namn från spelarens land.
import { createMatch, playAll } from './match.js';
import { FORMATION_IDS, PATTERNS, KEEPER_KITS, POS, CREST_FORMS, CREST_SYMBOLS, FIRST, LAST, rng, makeSquad, KIT_COLORS, ovr, slots } from './data.js';
import { lagNamn } from './lagnamn.js';
import { NATIONS } from './nationer.js';
import { NAMN } from './namn.js';

export const BILD_V = 1;
// koderna: 6 tecken utan de som förväxlas (0/O, 1/I/L, 2/Z, 5/S, 8/B)
export const KODTECKEN = 'ACDEFGHJKMNPQRTUVWXY34679';
export const KOD_RE = new RegExp(`^[${KODTECKEN}]{6}$`);
export const stadaKod = (s) => String(s ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
export const KOMPIS_ERR = 1.15;     // felpassen i en kompismatch (mitt emellan serierna)
const TACT = ['def', 'bal', 'att'], TACKL = ['safe', 'norm', 'hard'];

// klubbnamn och liganamn: bokstäver (alla språk), siffror, mellanslag och . ' & -
const NAMN_RE = /^[\p{L}\p{M}\p{N} .'&-]+$/u;
export function stadaNamn(s, max = 18) {
  const v = String(s ?? '').normalize('NFC').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, '').replace(/\s+/g, ' ').trim();
  if (!v || [...v].length > max || !NAMN_RE.test(v)) return null;
  return v;
}

// Namnfiltret (App Store-regel 1.2: kompisarna ser varandras klubb- och liganamn). Svordomar, könsord och hatord på
// spelets språk. Orden jämförs utan accenter, med siffror som bokstäver (f4ck → fack, sh1t → shit). ROT träffar var som
// helst, även ihopskrivet över mellanslag (f u c k); ORD bara som helt ord, eftersom de finns inuti vanliga namn
// (Scunthorpe, Essex, Penistone, Torpedo, Merdeka, Slutspel).
const ROT = ['fuck', 'shit', 'bitch', 'whore', 'nigger', 'nigga', 'faggot', 'rapist', 'dildo', 'pussy', 'wank', 'twat', 'retard', 'jizz', 'molest',
  'nazi', 'hitler', 'bastard', 'fitta', 'knull', 'kuksug', 'runka', 'svartskall', 'blatte', 'fotze', 'ficken', 'wichser', 'arschloch', 'schlampe',
  'schwuchtel', 'mierda', 'pendejo', 'maricon', 'cabron', 'caralho', 'buceta', 'putain', 'salope', 'connard', 'encule', 'vaffanculo', 'cazzo',
  'stronzo', 'puttana', 'minchia', 'frocio', 'kurwa', 'chuj', 'jebac', 'jeban', 'pierdol', 'pizda', 'orospu', 'siktir', 'yarrak', 'bangsat',
  'kontol', 'memek', 'ngentot', 'jancok', 'ditme', 'dcmm', 'cailon', 'شرموط', 'قحب', 'منيوك', 'блят', 'сука', 'хуй', 'пизд', 'ебат'];
const ORD = new Set(['cunt', 'cunts', 'cock', 'cocks', 'dick', 'dicks', 'ass', 'arse', 'tits', 'cum', 'fag', 'fags', 'sex', 'porn', 'porno', 'rape',
  'penis', 'vagina', 'anal', 'slut', 'sluts', 'pedo', 'kkk', 'isis', 'heil', 'kuk', 'hora', 'horor', 'bog', 'neger', 'negrer', 'fick', 'hure', 'puta',
  'putas', 'puto', 'putos', 'verga', 'joder', 'merda', 'viado', 'foder', 'merde', 'pute', 'batard', 'nique', 'troia', 'cipa', 'kanker', 'kut', 'lul',
  'hoer', 'tering', 'amk', 'anjing', 'babi', 'dmm', 'dcm', 'vcl', 'duma', 'dume', 'كس', 'زب', 'نيك']);
const LEET = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', 8: 'b' };
export function fultNamn(s) {
  const n = String(s ?? '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[0134578]/g, (c) => LEET[c]).replace(/ß/g, 'ss').replace(/ı/g, 'i');
  const ord = n.split(/[^\p{L}]+/u).filter(Boolean), ihop = ord.join('');
  return ord.some((o) => ORD.has(o)) || ROT.some((r) => ihop.includes(r));
}
// namnet som visas för andra: ett fult namn byts mot klubbens kod
export const visatNamn = (namn, kod, ers = 'FC') => (fultNamn(namn) ? `${ers} ${kod}` : namn);

const KANDA = (() => {
  const fn = new Set(FIRST), ln = new Set(LAST);
  for (const n of Object.values(NAMN)) { for (const x of n.fn) fn.add(x); for (const x of n.ln) ln.add(x); }
  fn.add('Zlatko');
  return { fn, ln };
})();
const hash32 = (s) => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); } return h >>> 0; };
export { hash32 };

const heltal = (v, a, b) => { const n = Math.round(+v); if (!Number.isFinite(n) || n < a || n > b) throw new Error('tal'); return n; };
const tal1 = (v, a, b) => { const n = +v; if (!Number.isFinite(n) || n < a || n > b) throw new Error('tal'); return Math.round(n * 10) / 10; };
const farg = (v) => heltal(v, 0, 0xffffff);
const ur = (v, lista, d) => (lista.includes(v) ? v : d);
function drakt(k, reserv) {
  if (!k || typeof k !== 'object') return { ...reserv };
  return { shirt: farg(k.shirt), shirt2: farg(k.shirt2 ?? k.shirt), shorts: farg(k.shorts ?? k.shirt2 ?? k.shirt), socks: farg(k.socks ?? k.shirt), pattern: ur(k.pattern, PATTERNS, 'plain') };
}
function spelare(p, i) {
  if (!p || typeof p !== 'object') throw new Error('spelare');
  const nat = ur(p.nat, NATIONS, 'EN'), pos = POS.includes(p.pos) ? p.pos : (() => { throw new Error('pos'); })();
  let fn = String(p.fn ?? ''), ln = String(p.ln ?? '');
  // omdöpta spelare (fri text) får ett påhittat namn från sitt land, alltid samma för samma spelare
  if (!KANDA.fn.has(fn) || !KANDA.ln.has(ln)) {
    const r = rng(hash32(`${i}|${nat}|${pos}|${p.att}|${p.def}`)), N = NAMN[nat] || NAMN.EN;
    fn = r.pick(N.fn); ln = r.pick(N.ln);
  }
  const L = p.look || {};
  return {
    fn, ln, nat, pos, age: heltal(p.age, 14, 50),
    att: tal1(p.att, 1, 99), def: tal1(p.def, 1, 99), pas: tal1(p.pas, 1, 99), spd: tal1(p.spd, 1, 99), gk: tal1(p.gk, 1, 99),
    form: tal1(p.form ?? 0, -2, 2), gold: !!p.gold,
    look: { skin: heltal(L.skin ?? 0, 0, 4), hair: heltal(L.hair ?? 0, 0, 7), hairCol: heltal(L.hairCol ?? 0, 0, 5), beard: heltal(L.beard ?? 0, 0, 1) },
  };
}
// kontrollerar och rensar en bild (servern gör det med allt som kommer in). Kastar ett fel om något inte stämmer.
export function validera(b) {
  if (!b || typeof b !== 'object' || Array.isArray(b)) throw new Error('bild');
  const name = stadaNamn(b.name); if (!name) throw new Error('namn');
  if (!Array.isArray(b.players) || b.players.length < 11 || b.players.length > 18) throw new Error('spelare');
  const cr = Array.isArray(b.crest) ? b.crest : [0, 0];
  const A = b.arena || {};
  return {
    v: BILD_V, name,
    kit: drakt(b.kit, { shirt: 0x4c8a36, shirt2: 0xfff8ec, shorts: 0xfff8ec, socks: 0x4c8a36, pattern: 'plain' }),
    keeperKit: drakt(b.keeperKit, KEEPER_KITS[0]),
    crest: [heltal(cr[0] ?? 0, 0, CREST_FORMS - 1), heltal(cr[1] ?? 0, 0, CREST_SYMBOLS - 1)],
    nat: ur(b.nat, NATIONS, 'EN'), formation: ur(b.formation, FORMATION_IDS, '4-4-2'),
    tactic: ur(b.tactic, TACT, 'bal'), tackling: ur(b.tackling, TACKL, 'norm'), div: heltal(b.div ?? 4, 0, 4),
    arena: { lang: heltal(A.lang ?? 0, 0, 5), kort: heltal(A.kort ?? 0, 0, 5), ljus: heltal(A.ljus ?? 0, 0, 5), fans: heltal(A.fans ?? 0, 0, 1e7) },
    players: b.players.map(spelare),
  };
}
// telefonen: klubbens bild ur sparfilen (elvan i formationens ordning, sedan de bästa tillgängliga avbytarna)
export function bildAvKlubb(S, lineup, ovr) {
  const xi = lineup.slice(0, 11);
  const bank = S.squad.filter((p) => !xi.includes(p) && !((p.ban || 0) > 0 || (p.inj || 0) > 0)).sort((a, b) => ovr(b) - ovr(a)).slice(0, 7);
  const ut = (p) => ({ fn: p.fn, ln: p.ln, nat: p.nat, pos: p.pos, age: p.age, att: p.att, def: p.def, pas: p.pas, spd: p.spd, gk: p.gk, form: p.form || 0, gold: !!p.gold, look: p.look });
  return validera({
    name: S.club.name, kit: S.club.kit, keeperKit: S.club.keeperKit, crest: S.club.crest, nat: S.club.nat,
    formation: S.formation, tactic: S.tactic, tackling: S.tackling || 'norm', div: S.div,
    // läktarna och strålkastarna skickas som högst nivå 5 (nivå 6–10 finns bara på telefonen, servern godtar 0–5)
    arena: { lang: Math.min(5, S.buildings.lang | 0), kort: Math.min(5, S.buildings.kort | 0), ljus: Math.min(5, S.buildings.ljus | 0), fans: S.fans },
    players: [...xi, ...bank].map(ut),
  });
}
// lagets styrka i bilden (snittbetyget i elvan, utan avdrag för fel plats)
export function bildStyrka(b, ovr) { const xi = b.players.slice(0, 11); return Math.round(xi.reduce((a, p) => a + ovr(p), 0) / xi.length); }

// ett matchlag ur bilden. Alltid en ny kopia (matchen ändrar spelarnas kondition), och id 100+ för lag 0 och 200+
// för lag 1, så att korten och analysen (som räknas per id) aldrig blandar ihop lagen.
export function matchLag(b, sida) {
  const ps = b.players.map((p, i) => ({ ...p, look: { ...p.look }, id: (sida + 1) * 100 + i + 1, fit: 1, ban: 0, inj: 0, xp: 0, goals: 0, apps: 0, caps: 0 }));
  return { id: 'k' + sida, name: b.name, kit: { ...b.kit }, crest: b.crest.slice(), keeperKit: { ...b.keeperKit }, formation: b.formation, tactic: b.tactic, tackling: b.tackling, err: KOMPIS_ERR, players: ps.slice(0, 11), bench: ps.slice(11) };
}
export const kompisMatch = (hem, bort, seed) => createMatch(matchLag(hem, 0), matchLag(bort, 1), seed >>> 0);
// kontrollsumma över matchens händelser (servern sparar den, telefonen jämför efter uppspelningen)
export function matchKontroll(M) {
  let h = 0x811c9dc5;
  for (const e of M.events) h = Math.imul(h ^ ((Math.round(e.t * 100) * 31 + e.type.length * 7 + (e.pid || 0) * 13 + (e.team + 1)) | 0), 0x01000193);
  return ((h >>> 0) ^ (M.score[0] * 1000 + M.score[1])) >>> 0;
}
// servern: spela en kompisligamatch till slut
export function spelaKompis(hem, bort, seed) {
  const M = kompisMatch(hem, bort, seed);
  playAll(M);
  return { mal: M.score.slice(), kontroll: matchKontroll(M), handelser: M.events.length };
}

// DATORLAG i kompisligan (Carl 21 dec: «om man bara är två personer så blir resten datorlag … man kan skicka ut en
// inbjudan så kan man ta över befintliga lag i serien»). En påhittad klubb runt styrkan `niva` (snittet av de riktiga
// klubbarna), med namn ur spelets lagnamn för landet. Samma frö ger samma lag.
export function datorBild(seed, niva, nat = 'EN', skip = []) {
  const r = rng(seed >>> 0);
  const name = lagNamn(r, nat, 8, 8, 'en', skip).map((n) => stadaNamn(n)).find(Boolean) || 'Pixel Rovers';   // ett namn som får plats (högst 18 tecken)
  const c1 = r.pick(KIT_COLORS); let c2 = r.pick(KIT_COLORS); if (c2 === c1) c2 = KIT_COLORS[(KIT_COLORS.indexOf(c1) + 7) % KIT_COLORS.length];
  const formation = r.pick(FORMATION_IDS), tactic = r.pick(TACT), pattern = r.pick(PATTERNS), keeper = KEEPER_KITS[r.int(0, KEEPER_KITS.length - 1)];
  const crest = [r.int(0, CREST_FORMS - 1), r.int(0, CREST_SYMBOLS - 1)], arena = { lang: r.int(0, 3), kort: r.int(0, 3), ljus: r.int(0, 2), fans: r.int(500, 20000) };
  let lvl = niva, b = null;
  for (let f = 0; f < 5; f++) {
    const rr = rng(hash32(`${seed}|${f}`));
    const sq = makeSquad(rr, lvl, 0.8, { home: nat, div: 2, idBas: 1 }), xi = [];
    for (const sl of slots(formation)) xi.push(sq.filter((x) => !xi.includes(x) && x.pos === sl.pos).sort((x, y) => ovr(y) - ovr(x))[0] || sq.find((x) => !xi.includes(x)));
    const bank = sq.filter((p) => !xi.includes(p)).sort((x, y) => ovr(y) - ovr(x)).slice(0, 7);
    b = validera({ name, kit: { shirt: c1, shirt2: c2, shorts: c2, socks: c1, pattern }, keeperKit: keeper, crest, nat, formation, tactic, tackling: 'norm', div: 2, arena, players: [...xi, ...bank] });
    const fel = niva - bildStyrka(b, ovr); if (Math.abs(fel) < 1.5) break; lvl += fel;
  }
  return b;
}
// fröet för en ligamatch: ligans kod, säsong, omgång och match
export const ligaSeed = (liga, sasong, omg, i) => hash32(`${liga}|${sasong}|${omg}|${i}`);
// spelschemat: alla möter alla två gånger (hemma och borta); udda antal = en vilar varje omgång
export function ligaSchema(koder, seed) {
  const r = rng(seed), a = koder.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  if (a.length % 2) a.push(null);
  const n = a.length, omg = [];
  for (let k = 0; k < n - 1; k++) {
    const rd = [];
    for (let i = 0; i < n / 2; i++) { const h = a[i], w = a[n - 1 - i]; if (h && w) rd.push(k % 2 ? [w, h] : [h, w]); }
    omg.push(rd);
    a.splice(1, 0, a.pop());
  }
  return omg.concat(omg.map((rd) => rd.map(([h, w]) => [w, h])));
}
// tabellen ur spelade matcher [{hem, bort, mh, mb}]
export function ligaTabell(koder, matcher) {
  const T = Object.fromEntries(koder.map((k) => [k, { kod: k, p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0 }]));
  for (const m of matcher) {
    if (m.mh == null) continue;
    const H = T[m.hem], B = T[m.bort]; if (!H || !B) continue;
    H.p++; B.p++; H.gf += m.mh; H.ga += m.mb; B.gf += m.mb; B.ga += m.mh;
    if (m.mh > m.mb) { H.w++; B.l++; H.pts += 3; } else if (m.mh < m.mb) { B.w++; H.l++; B.pts += 3; } else { H.d++; B.d++; H.pts++; B.pts++; }
  }
  return Object.values(T).sort((a, b) => b.pts - a.pts || (b.gf - b.ga) - (a.gf - a.ga) || b.gf - a.gf || (a.kod < b.kod ? -1 : 1));
}
