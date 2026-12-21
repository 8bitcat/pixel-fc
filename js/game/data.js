// Spelets fasta data: divisionerna, de påhittade lagen och namnen. Inga riktiga klubbar eller spelare.
import { rng, clamp } from './rng.js';
import { pickNation, pickName } from './nationer.js';

// 0 = högst. Spelaren börjar i Byserien (4). `lvl` = ungefärlig förmåga hos lagen i serien.
// Biljetten planar ut i de högsta serierna (s2, 21 dec: förut 22/14/9) och supportrarna har ett mjukt tak per serie
// (`fansTak`): tillväxten avtar mot taket och ett överskott ebbar sakta ut. Annars växte kassan till tiotals miljoner.
export const DIVS = [
  { id: 'pixelligan', name: 'Pixelligan', lvl: 76, ticket: 12, prize: 9000, promo: 0, fansTak: 90000 },
  { id: 'riksettan', name: 'Riksettan', lvl: 64, ticket: 10, prize: 4200, promo: 60000, fansTak: 35000 },
  { id: 'regionen', name: 'Regionen', lvl: 53, ticket: 8, prize: 1800, promo: 25000, fansTak: 12000 },
  { id: 'distriktet', name: 'Distriktet', lvl: 43, ticket: 6, prize: 800, promo: 9000, fansTak: 4000 },
  { id: 'byserien', name: 'Byserien', lvl: 28, ticket: 4, prize: 350, promo: 3500, fansTak: 1500 },
];
export const TEAMS_PER_DIV = 8;
export const ROUNDS = (TEAMS_PER_DIV - 1) * 2;   // dubbelmöte = 14 omgångar
export const CUP_AFTER = [4, 8, 12];               // cupens kvartsfinal, semi och final spelas efter de här omgångarna

