// TRANSFERMARKNADENS IKONER (s7), ritade i kod i Drömgården-stilen (16 × 16, 1 bildpunkt = 2×2 skärmpixlar, ljus
// uppifrån vänster, sel-out-kontur, varma toner): kontraktet och lånet. Läggs till i PFA.ikon som pokalart.js gör.
const A = () => window.ARK;
const P0 = () => window.PFA;
const U = () => window.PFA?._;
const CACHE = new Map();
const memo = (k, f) => { let v = CACHE.get(k); if (!v) { v = f(); CACHE.set(k, v); } return v; };

const IK = {
  // kontraktet: ett papper med text och namnteckning, ett rött sigill och en penna snett över
  kontrakt(M) {
    const PAL = A().PAL, pa = M.mat([PAL.papper[0], PAL.papper[1], PAL.papper[3], PAL.papper[4]]), ink = M.mat(0x6a4a3a);
    const ro = M.mat(PAL.rod), pe = M.mat([0x7aa8e8, 0x3d6cb8, 0x284a88, 0x1c3460]), gu = M.mat(PAL.gul);
    M.rect(2, 1, 10, 14, pa); M.rect(11, 2, 1, 13, pa, 2); M.rect(2, 14, 10, 1, pa, 2);
    M.px(11, 1, pa, 2);                                         // vikt hörn
    for (const [y, w] of [[3, 7], [5, 6], [7, 7]]) M.rect(3, y, w, 1, ink, 1);
    M.spann(0, 0, [[11, 3, 3], [10, 4, 4], [11, 5, 5], [10, 6, 6], [11, 7, 7]], ink, 1);   // namnteckningen
    M.ellips(10, 12, 2, 2, ro); M.px(9, 11, ro, 0); M.px(10, 12, ro, 2);
    M.linje(14, 1, 8, 9, pe, 1, 1); M.linje(15, 2, 9, 10, pe, 1, 1, 2); M.px(7, 10, gu, 1); M.px(14, 1, pe, 0);
  },
  // lånet: två pilar åt var sitt håll (en spelare ut, och tillbaka)
  lan(M) {
    const PAL = A().PAL, g = M.mat([0xd2ec78, 0x78be4a, 0x3f8e48, 0x27604a]), o = M.mat(PAL.gul);
    M.rect(1, 3, 9, 3, g); M.spann(0, 0, [[1, 10, 10], [2, 10, 11], [3, 10, 12], [4, 10, 13], [5, 10, 12], [6, 10, 11], [7, 10, 10]], g);
    M.rect(6, 10, 9, 3, o); M.spann(0, 0, [[8, 5, 5], [9, 4, 5], [10, 3, 5], [11, 2, 5], [12, 3, 5], [13, 4, 5], [14, 5, 5]], o);
  },
};

let lagd = false;
// lägger till ikonerna i PFA.ikon (en gång). Okända namn går vidare till spelets egna ikoner.
export function ikoner() {
  const PFA = P0(); if (lagd || !PFA?.ikon || !U()) return;
  lagd = true;
  const orig = PFA.ikon;
  PFA.ikon = (namn) => (IK[namn] ? memo('ik|' + namn, () => { const M = U().Mat(16, 16); IK[namn](M); return M.canvas(); }) : orig(namn));
  PFA.IKONER = [...(PFA.IKONER || []), ...Object.keys(IK)];
}
