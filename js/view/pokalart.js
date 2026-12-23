// SÄSONGSDELARNAS GRAFIK, ritad i kod i Drömgården-stilen (1 bildpunkt = 2×2 skärmpixlar, ljus uppifrån vänster,
// sel-out-kontur, varma toner): målblocket (s1) och fler ikoner. Ikonerna läggs till i PFA.ikon, så att icon('mal')
// fungerar som spelets egna ikoner. Använder Mat ur js/art/spelare.js (PFA._).
import { liten as vcLiten } from './vcart.js';   // världscupens pokal (s9)
const A = () => window.ARK;
const P0 = () => window.PFA;
const U = () => window.PFA?._;
const CACHE = new Map();
const memo = (k, f) => { let v = CACHE.get(k); if (!v) { v = f(); CACHE.set(k, v); } return v; };

// tonerna (samma som ikonerna i js/art/ui.js)
const ton = () => {
  const PAL = A().PAL;
  return {
    GU: PAL.gul, TR: [PAL.tra[0], PAL.tra[1], PAL.tra[3], PAL.tra[4]], PA: [PAL.papper[0], PAL.papper[1], PAL.papper[3], PAL.papper[4]],
    JA: [0xf4f4f0, 0xb4bcd2, 0x767ea0, 0x4a4c70], GR: [0xd2ec78, 0x78be4a, 0x3f8e48, 0x27604a], RO: PAL.rod, MO: 0x3c3242,
  };
};