// Lagen: namn (samma på alla språk), dräkt och märke. 5 × 8 = 40, ett av lagen i Byserien byts mot spelarens klubb.
export const C = {
  red: 0xc23e3a, red2: 0xe8604c, white: 0xfff8ec, green: 0x4c8a36, green2: 0x86c04a, yellow: 0xf6d050, blue: 0x3d6cb8,
  sky: 0x5a90dc, navy: 0x284a88, purple: 0x7a4ca8, orange: 0xe8843c, brown: 0x96643c, black: 0x3a2c2e, maroon: 0x8c2636,
  teal: 0x3e9a8a, pink: 0xe88aa8, grey: 0x8a8278, gold: 0xd8a030,
};
const T = (name, shirt, shirt2, shorts, socks, pattern, crest) => ({ name, kit: { shirt, shirt2, shorts, socks, pattern }, crest });
export const TEAM_LIST = [
  // Pixelligan
  T('Kingsmeadow', C.white, C.navy, C.navy, C.white, 'plain', [0, 1]), T('Redhollow City', C.red, C.white, C.white, C.red, 'plain', [1, 2]),
  T('Bluewater Albion', C.sky, C.white, C.white, C.sky, 'halves', [2, 3]), T('Ironbridge', C.black, C.white, C.black, C.black, 'stripes', [0, 4]),
  T('Goldmoor United', C.gold, C.black, C.black, C.gold, 'plain', [1, 0]), T('Thornbury Athletic', C.maroon, C.sky, C.white, C.maroon, 'sash', [2, 5]),
  T('Silverlake', C.grey, C.navy, C.navy, C.grey, 'hoops', [0, 2]), T('Highgate Rangers', C.blue, C.white, C.white, C.blue, 'plain', [1, 1]),
  // Riksettan
  T('Oakhaven', C.green, C.white, C.white, C.green, 'hoops', [0, 2]), T('Copperfield', C.orange, C.black, C.black, C.orange, 'plain', [2, 0]),
  T('Stonebridge Town', C.white, C.red, C.red, C.white, 'sash', [1, 3]), T('Wolfstead', C.navy, C.gold, C.navy, C.gold, 'plain', [0, 5]),
  T('Ravensby', C.black, C.red, C.black, C.red, 'stripes', [2, 4]), T('Elmsworth', C.teal, C.white, C.white, C.teal, 'plain', [1, 2]),
  T('Saltmarsh', C.sky, C.navy, C.navy, C.sky, 'stripes', [0, 1]), T('Foxley Rovers', C.orange, C.white, C.white, C.orange, 'halves', [2, 3]),
  // Regionen
  T('Millbrook', C.blue, C.yellow, C.blue, C.yellow, 'plain', [1, 0]), T('Cloverdale', C.green2, C.white, C.green, C.white, 'stripes', [0, 2]),
  T('Hartwell', C.maroon, C.white, C.white, C.maroon, 'plain', [2, 5]), T('Pebbleford', C.grey, C.red, C.grey, C.red, 'hoops', [1, 4]),
  T('Birchwood', C.white, C.green, C.green, C.white, 'plain', [0, 2]), T('Ashcombe', C.purple, C.white, C.white, C.purple, 'plain', [2, 1]),
  T('Larkspur', C.yellow, C.blue, C.blue, C.yellow, 'sash', [1, 3]), T('Brookhurst', C.red2, C.black, C.black, C.red2, 'stripes', [0, 0]),
  // Distriktet
  T('Haystack United', C.yellow, C.green, C.green, C.yellow, 'hoops', [1, 5]), T('Turnip Town', C.purple, C.green2, C.white, C.purple, 'halves', [0, 2]),
  T('Duckpond Wanderers', C.sky, C.yellow, C.yellow, C.sky, 'plain', [2, 3]), T('Barnsworth', C.red, C.yellow, C.red, C.yellow, 'plain', [1, 1]),
  T('Applecross', C.green, C.red, C.white, C.green, 'sash', [0, 4]), T('Windmill FC', C.white, C.sky, C.sky, C.white, 'stripes', [2, 0]),
  T('Molehill Athletic', C.brown, C.yellow, C.brown, C.yellow, 'plain', [1, 2]), T('Puddlewick', C.teal, C.yellow, C.teal, C.yellow, 'hoops', [0, 5]),
  // Byserien
  T('Mudford Rovers', C.brown, C.white, C.white, C.brown, 'hoops', [1, 2]), T('Cowbell FC', C.black, C.white, C.white, C.black, 'halves', [0, 4]),
  T('Hayfield', C.yellow, C.brown, C.brown, C.yellow, 'plain', [2, 5]), T('Sheepwash', C.white, C.grey, C.grey, C.white, 'plain', [0, 3]),
  T('Gooseberry Green', C.green2, C.purple, C.green, C.purple, 'stripes', [1, 0]), T('Old Tractor', C.red, C.grey, C.grey, C.red, 'plain', [2, 1]),
  T('Henhouse Hotspur', C.orange, C.brown, C.brown, C.orange, 'sash', [0, 2]),
  // (den åttonde platsen i Byserien är spelarens klubb)
];
export const KEEPER_KITS = [
  { shirt: C.green2, shirt2: C.black, shorts: C.black, socks: C.green2, pattern: 'plain' },
  { shirt: C.yellow, shirt2: C.black, shorts: C.black, socks: C.yellow, pattern: 'plain' },
  { shirt: C.pink, shirt2: C.black, shorts: C.black, socks: C.pink, pattern: 'plain' },
  { shirt: C.grey, shirt2: C.black, shorts: C.black, socks: C.grey, pattern: 'plain' },
];
// spelarens klubb: dräkterna att välja mellan i början
export const MY_KITS = [
  { shirt: C.green, shirt2: C.white, shorts: C.white, socks: C.green, pattern: 'stripes' },
  { shirt: C.red, shirt2: C.white, shorts: C.white, socks: C.red, pattern: 'plain' },
  { shirt: C.blue, shirt2: C.yellow, shorts: C.yellow, socks: C.blue, pattern: 'plain' },
  { shirt: C.yellow, shirt2: C.black, shorts: C.black, socks: C.yellow, pattern: 'hoops' },
  { shirt: C.white, shirt2: C.black, shorts: C.black, socks: C.white, pattern: 'plain' },
  { shirt: C.purple, shirt2: C.white, shorts: C.white, socks: C.purple, pattern: 'halves' },
];
export const MY_NAMES = ['Meadow FC', 'Pixel FC', 'Village United', 'Barnyard FC', 'Clover Rovers', 'Hedgehog FC'];
// tröjans mönster att välja mellan (ritas i js/art/spelare.js och i klubbmärket i js/art/ui.js)
export const PATTERNS = ['plain', 'stripes', 'tunna', 'hoops', 'band', 'halves', 'kvartar', 'sash', 'mittrand', 'v', 'axlar'];
// färgerna att välja mellan för egen dräkt
export const KIT_COLORS = [C.red, C.red2, C.maroon, C.orange, C.gold, C.yellow, C.green2, C.green, C.teal, C.sky, C.blue, C.navy, C.purple, C.pink, C.brown, C.grey, C.black, C.white];
// klubbmärkets former och symboler (antalet ska stämma med FORM och SYMBOL i js/art/ui.js)
export const CREST_FORMS = 6, CREST_SYMBOLS = 24;
// en egen dräkt av två färger och ett mönster: byxorna i andra färgen, strumporna i första
export const makeKit = (shirt, shirt2, pattern) => ({ shirt, shirt2, shorts: shirt2, socks: shirt, pattern });

