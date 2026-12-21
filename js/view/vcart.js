// VÄRLDSCUPENS POKAL, ritad i kod i Drömgården-stilen (apprapporten s9): en guldpokal som håller upp jordklotet,
// med två gröna band på foten. Ljuset kommer uppifrån vänster (Mat lägger ljus och skugga), konturen är sel-out.
//   ikonen 'vcpokal' (16 × 16) läggs till i PFA.ikon, så att icon('vcpokal') fungerar som spelets egna ikoner
//   storPokal() = 26 × 34 bildpunkter till ceremonierna
const A = () => window.ARK;
const U = () => window.PFA?._;
let cache = null;

function toner() {
  const PAL = A().PAL;
  return { GU: PAL.gul, BL: PAL.vatten, GR: [0xb4e070, 0x74b848, 0x4c8a36, 0x386c2e], MA: [0x7ad0a0, 0x3e9a6a, 0x2a7050, 0x1e4c3a] };
}
// ikonen 16 × 16: klot 6 × 6 överst, två armar, smal fot, grönt band och sockel
function ikon(M) {
  const T = toner(), g = M.mat(T.GU), b = M.mat(T.BL), gr = M.mat(T.GR), ma = M.mat(T.MA);
  M.ellips(8, 4, 3, 3, b);
  M.px(7, 3, gr); M.px(8, 3, gr); M.px(6, 4, gr); M.px(9, 5, gr); M.px(10, 4, gr);
  M.px(6, 2, b, 0); M.px(7, 2, b, 0);
  M.spann(0, 0, [[7, 4, 5], [8, 5, 6], [9, 6, 6], [7, 11, 12], [8, 10, 11], [9, 10, 10]], g);
  M.rect(7, 8, 2, 4, g); M.px(7, 8, g, 0);
  M.rect(6, 11, 4, 1, ma);
  M.rect(5, 12, 6, 2, g); M.rect(5, 13, 6, 1, g, 2);
  M.rect(4, 14, 8, 1, ma);
}
// den stora pokalen 26 × 34
function stor(M) {
  const T = toner(), g = M.mat(T.GU), b = M.mat(T.BL), gr = M.mat(T.GR), ma = M.mat(T.MA);
  // jordklotet med kontinenter och ett blänk uppe till vänster
  M.ellips(13, 8, 7, 7, b);
  M.spann(0, 0, [[3, 10, 13], [4, 9, 14], [5, 10, 12], [6, 11, 11], [8, 15, 17], [9, 14, 18], [10, 15, 17], [11, 16, 16], [10, 8, 9], [11, 7, 10], [12, 8, 9]], gr);
  M.spann(0, 0, [[3, 8, 9], [4, 7, 7], [5, 7, 7]], b, 0);
  // armarna som håller klotet: två guldband som vrider sig ner mot foten
  M.spann(0, 0, [[12, 4, 5], [13, 4, 6], [14, 5, 7], [15, 6, 8], [16, 7, 9], [17, 8, 10], [12, 21, 22], [13, 20, 22], [14, 19, 21], [15, 18, 20], [16, 17, 19], [17, 16, 18]], g);
  // midjan och kroppen
  M.spann(0, 0, [[18, 9, 17], [19, 10, 16], [20, 10, 16], [21, 11, 15], [22, 11, 15], [23, 10, 16]], g);
  M.spann(0, 0, [[18, 10, 11], [19, 11, 11], [20, 11, 11]], g, 0);
  // gröna band och sockeln
  M.rect(9, 24, 9, 2, ma); M.rect(9, 26, 9, 1, g); M.rect(8, 27, 11, 2, ma);
  M.rect(7, 29, 13, 3, g); M.rect(7, 31, 13, 1, g, 2); M.rect(6, 32, 15, 1, g, 3);
}

// lägger till ikonen i PFA.ikon (en gång). Okända namn går vidare till spelets egna ikoner.
export function ikoner() {
  const PFA = window.PFA; if (!PFA?.ikon || !U() || PFA._vcIkon) return;
  PFA._vcIkon = true;
  const orig = PFA.ikon;
  PFA.ikon = (namn) => (namn === 'vcpokal' ? (cache ||= (() => { const M = U().Mat(16, 16); ikon(M); return M.canvas(); })()) : orig(namn));
  PFA.IKONER = [...(PFA.IKONER || []), 'vcpokal'];
}
let storC = null;
export function storPokal() {
  if (storC) return storC;
  if (!U()) { const c = document.createElement('canvas'); c.width = 26; c.height = 34; return c; }
  const M = U().Mat(26, 34); stor(M); storC = M.canvas();
  return storC;
}
// den lilla pokalen i pokalskåpet på ängen (pokalart.liten, typ 'v'): klot 3 × 2 på en guldfot, 5 × 6
export function liten(P, x, yBot) {
  const PAL = A().PAL, GU = PAL.gul, BL = PAL.vatten;
  P.rect(x + 1, yBot - 5, 3, 1, BL[1]); P.px(x + 1, yBot - 5, BL[0]);
  P.rect(x + 1, yBot - 4, 3, 1, BL[2]); P.px(x + 2, yBot - 4, 0x74b848);
  P.px(x + 2, yBot - 3, GU[1]); P.rect(x + 1, yBot - 2, 3, 1, 0x3e9a6a);
  P.rect(x, yBot - 1, 5, 1, GU[1]); P.px(x + 4, yBot - 1, GU[3]);
}