// pokalens kropp i en Mat: kopp med öron, fot och sockel (gemensam för guld- och silverpokalen och cuppokalen)
function pokalForm(M, met, sockel, band) {
  M.rect(4, 2, 8, 5, met); M.rect(5, 7, 6, 1, met); M.rect(6, 8, 4, 1, met); M.rect(7, 9, 2, 2, met, 2); M.rect(5, 11, 6, 1, met);
  M.spann(0, 0, [[3, 2, 3], [4, 2, 2], [5, 2, 3], [6, 3, 3], [3, 12, 13], [4, 13, 13], [5, 12, 13], [6, 12, 12]], met);
  M.px(5, 3, met, 0); M.px(5, 4, met, 0); M.px(6, 3, met, 0);
  M.rect(4, 12, 8, 2, sockel); M.rect(4, 13, 8, 1, sockel, 2);
  if (band) { M.rect(4, 5, 8, 1, band); M.px(7, 6, band); M.px(8, 6, band, 2); }
}
// ---------- ikonerna 16 × 16 ----------
const IK = {
  // uppflyttningen: en silverpokal
  silverpokal(M) { const T = ton(); pokalForm(M, M.mat(T.JA), M.mat(T.TR)); },
  // cupen: guldpokal med stora öron och ett rött band
  cuppokal(M) {
    const T = ton(), g = M.mat(T.GU), r = M.mat([T.RO[1], T.RO[1], T.RO[2], T.RO[3]]);
    pokalForm(M, g, M.mat(T.TR), r);
    M.spann(0, 0, [[2, 1, 3], [3, 0, 1], [4, 0, 0], [5, 0, 1], [6, 1, 2], [2, 12, 14], [3, 14, 15], [4, 15, 15], [5, 14, 15], [6, 13, 14]], g);
  },
  // pokalskåpet: ett glasskåp av trä med tre hyllor
  pokalskap(M) {
    const T = ton(), t = M.mat(T.TR), b = M.mat(0x56321e), g = M.mat(T.GU), j = M.mat(T.JA), gl = M.mat(0xa8e4f0);
    M.rect(2, 1, 12, 2, t); M.rect(3, 3, 10, 11, t); M.rect(2, 14, 12, 1, t, 2); M.rect(3, 15, 2, 1, t, 3); M.rect(11, 15, 2, 1, t, 3);
    M.rect(4, 4, 8, 9, b, 1);
    for (const y of [7, 10]) M.rect(4, y, 8, 1, t, 1);
    M.rect(5, 5, 2, 2, g); M.rect(9, 5, 2, 2, j); M.rect(5, 8, 2, 2, j); M.rect(9, 8, 2, 2, g); M.rect(6, 11, 4, 2, g);
    M.px(5, 4, gl, 0); M.px(4, 5, gl, 0); M.px(10, 9, gl, 0); M.px(11, 8, gl, 0);
  },
  // målblocket: ett skrivblock på en träskiva med klämma och tre rader, två avbockade
  mal(M) {
    const T = ton(), t = M.mat(T.TR), p = M.mat(T.PA), j = M.mat(T.JA), g = M.mat(T.GR), m = M.mat(0x8a6a4a);
    M.rect(2, 2, 12, 14, t); M.rect(2, 15, 12, 1, t, 2);
    M.rect(4, 4, 8, 10, p); M.rect(11, 5, 1, 9, p, 2); M.rect(4, 13, 8, 1, p, 2);
    M.rect(6, 1, 4, 3, j); M.rect(7, 1, 2, 1, j, 0); M.rect(6, 3, 4, 1, j, 2);
    for (const [y, klar] of [[5, 1], [8, 1], [11, 0]]) {
      if (klar) { M.px(5, y + 1, g); M.px(6, y + 2, g); M.px(7, y + 1, g); M.px(8, y, g, 0); }
      else M.rect(5, y + 1, 2, 2, m, 1);
      M.rect(9, y + 1, 2, 1, m, 1);
    }
  },
};
// ---------- pokalskåpet på klubbskärmen: 22 × 30 bildpunkter (+1 runt om för konturen) ----------
// typer = pokalernas typer i ordning ('t' serieseger, 'u' uppflyttning, 'c' cupen); de senaste 12 står på hyllorna,
// fyra per hylla (två per glasdörr), från översta hyllan och vänster.
const SKAP_W = 22, SKAP_H = 30;
export const SKAP = { w: SKAP_W + 2, h: SKAP_H + 2 };   // med konturens kant
function liten(P, x, yBot, typ) {
  const PAL = A().PAL, GU = PAL.gul, JA = ton().JA, RO = PAL.rod;
  const M = typ === 'u' ? JA : GU;
  if (typ === 'v') { vcLiten(P, x, yBot); return; }   // världscupen (s9), lika bred som cupen
  if (typ === 'c') {
    // cuppokalen: bredare kopp med röda band, öron och fot (5 × 6)
    P.rect(x, yBot - 5, 5, 1, M[0]); P.rect(x, yBot - 4, 5, 1, M[1]); P.px(x + 4, yBot - 4, M[2]);
    P.rect(x + 1, yBot - 3, 3, 1, RO[1]); P.px(x + 3, yBot - 3, RO[2]);
    P.px(x + 2, yBot - 2, M[2]); P.rect(x + 1, yBot - 1, 3, 1, M[1]); P.px(x + 3, yBot - 1, M[3]);
    return;
  }
  // serieseger (guld) och uppflyttning (silver): 3 × 5
  P.rect(x, yBot - 4, 3, 1, M[0]); P.px(x + 2, yBot - 4, M[1]);
  P.rect(x, yBot - 3, 3, 1, M[1]); P.px(x + 2, yBot - 3, M[2]);
  P.px(x + 1, yBot - 2, M[2]);
  P.rect(x, yBot - 1, 3, 1, M[1]); P.px(x + 2, yBot - 1, M[3]);
}
export const skap = (typer = []) => memo('skap|' + typer.join(''), () => {
  const { Pix, PAL, mix } = A(), T = PAL.tra, P = Pix(SKAP_W + 2, SKAP_H + 2), gl = PAL.vatten[0];
  // en bildpunkts kant runt skåpet, så att konturen får plats
  const Q = { rect: (x, y, w, h, c, al) => P.rect(x + 1, y + 1, w, h, c, al), px: (x, y, c, al) => P.px(x + 1, y + 1, c, al) };
  // krönet med en mässingsskylt
  Q.rect(0, 0, SKAP_W, 3, T[1]); Q.rect(0, 0, SKAP_W, 1, T[0]); Q.rect(1, 2, SKAP_W - 2, 1, T[2]);
  Q.rect(8, 1, 6, 1, PAL.gul[1]); Q.px(8, 1, PAL.gul[0]); Q.px(13, 1, PAL.gul[2]);
  // stommen: ljus vänstersida, mörk högersida
  Q.rect(1, 3, SKAP_W - 2, 24, T[2]); Q.rect(1, 3, 1, 24, T[1]); Q.rect(SKAP_W - 2, 3, 1, 24, T[3]);
  // insidan: mörk bakvägg, tre fack
  Q.rect(3, 4, 16, 21, T[4]); Q.rect(3, 4, 16, 1, mix(T[4], 0x000000, 0.2));
  const hyllor = [11, 18, 25];
  for (const y of hyllor.slice(0, 2)) { Q.rect(3, y, 16, 1, T[1]); Q.rect(3, y - 1, 16, 1, mix(T[4], T[3], 0.5)); }
  // pokalerna: fyra per hylla (x 4, 7 | 12, 15), cupen är bredare och tar två platser
  // en cup tar två platser i samma glasdörr (börjar den på dörrens högra plats flyttas den till nästa dörr)
  let i = 0;
  for (const typ of typer.slice(-12)) {
    if ((typ === 'c' || typ === 'v') && i % 2) i++;
    const hylla = Math.floor(i / 4); if (hylla > 2) break;
    liten(Q, [4, 7, 12, 15][i % 4], hyllor[hylla], typ);
    i += typ === 'c' || typ === 'v' ? 2 : 1;
  }
  // mittposten mellan glasdörrarna och glasets blänk (snett, uppifrån vänster)
  Q.rect(10, 4, 2, 21, T[2]); Q.rect(10, 4, 1, 21, T[1]);
  for (const [x0, y0] of [[4, 6], [13, 6], [5, 15], [14, 15]]) for (let k = 0; k < 4; k++) Q.px(x0 + k, y0 + 3 - k, gl, 0.55);
  Q.px(17, 22, gl, 0.5); Q.px(8, 22, gl, 0.5);
  // nyckelhål och sockeln med fötter
  Q.px(9, 15, PAL.gul[1]); Q.px(12, 15, PAL.gul[1]);
  Q.rect(1, 26, SKAP_W - 2, 2, T[1]); Q.rect(1, 26, SKAP_W - 2, 1, T[0]); Q.rect(1, 27, SKAP_W - 2, 1, T[2]);
  Q.rect(2, 28, 3, 2, T[3]); Q.rect(SKAP_W - 5, 28, 3, 2, T[3]);
  P.kontur();
  return P.canvas();
});

let lagd = false;
// lägger till ikonerna i PFA.ikon (en gång). Okända namn ger fortfarande spelets reserv (bollen).
export function ikoner() {
  const PFA = P0(); if (lagd || !PFA?.ikon || !U()) return;
  lagd = true;
  const orig = PFA.ikon;
  PFA.ikon = (namn) => (IK[namn] ? memo('ik|' + namn, () => { const M = U().Mat(16, 16); IK[namn](M); return M.canvas(); }) : orig(namn));
  PFA.IKONER = [...(PFA.IKONER || []), ...Object.keys(IK)];
}
export const IKON_NAMN = IK;