// Namnen: påhittade och blandade från många länder, så att de fungerar på alla språk.
export const FIRST = ['Alex', 'Ben', 'Carlo', 'Dani', 'Emil', 'Felix', 'Gus', 'Hugo', 'Ivo', 'Jonas', 'Kai', 'Leo', 'Milo', 'Nico',
  'Oskar', 'Pablo', 'Rafa', 'Sami', 'Theo', 'Ugo', 'Viktor', 'Wim', 'Yannick', 'Zeke', 'Aron', 'Bruno', 'Cas', 'Dario',
  'Elio', 'Finn', 'Goran', 'Hamza', 'Ilan', 'Jesse', 'Kofi', 'Lars', 'Mats', 'Noah', 'Otto', 'Pim', 'Quinn', 'Rolf',
  'Sven', 'Tobi', 'Vasco', 'Willem', 'Yusuf', 'Ziggy', 'Arvid', 'Bosse', 'Diego', 'Enzo', 'Filip', 'Ibra', 'Juno',
  'Kenji', 'Luca', 'Mika', 'Nils', 'Omar', 'Pelle', 'Remy', 'Sol', 'Tariq', 'Uwe', 'Valle', 'Abel', 'Teo', 'Jori'];
export const LAST = ['Applebaum', 'Brookes', 'Kvarn', 'Dahlberg', 'Eriksund', 'Fernhill', 'Grönvik', 'Hollander', 'Ivarsby',
  'Jansky', 'Kettle', 'Lindqvast', 'Moberly', 'Nordholm', 'Oakley', 'Pettersby', 'Quarry', 'Rosendal', 'Stenberga',
  'Thornquist', 'Ulfsby', 'Vargås', 'Whitlock', 'Yarrow', 'Zandvoort', 'Almgren', 'Barley', 'Copperton', 'Dunmore',
  'Engstrand', 'Fallow', 'Gatwood', 'Hedlund', 'Ingram', 'Juniper', 'Kornby', 'Lerwick', 'Mossberg', 'Nettle',
  'Orchard', 'Pebbles', 'Ridley', 'Sandoval', 'Tallberg', 'Underhill', 'Valdez', 'Weston', 'Åkerman', 'Brambles',
  'Cordova', 'Drummond', 'Ekholm', 'Fjällby', 'Granger', 'Hayward', 'Kowal', 'Lundby', 'Marlowe', 'Novak', 'Okafor',
  'Pirelli', 'Rask', 'Silva-Berg', 'Tamura', 'Udeh', 'Viklund', 'Wexler', 'Yilmaz', 'Zorić', 'Moreau', 'Haddad'];

export const POS = ['GK', 'DF', 'MF', 'FW'];
// hur bra en spelare fungerar på en annan plats än sin egen: 1 = egen plats, grannplats (B↔M, M↔A) 0,85,
// två steg bort (B↔A) 0,7, utespelare i mål eller målvakt ute 0,4. Gäller alla förmågor i matchen.
export function posFit(nat, slot) {
  if (!nat || !slot || nat === slot) return 1;
  if (nat === 'GK' || slot === 'GK') return 0.4;
  return Math.abs(POS.indexOf(nat) - POS.indexOf(slot)) === 1 ? 0.85 : 0.7;
}
// formationer: rader bakifrån (försvar, mittfält, anfall). Positionerna (x 0–1 över planen, y 0–1 från eget mål)
export const FORMATIONS = {
  '4-4-2': [4, 4, 2], '4-3-3': [4, 3, 3], '3-5-2': [3, 5, 2], '5-3-2': [5, 3, 2], '4-5-1': [4, 5, 1],
};
export const FORMATION_IDS = Object.keys(FORMATIONS);
// grundpositionerna för en formation: [{pos, x, y}] (11 st, keepern först)
export function slots(fid) {
  const [d, m, f] = FORMATIONS[fid] || FORMATIONS['4-4-2'];
  const out = [{ pos: 'GK', x: 0.5, y: 0.04 }];
  const row = (n, y, pos) => { for (let i = 0; i < n; i++) out.push({ pos, x: n === 1 ? 0.5 : 0.14 + (0.72 * i) / (n - 1), y }); };
  row(d, 0.2, 'DF'); row(m, 0.42, 'MF'); row(f, 0.62, 'FW');
  return out;
}

