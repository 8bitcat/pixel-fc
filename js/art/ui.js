/* ui.js – Pixel FC: ikoner, paneler, knappar, flikar, band, resultattavla, klubbmärken, appikon och konfetti
   i Drömgården-stilen (pergament, trä, sel-out). Allt i bildpunkter; spelet förstorar ×2 med heltal.
   window.PFA: ikon(namn), IKONER (alla namn), panel(), panelMork(), knapp(farg, tryckt), flik(aktiv), band(w),
   tavla(w, h), siffra(n), kolon(), emblem(kit, form, seed), appikon(), konfetti(frame). */
(function(){
'use strict';
const A = window.ARK, PAL = A.PAL, mix = A.mix, mul = A.mul, hash = A.hash, PFA = window.PFA = window.PFA || {}, U = PFA._, memo = U.memo, Mat = U.Mat, ramp = U.ramp;
const CREAM = 0xfff8ec, G0 = PAL.gras[1];
const GU = PAL.gul, RO = PAL.rod, BL = PAL.bla, VI = [0xfff8ec, 0xf0e4cc, 0xd0bc9c, 0xa89478], TR = [PAL.tra[0], PAL.tra[1], PAL.tra[3], PAL.tra[4]], JA = [0xe8ecf4, 0xb4bccc, 0x7c8698, 0x565e70],
  GR = [0xb4e070, 0x74b848, 0x4c8a36, 0x386c2e], MO = [0x6a5c70, 0x3c3242, 0x241c2a, 0x1c1418], OR = [0xffc070, 0xf08a30, 0xc85a20, 0x9a4218], PA = [PAL.papper[0], PAL.papper[1], PAL.papper[3], PAL.papper[4]], LI = PAL.lila;
const MORK = 0x3c3242, BRUN = 0x5e3a20;

// rader [y, x0, x1] → bildpunkter
const sp = (M, rader, id, ton) => { for(const [y, a, b] of rader) for(let x = a; x <= b; x++) M.px(x, y, id, ton); };
const STJARNA = [[2, 8, 8], [3, 7, 8], [4, 7, 9], [5, 6, 9], [6, 2, 13], [7, 3, 13], [8, 4, 12], [9, 5, 11], [10, 5, 11], [11, 4, 7], [11, 9, 12], [12, 4, 6], [12, 10, 12], [13, 3, 4], [13, 12, 13]];
const tri = (M, x, y, n, id, v) => { for(let j = -n + 1; j < n; j++) for(let i = 0; i < n - Math.abs(j); i++) M.px(v ? x - i : x + i, y + j, id); };   // liggande trekant, spets åt höger (eller vänster)

const IK = {
  // bollmyntet: klubbens valuta, ett guldmynt med en liten fotboll i mitten
  mynt(M){ const g = M.mat(GU), v = M.mat(VI), b = M.mat(BRUN); M.ellips(8, 8, 6, 6, g);
    for(let a = 0; a < 360; a += 8){ const x = Math.round(8 + 5 * Math.cos(a * Math.PI / 180)), y = Math.round(8 + 5 * Math.sin(a * Math.PI / 180)); M.px(x, y, g, x + y > 16 ? 3 : 2); }
    M.ellips(8, 8, 3, 3, v); sp(M, [[7, 7, 9], [8, 7, 9]], b); M.px(8, 6, b); M.px(5, 8, b); M.px(11, 8, b); M.px(6, 10, b); M.px(10, 10, b); M.px(6, 6, v, 0);
    M.px(4, 4, g, 0); M.px(5, 3, g, 0); M.px(3, 5, g, 0); },
  // klubbväskan: kassaskåpet, en sportbag med ett bollmynt på sidan
  kassa(M){ const bl = M.mat(BL), v = M.mat(VI), g = M.mat(GU), m = M.mat(MO); M.rect(5, 3, 6, 1, m); M.rect(4, 4, 1, 3, m); M.rect(11, 4, 1, 3, m);
    M.rect(1, 7, 14, 7, bl); M.rect(2, 6, 12, 1, bl); M.rect(1, 13, 14, 1, bl, 2); M.rect(1, 8, 14, 1, v, 1); M.px(2, 7, bl, 0); M.px(3, 7, bl, 0); M.rect(14, 9, 1, 4, bl, 2);
    M.ellips(8, 11, 2, 2, g); M.px(9, 12, g, 2); M.px(10, 11, g, 2); M.px(9, 13, g, 2); M.px(7, 10, g, 0); M.px(8, 10, g, 0); },
  boll(M){ const v = M.mat(VI), b = M.mat(BRUN); M.ellips(8, 8, 6, 6, v); sp(M, [[7, 7, 9], [8, 6, 10], [9, 7, 9], [6, 8, 8], [10, 8, 8]], b); sp(M, [[2, 7, 9], [3, 8, 8], [6, 2, 3], [7, 2, 2], [6, 13, 14], [7, 14, 14], [12, 4, 5], [13, 5, 6], [12, 11, 12], [13, 10, 11]], b);
    for(const [x, y] of [[8, 4], [8, 5], [5, 7], [4, 6], [11, 7], [12, 6], [6, 10], [5, 11], [10, 10], [11, 11]]) M.px(x, y, v, 2); },
  pokal(M){ const g = M.mat(GU), t = M.mat(TR); M.rect(4, 2, 8, 5, g); M.rect(5, 7, 6, 1, g); M.rect(6, 8, 4, 1, g); M.rect(7, 9, 2, 2, g, 2); M.rect(5, 11, 6, 1, g); M.rect(4, 12, 8, 2, t);
    sp(M, [[3, 2, 3], [4, 2, 2], [5, 2, 3], [6, 3, 3], [3, 12, 13], [4, 13, 13], [5, 12, 13], [6, 12, 12]], g); M.px(5, 3, g, 0); M.px(5, 4, g, 0); M.px(6, 3, g, 0); M.rect(7, 12, 2, 1, g); },
  sko(M){ const r = M.mat(RO), m = M.mat(MO), v = M.mat(CREAM), j = M.mat(JA); M.rect(2, 4, 5, 4, r); M.rect(2, 8, 8, 4, r); M.rect(10, 9, 4, 3, r); M.px(14, 10, r); M.px(14, 11, r); M.px(9, 7, r); M.px(7, 7, r); M.px(8, 7, r);
    M.rect(2, 12, 13, 1, m); M.rect(2, 4, 5, 1, m); for(const x of [3, 6, 10, 13]) M.px(x, 13, j); M.px(7, 8, v); M.px(8, 9, v); M.px(9, 10, v); M.px(5, 9, v); M.px(6, 10, v); M.px(4, 10, v, 1); M.px(11, 10, r, 0); },
  visselpipa(M){ const g = M.mat(GU), m = M.mat(MORK), r = M.mat(RO); M.ellips(6, 9, 4, 4, g); M.rect(6, 5, 8, 4, g); M.rect(12, 5, 2, 1, 0); M.rect(5, 8, 3, 3, m); M.px(5, 8, g); M.px(7, 10, g); M.rect(9, 6, 3, 1, m);
    M.px(5, 4, r); M.px(4, 3, r); M.px(3, 2, r); M.px(2, 2, r); M.px(1, 3, r); },
  troja(M){ const g = M.mat(GR), v = M.mat(VI); sp(M, [[2, 4, 6], [2, 9, 11], [3, 2, 13], [4, 1, 14], [5, 1, 14], [6, 1, 3], [6, 12, 14]], g); M.rect(4, 5, 8, 9, g); for(const x of [5, 8, 10]) M.rect(x, 4, x === 8 ? 1 : 1, 10, v); M.rect(7, 4, 2, 10, v); M.rect(8, 4, 1, 10, g);
    M.rect(7, 4, 1, 10, g); M.rect(6, 3, 4, 1, v); M.px(7, 2, v); M.px(8, 2, v); M.rect(7, 5, 2, 9, v); M.rect(1, 6, 3, 1, v, 2); M.rect(12, 6, 3, 1, v, 2); },
  stjarna(M){ sp(M, STJARNA, M.mat(GU)); M.px(8, 5, M.mat(GU), 0); },
  las(M){ const g = M.mat(GU), j = M.mat(JA), m = M.mat(MORK); M.rect(5, 2, 6, 2, j); M.rect(4, 3, 2, 5, j); M.rect(10, 3, 2, 5, j); M.rect(6, 4, 4, 3, 0); M.rect(3, 7, 10, 7, g); M.rect(7, 9, 2, 2, m); M.px(7, 11, m); M.px(8, 11, m, 1); M.rect(3, 13, 10, 1, g, 2); },
  gava(M){ const r = M.mat(RO), g = M.mat(GU); M.rect(2, 8, 12, 6, r); M.rect(1, 5, 14, 3, r); M.rect(1, 7, 14, 1, r, 2); M.rect(7, 5, 2, 9, g); sp(M, [[2, 4, 5], [3, 4, 6], [4, 5, 7], [2, 10, 11], [3, 9, 11], [4, 8, 10]], g); M.px(4, 3, 0); M.px(11, 3, 0); M.rect(4, 3, 1, 1, g); M.rect(11, 3, 1, 1, g); },
  butik(M){ const g = M.mat(GR), v = M.mat(VI), gu = M.mat(GU); M.rect(3, 6, 10, 8, g); M.rect(2, 7, 1, 7, g); M.rect(13, 7, 1, 7, g); sp(M, [[2, 6, 9], [3, 5, 5], [3, 10, 10], [4, 5, 5], [4, 10, 10], [5, 5, 5], [5, 10, 10]], v); M.ellips(8, 10, 2, 2, gu); M.px(8, 10, gu, 2); },
  kugghjul(M){ const j = M.mat(JA); M.ellips(8, 8, 5, 5, j); for(const [x, y] of [[7, 1], [7, 13], [1, 7], [13, 7]]) M.rect(x, y, 2, 2, j); for(const [x, y] of [[3, 3], [11, 3], [3, 11], [11, 11]]) M.rect(x, y, 2, 2, j); M.ellips(8, 8, 2, 2, 0); },
  kalender(M){ const p = M.mat(PA), r = M.mat(RO), j = M.mat(JA), m = M.mat(mix(MORK, PAL.papper[3], 0.4)), g = M.mat(GR[1]); M.rect(2, 3, 12, 11, p); M.rect(2, 3, 12, 3, r); M.rect(4, 1, 2, 4, j); M.rect(10, 1, 2, 4, j);
    for(const y of [7, 9, 11]) for(const x of [4, 7, 10]) M.rect(x, y, 2, 1, m); M.rect(7, 9, 2, 1, r); M.rect(10, 11, 2, 1, g); },
  kon(M){ const o = M.mat(OR), v = M.mat(VI); for(let j = 0; j < 10; j++){ const hw = 1 + Math.floor(j * 0.45); M.rect(8 - hw, 2 + j, hw * 2, 1, j === 4 || j === 5 ? v : o); } M.rect(2, 12, 12, 2, o); M.rect(2, 13, 12, 1, o, 2); },
  hammare(M){ const j = M.mat(JA), t = M.mat(TR); M.rect(7, 6, 2, 8, t); M.rect(3, 2, 10, 4, j); M.rect(2, 3, 1, 2, j); M.px(13, 2, 0); M.px(13, 5, j); M.px(14, 5, j); M.px(14, 4, j); M.rect(7, 6, 2, 1, t, 2); },
  tabell(M){ const p = M.mat(PA), g = M.mat(GU[1]), m = M.mat(mix(MORK, PAL.papper[3], 0.35)), gr = M.mat(GR[1]), r = M.mat(RO[1]); M.rect(2, 2, 12, 12, p);
    [[4, g], [7, gr], [10, gr], [12, r]].forEach(([y, c], i) => { M.rect(3, y, 2, i < 3 ? 2 : 1, c); M.rect(6, y, 7 - i, 1, m); }); M.rect(2, 2, 12, 1, p, 0); },
  spela(M){ const v = M.mat(VI), b = M.mat(BRUN), g = M.mat(GR[2]); M.ellips(8, 8, 6, 6, v); sp(M, [[2, 7, 9], [6, 2, 2], [7, 2, 2], [8, 14, 14], [9, 14, 14], [13, 6, 8], [4, 12, 12], [12, 3, 4]], b); tri(M, 6, 8, 5, g); M.px(6, 4, M.mat(GR[0])); },
  paus(M){ const v = M.mat(VI); M.rect(3, 2, 4, 12, v); M.rect(9, 2, 4, 12, v); },
  snabb(M){ const g = M.mat(GU); tri(M, 2, 8, 6, g); tri(M, 8, 8, 6, g); },
  pil_upp(M){ const g = M.mat(GR); for(let j = 0; j < 6; j++) M.rect(8 - j - 1, 2 + j, (j + 1) * 2, 1, g); M.rect(6, 8, 4, 6, g); },
  pil_ner(M){ const r = M.mat(RO); for(let j = 0; j < 6; j++) M.rect(8 - j - 1, 13 - j, (j + 1) * 2, 1, r); M.rect(6, 2, 4, 6, r); },
  hjarta(M){ const r = M.mat(RO); sp(M, [[3, 3, 6], [3, 9, 12], [4, 2, 13], [5, 2, 13], [6, 2, 13], [7, 2, 13], [8, 3, 12], [9, 4, 11], [10, 5, 10], [11, 6, 9], [12, 7, 8]], r); M.px(4, 5, r, 0); M.px(4, 4, r, 0); M.px(5, 4, M.mat(CREAM)); },
  blixt(M){ sp(M, [[1, 8, 12], [2, 7, 11], [3, 6, 10], [4, 5, 9], [5, 4, 8], [6, 4, 12], [7, 5, 11], [8, 7, 10], [9, 6, 9], [10, 5, 8], [11, 4, 7], [12, 4, 6], [13, 3, 5], [14, 3, 3]], M.mat(GU)); },
  skold(M){ const b = M.mat(BL), v = M.mat(VI), j = M.mat(JA); sp(M, [[2, 2, 13], [3, 2, 13], [4, 2, 13], [5, 2, 13], [6, 2, 13], [7, 2, 13], [8, 2, 13], [9, 3, 12], [10, 3, 12], [11, 4, 11], [12, 5, 10], [13, 6, 9], [14, 7, 8]], j);
    sp(M, [[3, 3, 12], [4, 3, 12], [5, 3, 12], [6, 3, 12], [7, 3, 12], [8, 3, 12], [9, 4, 11], [10, 4, 11], [11, 5, 10], [12, 6, 9], [13, 7, 8]], b, 1); M.rect(7, 3, 2, 11, v, 1); M.rect(3, 6, 10, 2, v, 1); M.rect(3, 3, 4, 1, b, 0); },
  svard(M){ const j = M.mat(JA), g = M.mat(GU), t = M.mat(TR); M.linje(12, 2, 6, 8, j, 2, 2); M.px(13, 1, j); M.px(14, 1, j); M.px(14, 2, j); M.linje(3, 6, 9, 12, g, 2, 1); M.linje(4, 10, 2, 12, t, 2, 2); M.rect(1, 13, 2, 2, g); },
  vag(M){ const g = M.mat(GU), j = M.mat(JA); M.rect(7, 2, 2, 11, g); M.rect(4, 13, 8, 1, g, 2); M.rect(2, 3, 12, 1, g); M.px(7, 1, g); M.px(8, 1, g);
    for(const x of [2, 13]){ M.px(x, 4, j); M.px(x, 5, j); M.px(x - 1, 6, j); M.px(x + 1, 6, j); } M.rect(0, 7, 5, 1, j); M.rect(1, 8, 3, 1, j, 2); M.rect(11, 7, 5, 1, j); M.rect(12, 8, 3, 1, j, 2); },
  fler(M){ for(const [x, y, r] of [[2, 8, RO], [9, 8, BL], [5, 2, GU]]){ const m = M.mat(r); M.rect(x, y, 5, 6, m); M.rect(x, y + 2, 5, 1, m, 2); M.px(x + 2, y + 3, M.mat(CREAM)); } },
  dela(M){ const v = M.mat(VI), b = M.mat(BL); M.linje(4, 8, 11, 3, v, 1, 2); M.linje(4, 8, 11, 12, v, 1, 2); M.rect(2, 6, 4, 4, b); M.rect(10, 1, 4, 4, b); M.rect(10, 11, 4, 4, b); },
  notis(M){ const g = M.mat(GU), r = M.mat(RO); M.rect(7, 1, 2, 1, g); sp(M, [[2, 6, 9], [3, 5, 10], [4, 4, 11], [5, 4, 11], [6, 4, 11], [7, 4, 11], [8, 4, 11], [9, 3, 12], [10, 2, 13], [11, 2, 13]], g); M.rect(7, 12, 2, 2, g, 2); M.rect(2, 11, 12, 1, g, 2); M.rect(11, 1, 4, 4, r); M.px(12, 2, M.mat(CREAM)); },
  ljud(M){ const j = M.mat(JA), v = M.mat(VI); M.rect(2, 6, 3, 4, j); M.rect(5, 5, 1, 6, j); M.rect(6, 4, 1, 8, j); M.rect(7, 3, 1, 10, j); M.rect(8, 2, 1, 12, j); sp(M, [[6, 10, 10], [7, 11, 11], [8, 11, 11], [9, 10, 10], [4, 12, 12], [5, 13, 13], [6, 14, 14], [7, 14, 14], [8, 14, 14], [9, 14, 14], [10, 13, 13], [11, 12, 12]], v); },
  musik(M){ const l = M.mat(LI); M.rect(5, 2, 9, 2, l); M.rect(5, 4, 2, 8, l); M.rect(12, 4, 2, 7, l); M.ellips(4, 12, 2, 1, l); M.rect(3, 11, 3, 3, l); M.ellips(11, 11, 2, 1, l); M.rect(10, 10, 3, 3, l); },
  sprak(M){ const b = M.mat(PAL.vatten.slice(1)), g = M.mat(GR[1]), gl = M.mat(GR[0]); M.ellips(8, 8, 6, 6, b); sp(M, [[3, 6, 8], [4, 5, 8], [5, 4, 7], [6, 4, 6], [7, 5, 6], [5, 11, 12], [6, 10, 13], [7, 10, 13], [8, 11, 12], [10, 6, 8], [11, 6, 8], [12, 7, 8], [9, 7, 7]], g); M.px(6, 3, gl); M.px(5, 4, gl); M.px(10, 6, gl); },
  guld(M){ const g = M.mat(GU), r = M.mat(RO[3]); M.rect(1, 1, 14, 14, g); M.rect(3, 3, 10, 10, r); sp(M, [[4, 8, 8], [5, 7, 8], [6, 4, 11], [7, 5, 11], [8, 6, 10], [9, 6, 10], [10, 5, 7], [10, 9, 11], [11, 5, 5], [11, 11, 11]], g, 1); M.px(8, 5, g, 0); M.px(7, 7, g, 0);
    for(const [x, y] of [[1, 1], [14, 1], [1, 14], [14, 14]]) M.px(x, y, 0); },
  scout(M){ const m = M.mat(MO), j = M.mat(JA), gl = M.mat(PAL.vatten[1]); M.rect(2, 5, 5, 9, m); M.rect(9, 5, 5, 9, m); M.rect(3, 2, 3, 3, m); M.rect(10, 2, 3, 3, m); M.rect(7, 6, 2, 4, j); M.rect(3, 10, 3, 3, gl); M.rect(10, 10, 3, 3, gl); M.px(3, 10, M.mat(CREAM)); M.px(10, 10, M.mat(CREAM)); M.rect(2, 8, 5, 1, j, 2); M.rect(9, 8, 5, 1, j, 2); },
  akademi(M){ const b = M.mat(BL.slice(1)), g = M.mat(GU); M.rect(4, 8, 8, 4, b); M.rect(4, 11, 8, 1, b, 2); sp(M, [[3, 7, 8], [4, 5, 10], [5, 3, 12], [6, 1, 14], [7, 3, 12], [8, 5, 10], [9, 7, 8]], b); sp(M, [[4, 7, 8], [5, 5, 10]], b, 0); M.px(13, 7, g); M.px(13, 8, g); M.px(13, 9, g); M.rect(12, 10, 3, 2, g); M.px(8, 6, g); },
  tranare(M){ const r = M.mat(RO), v = M.mat(VI); M.px(7, 3, r); sp(M, [[4, 5, 9], [5, 3, 10], [6, 2, 11], [7, 2, 11], [8, 2, 11], [9, 2, 11]], r); sp(M, [[5, 7, 10], [6, 7, 11], [7, 7, 11], [8, 7, 11]], v); M.rect(8, 10, 7, 2, r); M.rect(8, 11, 7, 1, r, 2); M.rect(2, 10, 6, 1, r, 2); M.px(8, 6, r); M.px(9, 7, r); },
  kiosk(M){ const t = M.mat(TR), m = M.mat(MORK), r = M.mat(RO), v = M.mat(VI); M.rect(3, 6, 10, 8, t); M.rect(5, 8, 6, 3, m); M.rect(4, 11, 8, 1, M.mat(PAL.tra[0])); for(let x = 1; x < 15; x++) M.rect(x, 3, 1, 3, ((x - 1) / 2 | 0) & 1 ? v : r); for(let x = 1; x < 15; x += 2) M.px(x, 6, ((x - 1) / 2 | 0) & 1 ? v : r, 2); },
  klubbhus(M){ const r = M.mat([PAL.tak[0], PAL.tak[1], PAL.tak[2]]), p = M.mat(PA), t = M.mat(TR), g = M.mat(GU[1]); for(let j = 0; j < 5; j++) M.rect(5 - j, 2 + j, 6 + j * 2, 1, r); M.rect(3, 7, 10, 7, p); M.rect(7, 10, 2, 4, t); M.rect(4, 9, 2, 2, g); M.rect(10, 9, 2, 2, g); M.rect(1, 6, 14, 1, r, 2); },
  tribun(M){ const t = M.mat(TR), s = M.mat(JA); M.rect(1, 11, 14, 3, t); M.rect(4, 8, 11, 3, t); M.rect(7, 5, 8, 3, t); M.rect(13, 2, 2, 3, s); M.rect(6, 1, 9, 1, s);
    [[2, 9, RO[1]], [5, 6, BL[1]], [8, 3, GU[1]], [11, 3, RO[1]], [8, 6, GR[1]], [11, 6, CREAM], [5, 9, GU[1]], [8, 9, BL[1]], [11, 9, GR[1]]].forEach(([x, y, c]) => M.rect(x, y, 2, 2, M.mat(c))); },
  ljus(M){ const j = M.mat(JA), m = M.mat(MO), g = M.mat(GU); M.rect(7, 8, 2, 6, j); M.rect(5, 13, 6, 1, j, 2); M.rect(2, 2, 12, 6, m); for(const y of [3, 5]) for(const x of [3, 7, 11]){ M.rect(x, y, 2, 2, g, 1); M.px(x, y, g, 0); } },
  parkering(M){ const r = M.mat(RO), gl = M.mat(PAL.vatten[1]), m = M.mat(MO), g = M.mat(GU[0]); M.rect(4, 3, 8, 4, r); M.rect(2, 7, 12, 5, r); M.rect(5, 4, 6, 3, gl); M.px(5, 4, M.mat(CREAM)); M.rect(3, 12, 3, 2, m); M.rect(10, 12, 3, 2, m); M.rect(3, 8, 2, 2, g); M.rect(11, 8, 2, 2, g); M.rect(6, 9, 4, 1, r, 2); M.rect(2, 11, 12, 1, r, 2); },
  fanshop(M){ const g = M.mat(GR), v = M.mat(VI); for(let x = 1; x < 15; x++) M.rect(x, 3, 1, 4, ((x - 1) / 2 | 0) & 1 ? v : g); for(const x0 of [2, 10]){ for(let y = 7; y < 13; y++) M.rect(x0, y, 4, 1, (y & 1) ? g : v); for(const x of [x0, x0 + 2]) M.px(x, 13, g, 2); } M.rect(1, 6, 14, 1, g, 2); },
  stopp(M){ const r = M.mat(RO), v = M.mat(VI); M.ellips(8, 8, 6, 6, r); M.rect(4, 7, 9, 3, v); }
};
PFA.IKONER = Object.keys(IK);
PFA.ikon = namn => { if(!IK[namn]) namn = 'boll'; return memo('ikon|' + namn, () => { const M = Mat(16, 16); IK[namn](M); return M.canvas(); }); };

// ---------- paneler ----------
function hornlos(P, w, h){ for(const [x, y] of [[0, 0], [w - 1, 0], [0, h - 1], [w - 1, h - 1]]) P.d[y * w + x] = -1; }
PFA.panel = () => memo('panel', () => { const P = A.Pix(24, 24), p = PAL.papper, k = 0x7c4a2a;
  P.rect(0, 0, 24, 24, k); P.rect(1, 1, 22, 22, p[1]); P.rect(1, 1, 22, 1, p[0]); P.rect(1, 2, 1, 20, p[0]); P.rect(1, 22, 22, 1, p[3]); P.rect(22, 2, 1, 20, p[2]); P.rect(1, 21, 22, 1, p[2]);
  P.ram(4, 4, 16, 16, p[3]);                                             // tunn prydnadsram
  for(const [x, y] of [[4, 4], [19, 4], [4, 19], [19, 19]]){ P.rect(x - 1, y - 1, 3, 3, p[1]); P.px(x, y, p[4]); P.px(x - 1, y, p[3]); P.px(x + 1, y, p[3]); P.px(x, y - 1, p[3]); P.px(x, y + 1, p[3]); }
  P.px(1, 1, k); P.px(22, 1, k); P.px(1, 22, k); P.px(22, 22, k); hornlos(P, 24, 24); return P.canvas(); });
PFA.panelMork = () => memo('panelMork', () => { const P = A.Pix(24, 24), t = PAL.tra, k = 0x3a2218;
  // mitten (8..15) är helt slät så att rutan kan 9-delas; plankskarvarna ligger i över- och underkanten
  P.rect(0, 0, 24, 24, k); P.rect(1, 1, 22, 22, t[2]);
  for(const y of [6, 17]){ P.rect(1, y, 22, 1, t[3]); P.rect(1, y + 1, 22, 1, mix(t[2], t[1], 0.5)); }
  P.rect(1, 1, 22, 1, t[1]); P.rect(1, 2, 1, 20, t[1]); P.rect(1, 22, 22, 1, t[4]); P.rect(22, 2, 1, 20, t[3]);
  for(const [x, y] of [[3, 3], [20, 3], [3, 20], [20, 20]]){ P.px(x, y, PAL.gul[1]); P.px(x + 1, y + 1, t[4]); }
  P.px(1, 1, k); P.px(22, 1, k); P.px(1, 22, k); P.px(22, 22, k); hornlos(P, 24, 24); return P.canvas(); });

// ---------- knappar: [ljus, yta, skuggkant, läpp, kontur] ----------
const KN = { gron: [0xb4e070, 0x7cc04a, 0x5ea03c, 0x3c7a30, 0x2a4c2c], gul: [0xfff0a0, 0xf6d050, 0xe0b038, 0xa87020, 0x744e24], rod: [0xff9a84, 0xe8604c, 0xcc4a3e, 0x8c2636, 0x5c1e28],
  bla: [0xb8d8ff, 0x5a90dc, 0x4878c4, 0x284a88, 0x1c2c5c], tra: [PAL.tra[0], PAL.tra[1], PAL.tra[2], PAL.tra[3], 0x3a2218] };
PFA.knapp = (farg = 'gron', tryckt = false) => { if(!KN[farg]) farg = 'gron'; tryckt = !!tryckt; return memo('knapp|' + farg + '|' + tryckt, () => { const P = A.Pix(24, 16), c = KN[farg], y0 = tryckt ? 2 : 0, yb = tryckt ? 14 : 12;
  // konturen: rundad platta
  for(let y = y0; y < 16; y++){ const ins = y === y0 || y === 15 ? 2 : y === y0 + 1 || y === 14 ? 1 : 0; P.rect(ins, y, 24 - ins * 2, 1, c[4]); }
  for(let y = y0 + 1; y <= 14; y++){ const ins = y === y0 + 1 || y === 14 ? 2 : 1; P.rect(ins, y, 24 - ins * 2, 1, y > yb ? c[3] : y === y0 + 1 ? c[0] : y === yb ? c[2] : c[1]); }
  P.px(2, y0 + 2, c[0]); P.px(1 + 1, y0 + 3, c[0]); P.rect(21, y0 + 2, 1, yb - y0 - 2, c[2]);
  if(!tryckt){ P.rect(2, 13, 20, 1, mix(c[3], c[2], 0.35)); }
  return P.canvas(); }); };
PFA.flik = (aktiv = false) => { aktiv = !!aktiv; return memo('flik|' + aktiv, () => { const P = A.Pix(24, 14), y0 = aktiv ? 0 : 2, k = aktiv ? 0x7c4a2a : 0x3a2218, r = aktiv ? [PAL.papper[0], PAL.papper[1], PAL.papper[2]] : [PAL.tra[1], PAL.tra[2], PAL.tra[3]];
  for(let y = y0; y < 14; y++){ const ins = y === y0 ? 2 : y === y0 + 1 ? 1 : 0; P.rect(ins, y, 24 - ins * 2, 1, k); }
  for(let y = y0 + 1; y < 14; y++){ const ins = y === y0 + 1 ? 2 : 1; P.rect(ins, y, 24 - ins * 2, 1, y === y0 + 1 ? r[0] : r[1]); }
  P.rect(22, y0 + 3, 1, 14 - y0 - 3, r[2]); P.rect(1, y0 + 3, 1, 14 - y0 - 3, r[0]);
  if(!aktiv){ P.rect(0, 13, 24, 1, k); P.rect(1, 12, 22, 1, r[2]); }
  return P.canvas(); }); };
// rubrikband i rött tyg med vikta ändar
PFA.band = (w = 96) => { w = Math.max(28, w | 0); return memo('band|' + w, () => { const P = A.Pix(w, 14), r = [0xff9a84, 0xe8604c, 0xc23e3a, 0x8c2636, 0x6c1c2c];
  for(const v of [0, 1]){ const X = i => v ? w - 1 - i : i;                      // ändarna, bakom bandet
    for(let y = 4; y < 13; y++){ const hack = Math.max(0, 3 - Math.abs(y - 8)); for(let i = 1 + hack; i < 9; i++) P.px(X(i), y, y === 4 ? r[2] : r[3]); }
    for(let i = 6; i < 9; i++) for(let y = 11; y < 13; y++) P.px(X(i), y, r[4]); }
  P.rect(6, 1, w - 12, 10, r[1]); P.rect(6, 1, w - 12, 1, r[0]); P.rect(6, 10, w - 12, 1, r[2]); P.rect(6, 2, 1, 8, r[0]); P.rect(w - 7, 2, 1, 9, r[2]);
  for(let x = 9; x < w - 9; x += 3){ P.px(x, 3, mix(r[1], CREAM, 0.55)); P.px(x, 8, mix(r[1], CREAM, 0.55)); }
  P.kontur(); return P.canvas(); }); };
// resultattavlan: mörkt trä med en rad tända lampor
PFA.tavla = (w = 64, h = 20) => { w = Math.max(16, w | 0); h = Math.max(12, h | 0); return memo('tavla|' + w + '|' + h, () => { const P = A.Pix(w, h), t = [0x8a5632, 0x6c4028, 0x4e2c1e, 0x341c16], inne = 0x2e2226;
  P.rect(0, 0, w, h, 0x241618); P.rect(1, 1, w - 2, h - 2, t[1]); P.rect(1, 1, w - 2, 1, t[0]); P.rect(1, h - 2, w - 2, 1, t[3]); P.rect(1, 2, 1, h - 4, t[0]); P.rect(w - 2, 2, 1, h - 4, t[2]);
  P.rect(3, 3, w - 6, h - 6, inne); P.rect(3, 3, w - 6, 1, 0x1e1418); P.rect(3, h - 4, w - 6, 1, mix(inne, t[1], 0.35));
  for(let x = 4; x < w - 4; x += 4){ P.px(x, 1, PAL.gul[(x >> 2) & 1 ? 0 : 1]); P.px(x, h - 2, PAL.gul[2]); }
  hornlos(P, w, h); return P.canvas(); }); };
const SIFFROR = ['.###.#...##...##...##...##...#.###.', '..#...##....#....#....#....#...###.', '.###.#...#....#...#...#...#...#####', '.###.#...#....#..##.....##...#.###.', '...#...##..#.#.#..#.#####...#....#.',
  '######....####.....#....##...#.###.', '.###.#....#....####.#...##...#.###.', '#####....#...#...#...#....#....#...', '.###.#...##...#.###.#...##...#.###.', '.###.#...##...#.####....#....#.###.'];
function lampor(rader){ const P = A.Pix(5, 7); for(let i = 0; i < 35; i++) if(rader[i] === '#'){ const x = i % 5, y = (i / 5) | 0; P.px(x, y, y < 2 ? PAL.gul[0] : y > 4 ? PAL.gul[2] : PAL.gul[1]); } return P.canvas(); }
PFA.siffra = (n = 0) => { n = ((n | 0) % 10 + 10) % 10; return memo('siffra|' + n, () => lampor(SIFFROR[n])); };
PFA.kolon = () => memo('kolon', () => lampor('...........##...##........##...##..'));

// ---------- klubbmärken ----------
const FORM = [
  [[1, 2, 13], [2, 2, 13], [3, 2, 13], [4, 2, 13], [5, 2, 13], [6, 2, 13], [7, 2, 13], [8, 2, 13], [9, 3, 12], [10, 3, 12], [11, 4, 11], [12, 5, 10], [13, 6, 9], [14, 7, 8]],
  [[2, 6, 9], [3, 4, 11], [4, 3, 12], [5, 3, 12], [6, 2, 13], [7, 2, 13], [8, 2, 13], [9, 2, 13], [10, 3, 12], [11, 3, 12], [12, 4, 11], [13, 6, 9]],
  [[1, 7, 8], [2, 6, 9], [3, 5, 10], [4, 4, 11], [5, 3, 12], [6, 2, 13], [7, 1, 14], [8, 1, 14], [9, 2, 13], [10, 3, 12], [11, 4, 11], [12, 5, 10], [13, 6, 9], [14, 7, 8]],
  [[2, 4, 11], [3, 3, 12], [4, 2, 13], [5, 2, 13], [6, 2, 13], [7, 2, 13], [8, 2, 13], [9, 2, 13], [10, 2, 13], [11, 2, 13], [12, 3, 12], [13, 4, 11]],      // åttkant
  [[1, 3, 12], [2, 3, 12], [3, 3, 12], [4, 3, 12], [5, 3, 12], [6, 3, 12], [7, 3, 12], [8, 3, 12], [9, 3, 12], [10, 3, 12], [11, 3, 6], [11, 9, 12], [12, 3, 5], [12, 10, 12], [13, 3, 4], [13, 11, 12], [14, 3, 3], [14, 12, 12]],   // vimpel
  [[1, 2, 3], [1, 7, 8], [1, 12, 13], [2, 2, 4], [2, 6, 9], [2, 11, 13], [3, 2, 13], [4, 2, 13], [5, 2, 13], [6, 2, 13], [7, 2, 13], [8, 2, 13], [9, 2, 13], [10, 3, 12], [11, 4, 11], [12, 5, 10], [13, 6, 9], [14, 7, 8]]];   // krönt sköld
const SYMBOL = [
  ['.###.', '#####', '##o##', '#####', '.###.'],                       // boll
  ['..#..', '..#..', '#####', '.###.', '.#.#.'],                       // stjärna
  ['.###.', '#####', '#####', '.###.', '..o..', '..o..'],              // ek
  ['.oo..', '.##o.', '.#...', '####.', '.###.', '..o..'],              // tupp
  ['..#..', '.#.#.', '..#..', '.#.#.', '..#..', '..o..'],              // ax
  ['.##..#', '####.#', '#o####', '####.#', '.##..#'],                  // fisk
  ['#.#.#', '#####', '#o#o#', '#####'],                                // krona
  ['#.#.#', '#####', '.###.', '.#o#.', '.#o#.'],                       // torn
  ['..#..', '.#o#.', '..#..', '#.#.#', '.###.'],                       // ankare
  ['##.##', '#####', '#####', '.###.', '..#..'],                       // hjärta
  ['..##', '.##.', '####', '.##.', '##..'],                            // blixt
  ['#.#.#', '.###.', '##o##', '.###.', '#.#.#'],                       // sol
  ['.##', '##.', '#..', '##.', '.##'],                                 // måne
  ['.##..', '.##..', '.###.', '#####', 'o.o.o'],                       // fotbollssko
  ['..#..', '..#..', '..#..', '#####', '..o..', '..o..'],              // svärd
  ['#...#', '##.##', '.###.', '..#..', '.#.#.'],                       // fågel
  ['..#..', '.###.', '#####', '.###.', '#####', '..o..'],              // gran
  ['#...#', '##.##', '#####', '.#o#.', '..#..'],                       // räv
  ['#.#.#', '.....', '.###.', '#####', '.###.'],                       // tass
  ['..#..', '#.#.#', '#####', '.###.', '..o..'],                       // löv
  ['..#..', '..##.', '..###', '#####', '.ooo.'],                       // segelbåt
  ['#####', '#ooo#', '.###.', '..#..', '.###.'],                       // pokal
  ['.###.', '#####', '.###.', '..#..'],                                // diamant
  ['..#..', '.###.', '#####', '..#..', '..#..']];                      // pil
PFA.EMBLEM_FORMER = FORM.length; PFA.EMBLEM_SYMBOLER = SYMBOL.length;
const lum = c => (((c >> 16) & 255) * 3 + ((c >> 8) & 255) * 6 + (c & 255)) / 10;
PFA.emblem = (kit, form = 0, seed = 0) => { kit = kit || { shirt: 0x67a63e, shirt2: 0xfff8ec, pattern: 'stripes' }; form = ((form | 0) % FORM.length + FORM.length) % FORM.length; seed = seed | 0; const c2 = kit.shirt2 == null ? CREAM : kit.shirt2;
  return memo('emb|' + kit.shirt + '|' + c2 + '|' + kit.pattern + '|' + form + '|' + seed, () => { const M = Mat(16, 16), a = M.mat(ramp(kit.shirt)), b = M.mat(ramp(c2)), gk = M.mat(PAL.gul), F = FORM[form], inne = new Set();
    sp(M, F, a); for(const [y, x0, x1] of F) for(let x = x0; x <= x1; x++) inne.add(x + ',' + y);
    const kant = (x, y) => !inne.has((x - 1) + ',' + y) || !inne.has((x + 1) + ',' + y) || !inne.has(x + ',' + (y - 1)) || !inne.has(x + ',' + (y + 1));
    for(const k of inne){ const [x, y] = k.split(',').map(Number); let tva = false;
      switch(kit.pattern){ case 'stripes': tva = x === 4 || x === 5 || x === 10 || x === 11; break; case 'hoops': tva = y === 3 || y === 4 || y === 11 || y === 12; break; case 'halves': tva = x >= 8; break; case 'sash': tva = Math.abs(x - y) <= 1 && (x < 5 || x > 10); break;
        case 'tunna': tva = x % 3 === 1; break; case 'band': tva = y === 7 || y === 8; break; case 'kvartar': tva = (x >= 8) !== (y >= 8); break;
        case 'mittrand': tva = x === 7 || x === 8; break; case 'v': { const d = Math.abs(x - 7.5); tva = y >= 9.5 - d && y <= 11 - d; break; } case 'axlar': tva = y <= 4; break;
        // p9 dräktpaketet och p8 månadens dräkt
        case 'rutor': tva = ((x >> 2) + (y >> 2)) % 2 === 0; break; case 'blixt': tva = Math.abs(x + y * 0.5 - 12) <= 1 && y >= 3 && y <= 12; break;
        case 'retro': tva = y <= 3 && x >= 6 && x <= 9; break; case 'manad': tva = (x + y) % 4 < 2; break; }
      if(kant(x, y)) M.px(x, y, gk); else if(tva) M.px(x, y, b, 1); else M.px(x, y, a, 1); }
    // symbolen i den färg som syns bäst mot båda lagfärgerna
    const val = [CREAM, 0x3c3242, PAL.gul[1]].map(c => [Math.min(Math.abs(lum(c) - lum(kit.shirt)), kit.pattern === 'halves' ? Math.abs(lum(c) - lum(c2)) : 999), c]).sort((p, q) => q[0] - p[0])[0][1];
    const S = SYMBOL[((seed % SYMBOL.length) + SYMBOL.length) % SYMBOL.length], s1 = M.mat(val), s2 = M.mat(val === PAL.gul[1] ? 0x8c2636 : lum(val) > 128 ? PAL.gul[2] : PAL.gul[1]), ox = 8 - Math.ceil(S[0].length / 2), oy = form === 0 || form === 4 ? 4 : 5 + (S.length < 6 ? 0 : -1);
    // mönstrade tröjor (allt utom enfärgad): symbolen får en mörk kontur så att den syns mot båda färgerna
    const ut = kit.pattern && kit.pattern !== 'plain', kt = M.mat(mix(kit.shirt, 0x2a1c1e, 0.7)), pa = new Set();
    S.forEach((r, y) => { for(let x = 0; x < r.length; x++) if(r[x] !== '.') pa.add((ox + x) + ',' + (oy + y)); });
    if(ut) for(const k of pa){ const [x, y] = k.split(',').map(Number); for(const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]){ const q = (x + dx) + ',' + (y + dy); if(!pa.has(q) && inne.has(q) && !kant(x + dx, y + dy)) M.px(x + dx, y + dy, kt); } }
    S.forEach((r, y) => { for(let x = 0; x < r.length; x++) if(r[x] !== '.') M.px(ox + x, oy + y, r[x] === 'o' ? s2 : (ut ? M.mat(CREAM) : s1)); });
    return M.canvas(); }); };

// ---------- flaggor: liten 9 × 6 (listor) eller stor 13 × 9 (spelarkortet), med sel-out-kontur ----------
const FL = { R: 0xc23e3a, W: CREAM, B: 0x3d6cb8, S: 0x4a80cc, Y: 0xf6d050, D: 0xf0b030, K: 0x3a2c2e, G: 0x4c8a36, N: 0x284a88, L: 0x67a63e };
PFA.FLAGGOR = ['SE', 'EN', 'US', 'CA', 'DK', 'NO', 'DE', 'NL', 'FR', 'ES', 'IT', 'PL', 'TR', 'BR', 'EG', 'ID', 'VN'];
PFA.flagga = (kod, stor = false) => { stor = !!stor; return memo('fl|' + kod + '|' + stor, () => {
  const w = stor ? 13 : 9, h = stor ? 9 : 6, P = A.Pix(w + 2, h + 2), f = (x, y, ww, hh, c) => P.rect(x + 1, y + 1, ww, hh, c), px = (x, y, c) => P.px(x + 1, y + 1, c);
  const hb = cs => cs.forEach((c, i) => { const a = Math.round(h * i / cs.length), b = Math.round(h * (i + 1) / cs.length); f(0, a, w, b - a, c); });
  const vb = cs => cs.forEach((c, i) => { const a = Math.round(w * i / cs.length), b = Math.round(w * (i + 1) / cs.length); f(a, 0, b - a, h, c); });
  const tk = stor ? 1 : 2, vx = stor ? 4 : 3, hy = stor ? 4 : 2;                     // korsets tjocklek och läge
  const kors = (bg, c, kant) => { f(0, 0, w, h, bg); if(kant){ f(vx - 1, 0, tk + 2, h, kant); f(0, hy - 1, w, tk + 2, kant); } f(vx, 0, tk, h, c); f(0, hy, w, tk, c); };
  const rader = (x0, y0, rr, c) => rr.forEach((r, y) => { for(let x = 0; x < r.length; x++) if(r[x] === '#') px(x0 + x, y0 + y, c); });
  switch(kod){
    case 'SE': kors(FL.S, FL.Y); break;
    case 'DK': kors(FL.R, FL.W); break;
    case 'NO': kors(FL.R, FL.N, FL.W); break;
    case 'EN': f(0, 0, w, h, FL.W); f(w >> 1, 0, 1, h, FL.R); f(0, stor ? 4 : 2, w, stor ? 1 : 2, FL.R); break;
    case 'DE': hb([FL.K, FL.R, FL.D]); break;
    case 'NL': hb([FL.R, FL.W, FL.N]); break;
    case 'FR': vb([FL.B, FL.W, FL.R]); break;
    case 'IT': vb([FL.G, FL.W, FL.R]); break;
    case 'PL': hb([FL.W, FL.R]); break;
    case 'ID': hb([FL.R, FL.W]); break;
    case 'ES': { const r = Math.floor(h / 4); f(0, 0, w, h, FL.Y); f(0, 0, w, r, FL.R); f(0, h - r, w, r, FL.R); break; }
    case 'EG': hb([FL.R, FL.W, FL.K]); if(stor) rader(5, 3, ['.#.', '###', '.#.'], FL.D); else px(4, 2, FL.D); break;
    case 'TR': f(0, 0, w, h, FL.R); if(stor){ rader(2, 1, ['.###.', '##...', '#....', '#....', '#....', '##...', '.###.'], FL.W); rader(7, 3, ['.#.', '###', '.#.'], FL.W); } else rader(1, 1, ['.##', '#..', '#..', '.##'], FL.W), px(5, 2, FL.W), px(5, 3, FL.W); break;
    case 'VN': f(0, 0, w, h, FL.R); if(stor) rader(4, 2, ['..#..', '#####', '.###.', '.#.#.', '#...#'], FL.Y); else rader(3, 1, ['.#.', '###', '#.#'], FL.Y); break;
    case 'BR': { f(0, 0, w, h, FL.L); const c = (w - 1) / 2, ch = (h - 1) / 2; for(let y = 0; y < h; y++){ const half = Math.round((c - 1) * (1 - Math.abs(y - ch) / (h / 2))); f(c - half, y, half * 2 + 1, 1, FL.Y); }
      if(stor) rader(5, 3, ['.#.', '###', '.#.'], FL.N); else f(4, 2, 1, 2, FL.N); break; }
    case 'US': for(let y = 0; y < h; y++) f(0, y, w, 1, y % 2 ? FL.W : FL.R); { const cw = stor ? 6 : 4, cht = stor ? 5 : 3; f(0, 0, cw, cht, FL.N); for(let y = 1; y < cht; y += 2) for(let x = 1; x < cw; x += 2) px(x, y, FL.W); } break;
    case 'CA': { const r = stor ? 3 : 2; f(0, 0, w, h, FL.W); f(0, 0, r, h, FL.R); f(w - r, 0, r, h, FL.R);
      if(stor) rader(3, 1, ['...#...', '.#.#.#.', '.#####.', '#######', '.#####.', '..###..', '...#...'], FL.R); else rader(3, 1, ['.#.', '###', '###', '.#.'], FL.R); break; }
    default: f(0, 0, w, h, FL.W); f(0, 0, w, 1, 0xd0bc9c);
  }
  P.kontur(); return P.canvas(); }); };

// ---------- konfetti 4 × 4 ----------
const KONF = [RO, GU, GR, BL, LI, [0xffffff, CREAM, 0xd8c8ac]];
PFA.konfetti = (frame = 0) => { frame = ((frame | 0) % 12 + 12) % 12; return memo('konf|' + frame, () => { const P = A.Pix(4, 4), c = KONF[frame % 6];
  if(frame < 6){ P.rect(0, 1, 4, 2, c[1]); P.rect(0, 1, 4, 1, c[0]); P.px(3, 2, c[2]); } else { P.px(2, 0, c[0]); P.px(3, 0, c[0]); P.px(1, 1, c[0]); P.px(2, 1, c[1]); P.px(1, 2, c[1]); P.px(2, 2, c[2]); P.px(0, 3, c[1]); P.px(1, 3, c[2]); }
  return P.canvas(); }); };

// ---------- appikonen: 1024 × 1024 utan genomskinlighet ----------
// Ritas på ett rutnät där varje bildpunkt är 4 × 4 i 128 × 128 (alltså 32 × 32 rutor), så att spelaren, bollen, läktaren
// och gräset har samma pixelstorlek i hela ikonen. Förstoras ×8 till 1024.
PFA.appikon = () => memo('appikon', () => { const P = A.Pix(32, 32), T = PAL.tra, LJ = mix(G0, PAL.gras[0], 0.32), MK = mix(G0, PAL.gras[2], 0.42);
  // varm himmel i tre band, sol
  P.rect(0, 0, 32, 4, 0xffd9a0); P.rect(0, 4, 32, 3, 0xffe6b8); P.rect(0, 7, 32, 3, 0xfff2d4); P.ellips(26, 4, 2, 2, 0xfff8ec); P.px(26, 4, 0xfff0a0);
  // träläktare med publik
  P.rect(0, 8, 32, 2, T[1]); P.rect(0, 8, 32, 1, T[0]); P.rect(0, 10, 32, 1, T[4]);
  P.rect(0, 11, 32, 6, T[3]);
  const fa = [0xc23e3a, 0xf6d050, 0x67a63e, 0xfff8ec, 0x5a90dc, 0x67a63e, 0xe8604c, 0xfff8ec];
  for(let r = 0; r < 2; r++) for(let x = (r ? 1 : 0); x < 32; x += 2){ const h = hash(x, r, 5), y = 11 + r * 3; P.px(x, y, PAL.hud[(h * 5) | 0][1]); P.px(x, y + 1, fa[(h * 97 | 0) % fa.length]); P.px(x, y + 2, mix(fa[(h * 97 | 0) % fa.length], 0x2a1c1e, 0.3)); }
  P.rect(0, 17, 32, 2, T[2]); P.rect(0, 17, 32, 1, T[1]); for(let x = 3; x < 32; x += 7) P.px(x, 18, T[4]);
  // gräset i klippta band, sidlinje
  for(let y = 19; y < 32; y++) P.rect(0, y, 32, 1, ((y - 19) / 3 | 0) & 1 ? MK : LJ);
  P.rect(0, 20, 32, 1, CREAM);
  for(const [x, y] of [[3, 24], [12, 30], [22, 22], [29, 26], [8, 22]]){ P.px(x, y, PAL.gras[0]); P.px(x + 1, y, PAL.gras[2]); }
  const c = P.canvas(), g = c.getContext('2d');
  // spelaren skjuter mot betraktaren, bollen på väg ut ur bilden
  const kit = { shirt: 0x67a63e, shirt2: 0xfff8ec, shorts: 0xfff8ec, socks: 0x67a63e, pattern: 'stripes' }, look = { skin: 0, hair: 0, hairCol: 3, beard: 0 };
  const sk = PFA.skugga(12); g.drawImage(sk, 5, 26); g.drawImage(PFA.spelare(kit, look, 'kick', 0, 2), 3, 7);
  const B = A.Pix(11, 11), V = PAL.vitt; B.ellips(5, 5, 4, 4, V[0]);
  for(let y = 1; y < 10; y++) for(let x = 1; x < 10; x++) if(B.get(x, y) >= 0 && x + y > 12) B.px(x, y, x + y > 13 ? V[2] : V[1]);
  for(const [x, y] of [[5, 4], [4, 5], [5, 5], [6, 5], [5, 6], [2, 3], [2, 4], [8, 3], [8, 4], [3, 8], [4, 8], [7, 8], [5, 1], [6, 1]]) if(B.get(x, y) >= 0) B.px(x, y, 0x5e3a20);
  B.kontur(); g.drawImage(PFA.skugga(9), 20, 29); g.drawImage(B.canvas(), 19, 19);
  const P2 = A.Pix(32, 32); for(const [x, y] of [[17, 22], [16, 24], [18, 20]]) P2.px(x, y, CREAM); g.drawImage(P2.canvas(), 0, 0);
  const o = Object.assign(document.createElement('canvas'), { width: 1024, height: 1024 }), og = o.getContext('2d'); og.imageSmoothingEnabled = false;
  og.fillStyle = '#86c04a'; og.fillRect(0, 0, 1024, 1024); og.drawImage(c, 0, 0, 1024, 1024); return o; });
})();
