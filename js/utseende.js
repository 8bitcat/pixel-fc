// UTSEENDET (apprapporten p9 och p8): särskilda dräkter, bollar och arenateman. Rent kosmetiskt: inget här påverkar
// matchmotorn, resultat, pengar eller spelarnas förmågor. Dräkterna sparas som klubbens vanliga dräkt (S.club.kit med ett
// eget mönster), bollen och temat är ett val på telefonen (pixelfc.utseende) som bara gäller när paketet är köpt.
// Paketen: Dräktpaketet (drakter), Bollpaketet (bollar) och Arenateman (arenor) i kop.js. Månadens dräkt kommer från
// klubbpasset (js/pass.js, L.drakter).
import { owns } from './kop.js';
import { makeKit } from './game/data.js';

// fyra dräkter i Dräktpaketet: mönstren ritas i js/art/spelare.js (monster) och i märket (js/art/ui.js)
export const DRAKTPAKET = [
  { id: 'stjarna', namn: ['Guldstjärnan', 'Gold Star'], c1: 0xd8a030, c2: 0x284a88 },
  { id: 'rutor', namn: ['Schackrutor', 'Checkers'], c1: 0xc23e3a, c2: 0xfff8ec },
  { id: 'blixt', namn: ['Blixten', 'Lightning'], c1: 0x284a88, c2: 0xf6d050 },
  { id: 'retro', namn: ['Retro', 'Retro'], c1: 0x8c2636, c2: 0xfff8ec },
].map((d) => ({ ...d, kit: makeKit(d.c1, d.c2, d.id) }));
export const PAKET_MONSTER = DRAKTPAKET.map((d) => d.id);
// månadens dräkt i klubbpasset: sneda ränder i månadens färger (januari … december)
const MANAD_FARG = [[0x284a88, 0xfff8ec], [0xe88aa8, 0x8c2636], [0x86c04a, 0x386c2e], [0xf6d050, 0x4c8a36], [0x5a90dc, 0xfff8ec], [0xe8843c, 0xfff8ec],
  [0x3e9a8a, 0xf6d050], [0xc23e3a, 0xf6d050], [0x96643c, 0xe8843c], [0xe8843c, 0x3a2c2e], [0x7a4ca8, 0xa8b0bc], [0xc23e3a, 0xfff8ec]];
export const manadFarg = (man) => MANAD_FARG[((+String(man).slice(5) || 1) - 1 + 12) % 12];
export const manadKit = (man) => { const [a, b] = manadFarg(man); return makeKit(a, b, 'manad'); };
// månadens namn på spelarens språk («december 2026»)
export function manadNamn(man, lok = 'en-US') {
  const [y, m] = String(man).split('-').map(Number);
  try { return new Date(y, (m || 1) - 1, 15).toLocaleDateString(lok, { month: 'long', year: 'numeric' }); } catch { return man; }
}

export const BOLLAR = [
  { id: 'std', namn: ['Vanliga bollen', 'Classic ball'] },
  { id: 'guld', namn: ['Guldbollen', 'Gold ball'] },
  { id: 'lader', namn: ['Läderbollen', 'Leather ball'] },
  { id: 'regnbage', namn: ['Regnbågsbollen', 'Rainbow ball'] },
];
export const TEMAN = [
  { id: 'std', namn: ['Vanlig', 'Classic'] },
  { id: 'vinter', namn: ['Vinter', 'Winter'] },
  { id: 'kvall', namn: ['Kvällsmatch', 'Night game'] },
  { id: 'host', namn: ['Höst', 'Autumn'] },
];

const KEY = 'pixelfc.utseende';
const las = () => { try { const x = JSON.parse(localStorage.getItem(KEY) || '{}'); return { boll: x.boll || 'std', tema: x.tema || 'std' }; } catch { return { boll: 'std', tema: 'std' }; } };
const U = las();
// det som visas: bara det köpta (efter «Återställ köp» kommer valet tillbaka av sig själv)
export const valdBoll = () => (U.boll !== 'std' && owns('bollar') && BOLLAR.some((b) => b.id === U.boll) ? U.boll : 'std');
export const valtTema = () => (U.tema !== 'std' && owns('arenor') && TEMAN.some((b) => b.id === U.tema) ? U.tema : 'std');
export function valj(typ, id) { if (typ !== 'boll' && typ !== 'tema') return; U[typ] = id; try { localStorage.setItem(KEY, JSON.stringify(U)); } catch { /* ingen lagring */ } }
export const sparat = () => ({ ...U });
