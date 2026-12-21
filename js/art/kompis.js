/* kompis.js – Pixel FC: kompispaketets ikoner i Drömgården-stilen (16 × 16, sel-out-kontur, ljus uppifrån vänster).
   Lägger till namnen i PFA.ikon utan att röra ui.js: kompis (två spelare i olika tröjor), liga (pokal med en vänskapsring)
   och kod (en lapp med fyra tecken). */
(function(){
'use strict';
const A = window.ARK, PAL = A.PAL, PFA = window.PFA, U = PFA._, Mat = U.Mat, memo = U.memo;
const HY = PAL.hud[1], HY2 = PAL.hud[3], HAR = [0x9c6a3c, 0x7c4a2a, 0x5e3a20, 0x3c2416];
const IK = {
  // två kompisar axel mot axel: röd och blå tröja, en arm om axeln
  kompis(M){
    const r = M.mat(PAL.rod.slice(1)), b = M.mat(PAL.bla.slice(1)), h = M.mat(HY), h2 = M.mat(HY2), hr = M.mat(HAR), hr2 = M.mat([0xf6d050, 0xd8a030, 0xa87020, 0x7c5020]);
    M.ellips(4.5, 4.5, 2.5, 2.5, h); M.rect(2, 2, 5, 2, hr); M.px(2, 4, hr);
    M.ellips(11.5, 4.5, 2.5, 2.5, h2); M.rect(9, 2, 5, 2, hr2); M.px(13, 4, hr2);
    M.rect(1, 8, 7, 7, r); M.rect(0, 9, 1, 4, r); M.rect(8, 8, 7, 7, b); M.rect(15, 9, 1, 4, b);
    M.rect(6, 8, 4, 2, r, 1); M.px(4, 9, M.mat(0xfff8ec)); M.px(11, 9, M.mat(0xfff8ec));
    M.rect(1, 14, 14, 1, r, 2); M.rect(8, 14, 7, 1, b, 2);
  },
  // pokalen med två handtag och en ring av fem prickar (ligan med vännerna)
  liga(M){
    const g = M.mat(PAL.gul), t = M.mat([PAL.tra[1], PAL.tra[2], PAL.tra[3], PAL.tra[4]]), gr = M.mat(PAL.gras[1]);
    M.rect(5, 3, 6, 5, g); M.rect(6, 8, 4, 1, g); M.rect(7, 9, 2, 2, g, 2); M.rect(5, 11, 6, 1, g); M.rect(4, 12, 8, 2, t);
    M.px(4, 4, g); M.px(3, 5, g); M.px(4, 6, g); M.px(11, 4, g); M.px(12, 5, g); M.px(11, 6, g); M.px(6, 4, g, 0); M.px(6, 5, g, 0);
    for(const [x, y] of [[1, 1], [14, 1], [0, 9], [15, 9], [8, 0]]) M.px(x, y, gr);
  },
  // en papperslapp med kodens tecken
  kod(M){
    const p = M.mat([PAL.papper[0], PAL.papper[1], PAL.papper[3], PAL.papper[4]]), m = M.mat(0x5e3a20), g = M.mat(PAL.gul[1]);
    M.rect(1, 3, 14, 10, p); M.rect(1, 12, 14, 1, p, 2);
    for(const x of [3, 6, 9, 12]){ M.rect(x, 6, 2, 4, m); }
    M.rect(10, 1, 4, 2, g);
  },
};
const gammal = PFA.ikon;
PFA.ikon = (namn) => (IK[namn] ? memo('ikon|' + namn, () => { const M = Mat(16, 16); IK[namn](M); return M.canvas(); }) : gammal(namn));
PFA.IKONER = [...(PFA.IKONER || []), ...Object.keys(IK)];
})();
