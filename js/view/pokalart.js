// SÄSONGSDELARNAS GRAFIK, ritad i kod i Drömgården-stilen (1 bildpunkt = 2×2 skärmpixlar, ljus uppifrån vänster,
// sel-out-kontur, varma toner): målblocket (s1) och fler ikoner. Ikonerna läggs till i PFA.ikon, så att icon('mal')
// fungerar som spelets egna ikoner. Använder Mat ur js/art/spelare.js (PFA._).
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
    JA: [0xe8ecf4, 0xb4bccc, 0x7c8698, 0x565e70], GR: [0xb4e070, 0x74b848, 0x4c8a36, 0x386c2e], RO: PAL.rod, MO: 0x3c3242,
  };
};

// ---------- ikonerna 16 × 16 ----------
const IK = {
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