// förmågan i en siffra, viktad efter position
export function ovr(p) {
  const a = p.att, d = p.def, s = p.pas, v = p.spd, g = p.gk;
  switch (p.pos) {
    case 'GK': return Math.round(g * 0.8 + d * 0.1 + s * 0.1);
    case 'DF': return Math.round(d * 0.5 + v * 0.2 + s * 0.2 + a * 0.1);
    case 'MF': return Math.round(s * 0.45 + a * 0.2 + d * 0.15 + v * 0.2);
    default: return Math.round(a * 0.55 + v * 0.25 + s * 0.2);
  }
}
// betyget på en viss plats i laget, med avdraget för fel plats
export const ovrAt = (p, slot) => Math.round(ovr({ ...p, pos: slot }) * posFit(p.pos, slot));
// värde och lön växer med serien (s2): över betyg 40 tillkommer en faktor, så att en spelare för Pixelligan
// (betyg 90) kostar ca 18 gånger mer än förut och får ca 7 gånger högre lön. Byseriens spelare kostar som förut.
const topp = (o, k) => 1 + Math.pow(Math.max(0, o - 40), 2) / k;
export const value = (p) => { const o = Math.max(10, ovr(p)); return Math.round((Math.pow(o / 10, 4) * 4 * topp(o, 140) * (p.age < 24 ? 1.35 : p.age > 30 ? 0.65 : 1) * (p.gold ? 1.5 : 1)) / 5) * 5; };
// lönen efter en kontraktsförlängning (p.lonx, s7) och halva lönen för en inlånad spelare (p.lan): resten betalar laget som lånar ut
export const wage = (p) => { const o = Math.max(10, ovr(p)); return Math.max(5, Math.round(Math.pow(o, 1.9) / 40 * topp(o, 400) * (p.lonx || 1) * (p.lan ? 0.5 : 1))); };

let pid = 0;
export const setPid = (n) => { pid = Math.max(pid, n | 0); };
export const nextPid = () => ++pid;
// en ny spelare runt förmågan `lvl` på position `pos`
export function makePlayer(r, pos, lvl, opt = {}) {
  const age = opt.age ?? r.int(18, 33);
  const base = clamp(lvl + r.norm() * 6, 8, 95);
  const at = (main) => Math.round(clamp(base + (main ? 6 : -10) + r.norm() * 8, 5, 99));
  const nat = opt.nat || pickNation(r, opt.home || 'EN', opt.div ?? 4);
  const nm = pickName(r, nat);
  const p = {
    id: opt.id ?? nextPid(), fn: nm.fn || r.pick(FIRST), ln: nm.ln || r.pick(LAST), nat, pos, age,
    att: at(pos === 'FW'), def: at(pos === 'DF'), pas: at(pos === 'MF'), spd: at(pos !== 'GK'),
    gk: pos === 'GK' ? Math.round(clamp(base + 8 + r.norm() * 6, 10, 99)) : r.int(5, 20),
    pot: Math.round(clamp(base + (age < 23 ? r.int(6, 22) : age < 27 ? r.int(0, 8) : 0), 10, 99)),
    form: 0, fit: 1, xp: 0, goals: 0, apps: 0, caps: 0, gold: false,
    look: { skin: r.int(0, 4), hair: r.int(0, 7), hairCol: r.int(0, 5), beard: r.chance(0.2) ? 1 : 0 },
  };
  if (opt.gold) { p.gold = true; for (const k of ['att', 'def', 'pas', 'spd']) p[k] = clamp(p[k] + 10, 5, 99); if (pos === 'GK') p.gk = clamp(p.gk + 10, 5, 99); p.pot = clamp(p.pot + 10, 10, 99); }
  if (p.look.hairCol === 5 && age < 30) p.look.hairCol = 1;   // grått hår bara för de äldre
  return p;
}
// en hel trupp: 2 GK, 6 DF, 6 MF, 4 FW (18 spelare)
export function makeSquad(r, lvl, spread = 1, opt = {}) {
  const out = [];
  // opt.idBas: fasta id:n (datorlagens trupp, sim.aiSquad) i stället för nästa lediga id, så att samma spelare har samma id
  const add = (pos, n) => { for (let i = 0; i < n; i++) out.push(makePlayer(r, pos, lvl + r.norm() * 3 * spread, { home: opt.home, div: opt.div, id: opt.idBas != null ? opt.idBas + out.length : undefined })); };
  add('GK', 2); add('DF', 6); add('MF', 6); add('FW', 4);
  return out;
}
export const fullName = (p) => `${p.fn} ${p.ln}`;
export const shortName = (p) => `${p.fn[0]}. ${p.ln}`;
export { rng };
