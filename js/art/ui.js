/* ui.js – Pixel FC: ikoner, paneler, knappar, flikar, band, resultattavla, klubbmärken, appikon och konfetti
   i Drömgården-stilen (pergament, trä, sel-out). Allt i bildpunkter; spelet förstorar ×2 med heltal.
   window.PFA: ikon(namn), IKONER (alla namn), panel(), panelMork(), knapp(farg, tryckt), flik(aktiv), band(w),
   tavla(w, h), siffra(n), kolon(), emblem(kit, form, seed), appikon(), konfetti(frame). */
(function(){
'use strict';
const A = window.ARK, PAL = A.PAL, mix = A.mix, mul = A.mul, hash = A.hash, PFA = window.PFA = window.PFA || {}, U = PFA._, memo = U.memo, Mat = U.Mat, ramp = U.ramp;
const CREAM = 0xfff8ec, G0 = PAL.gras[1];
const GU = PAL.gul, RO = PAL.rod, BL = PAL.bla, VI = [0xfffaee, 0xf4e8d6, 0xccbcb8, 0x968498], TR = [PAL.tra[0], PAL.tra[1], PAL.tra[3], PAL.tra[4]], JA = [0xf4f4f0, 0xb4bcd2, 0x767ea0, 0x4a4c70],
  GR = [0xd2ec78, 0x78be4a, 0x3f8e48, 0x27604a], MO = [0x7c6c8c, 0x463a56, 0x2c2238, 0x1e1628], OR = [0xffd078, 0xf4902e, 0xcc5630, 0x8e3434], PA = [PAL.papper[0], PAL.papper[1], PAL.papper[3], PAL.papper[4]], LI = PAL.lila;
const MORK = 0x3c3242, BRUN = 0x5e3a20;

// rader [y, x0, x1] → bildpunkter
const sp = (M, rader, id, ton) => { for(const [y, a, b] of rader) for(let x = a; x <= b; x++) M.px(x, y, id, ton); };
const STJARNA = [[2, 8, 8], [3, 7, 8], [4, 7, 9], [5, 6, 9], [6, 2, 13], [7, 3, 13], [8, 4, 12], [9, 5, 11], [10, 5, 11], [11, 4, 7], [11, 9, 12], [12, 4, 6], [12, 10, 12], [13, 3, 4], [13, 12, 13]];
const tri = (M, x, y, n, id, v) => { for(let j = -n + 1; j < n; j++) for(let i = 0; i < n - Math.abs(j); i++) M.px(v ? x - i : x + i, y + j, id); };   // liggande trekant, spets åt höger (eller vänster)

// en rund skiva på det jämna rutnätet (mitten mellan bildpunkterna), utan taggar på sidorna
const cir = (M, id, r = 6.6, cx = 7.5, cy = 7.5, ton) => { for(let y = 0; y < 16; y++) for(let x = 0; x < 16; x++) if((x - cx) * (x - cx) + (y - cy) * (y - cy) <= r * r) M.px(x, y, id, ton); };
const pt = (M, id, ton, ...xy) => { for(let i = 0; i < xy.length; i += 2) M.px(xy[i], xy[i + 1], id, ton); };
// fotbollen: skuggad kula med femhörningen i mitten och fem fläckar i kanten
const kula = (M, r = 6.6) => { const v = M.mat(VI), b = M.mat([0x6a5470, 0x463650, 0x2c2034, 0x1e1626]); cir(M, v, r); for(let y = 0; y < 16; y++) for(let x = 0; x < 16; x++) if(M.get(x, y)){ const l = (x - 7.5) + (y - 7.5) * 1.2; M.px(x, y, v, l < -4 ? 0 : l < 3 ? 1 : l < 8.5 ? 2 : 3); }
  sp(M, [[6, 7, 8], [7, 6, 9], [8, 6, 9], [9, 7, 8]], b, 1); pt(M, b, 0, 7, 6, 6, 7); sp(M, [[1, 6, 9], [2, 7, 8], [5, 1, 2], [6, 1, 2], [7, 1, 1], [5, 13, 14], [6, 13, 14], [7, 14, 14], [12, 3, 5], [13, 4, 5], [12, 10, 12], [13, 10, 11]].filter(q => M.get(q[1], q[0]) || M.get(q[2], q[0])).flatMap(([y, a, z]) => { const o = []; for(let x = a; x <= z; x++) if(M.get(x, y)) o.push([y, x, x]); return o; }), b, 1);
  pt(M, v, 2, 7, 3, 8, 4, 7, 5, 3, 7, 4, 7, 5, 7, 12, 7, 11, 7, 10, 8, 6, 10, 5, 11, 9, 10, 10, 11); };

const IK = {
  // bollmyntet: klubbens valuta, ett guldmynt med en liten fotboll i mitten
  mynt(M){ const g = M.mat(GU), v = M.mat(VI), b = M.mat(0x463650); cir(M, g); for(let y = 0; y < 16; y++) for(let x = 0; x < 16; x++){ const d = Math.hypot(x - 7.5, y - 7.5); if(d > 4.4 && d <= 5.6) M.px(x, y, g, x + y < 14 ? 2 : 1); else if(d > 3.4 && d <= 4.4) M.px(x, y, g, x + y < 14 ? 3 : 0); } cir(M, v, 3.4, 7.5, 7.5, 1); pt(M, v, 0, 6, 5, 5, 6, 7, 5); pt(M, v, 2, 9, 10, 10, 9, 8, 10, 10, 8); sp(M, [[7, 7, 8], [8, 7, 8]], b); pt(M, b, 1, 4, 7, 11, 8, 6, 10, 9, 5); pt(M, g, 0, 3, 4, 4, 3, 5, 2, 2, 5); },
  // klubbväskan: kassaskåpet, en sportbag med ett bollmynt på sidan
  kassa(M){ const bl = M.mat(BL), v = M.mat(VI), g = M.mat(GU), m = M.mat(MO); sp(M, [[3, 5, 10], [4, 4, 5], [4, 10, 11], [5, 4, 4], [5, 11, 11]], m); sp(M, [[6, 2, 13], [7, 1, 14], [8, 0, 15], [9, 0, 15], [10, 0, 15], [11, 0, 15], [12, 0, 15], [13, 1, 14]], bl); sp(M, [[6, 2, 13]], bl, 0); M.rect(2, 7, 12, 1, m, 2); M.rect(0, 9, 16, 1, v, 1); M.rect(0, 12, 16, 1, bl, 2); M.rect(1, 13, 14, 1, bl, 3); for(const x of [2, 13]) M.rect(x, 7, 1, 7, m, 1); cir(M, g, 2.6, 7.5, 10.5); pt(M, g, 0, 6, 9, 7, 9, 6, 10); pt(M, g, 2, 8, 12, 9, 11, 9, 12); pt(M, M.mat(0xa4622c), 1, 7, 10, 8, 10, 7, 11, 8, 11); },
  boll(M){ kula(M); },
  pokal(M){ const g = M.mat(GU), t = M.mat(TR), r = M.mat(RO); M.rect(3, 1, 10, 2, g); M.rect(4, 3, 8, 3, g); M.rect(5, 6, 6, 1, g); M.rect(6, 7, 4, 1, g); M.rect(7, 8, 2, 2, g, 2); M.px(7, 8, g, 1); M.rect(5, 10, 6, 1, g); M.rect(4, 11, 8, 3, t); M.rect(3, 14, 10, 1, t, 2); M.rect(3, 1, 10, 1, g, 0); M.rect(4, 2, 8, 1, g, 3); sp(M, [[2, 1, 2], [3, 1, 1], [4, 1, 1], [5, 2, 2], [6, 3, 4], [2, 13, 14], [3, 14, 14], [4, 14, 14], [5, 13, 13], [6, 11, 12]], g); M.rect(5, 3, 1, 3, g, 0); pt(M, g, 0, 6, 6); M.rect(10, 3, 2, 3, g, 2); pt(M, r, 1, 7, 4, 8, 4, 7, 5, 8, 5); pt(M, r, 0, 7, 4); M.rect(6, 12, 4, 1, g, 1); M.px(6, 12, g, 0); },
  sko(M){ const r = M.mat(RO), m = M.mat(MO), v = M.mat(CREAM), j = M.mat(JA); sp(M, [[2, 1, 5], [3, 1, 6], [4, 1, 6], [5, 1, 7], [6, 1, 8], [7, 1, 10], [8, 1, 12], [9, 1, 13], [10, 1, 14], [11, 1, 14]], r); M.rect(1, 12, 14, 1, v, 1); M.rect(1, 2, 5, 1, m, 1); M.rect(1, 3, 1, 5, m, 1); for(const x of [2, 5, 10, 13]) M.rect(x, 13, 1, 2, j, 1); pt(M, v, 1, 6, 5, 7, 6, 8, 7, 5, 6, 6, 7, 7, 8); pt(M, r, 3, 7, 5, 8, 6, 9, 7); sp(M, [[10, 4, 5], [9, 5, 6], [8, 3, 4], [11, 3, 4]], M.mat(GU[1])); sp(M, [[8, 10, 11], [9, 11, 12]], r, 0); sp(M, [[11, 6, 14]], r, 2); },
  visselpipa(M){ const g = M.mat(GU), m = M.mat(MORK), r = M.mat(RO); cir(M, g, 4.6, 6, 9.5); M.rect(6, 5, 9, 4, g); M.rect(6, 5, 9, 1, g, 0); M.rect(11, 8, 4, 1, g, 2); M.rect(9, 6, 2, 2, m); M.px(9, 7, r, 1); cir(M, g, 2.3, 5.5, 9.5, 2); cir(M, g, 1.2, 5.5, 9.5, 0); M.rect(14, 5, 1, 3, g, 3); sp(M, [[4, 4, 5], [3, 3, 4], [2, 1, 3], [1, 1, 1], [3, 0, 0], [4, 0, 1]], r); },
  troja(M){ const g = M.mat(GR), v = M.mat(VI); sp(M, [[1, 4, 5], [1, 10, 11], [2, 2, 13], [3, 1, 14], [4, 0, 15], [5, 0, 15], [6, 0, 3], [6, 12, 15], [7, 1, 2], [7, 13, 14]], g); M.rect(3, 4, 10, 11, g); for(const x of [5, 7, 8, 10]) M.rect(x, x === 7 || x === 8 ? 4 : 3, 1, 12, v, x === 5 ? 1 : x === 10 ? 2 : 1); sp(M, [[1, 6, 6], [1, 9, 9], [2, 6, 9], [3, 7, 8]], v, 1); pt(M, M.mat(0x2c2034), 1, 7, 2, 8, 2, 7, 1, 8, 1); M.rect(3, 14, 10, 1, g, 3); pt(M, v, 1, 0, 6, 1, 6, 1, 7, 2, 7, 14, 6, 15, 6, 13, 7, 14, 7); M.rect(3, 6, 1, 8, g, 0); M.rect(12, 6, 1, 9, g, 3); M.px(4, 7, g, 0); },
  stjarna(M){ const g = M.mat(GU); sp(M, [[1, 7, 8], [2, 7, 8], [3, 6, 9], [4, 6, 9], [5, 5, 10], [6, 1, 14], [7, 2, 13], [8, 3, 12], [9, 4, 11], [10, 4, 11], [11, 3, 12], [12, 3, 6], [12, 9, 12], [13, 2, 5], [13, 10, 13], [14, 2, 3], [14, 12, 13]], g); sp(M, [[4, 6, 7], [5, 6, 7], [7, 4, 6], [8, 5, 6]], g, 0); sp(M, [[8, 9, 11], [9, 9, 11], [10, 9, 11], [11, 10, 12]], g, 2); },
  las(M){ const g = M.mat(GU), j = M.mat(JA), m = M.mat(MORK); sp(M, [[0, 5, 10], [1, 4, 11], [2, 3, 5], [2, 10, 12], [3, 3, 4], [3, 11, 12], [4, 3, 4], [4, 11, 12], [5, 3, 4], [5, 11, 12]], j); M.rect(2, 6, 12, 9, g); M.rect(2, 6, 12, 1, g, 0); M.rect(2, 14, 12, 1, g, 3); M.rect(12, 7, 1, 7, g, 2); M.rect(6, 8, 4, 2, m); M.rect(7, 10, 2, 3, m); pt(M, g, 0, 3, 8, 3, 9); },
  gava(M){ const r = M.mat(RO), g = M.mat(GU); M.rect(2, 7, 12, 8, r); M.rect(1, 4, 14, 3, r); M.rect(1, 4, 14, 1, r, 0); M.rect(2, 7, 12, 1, r, 3); M.rect(6, 4, 4, 11, g); M.rect(6, 4, 1, 11, g, 0); M.rect(9, 4, 1, 11, g, 2); M.rect(6, 7, 4, 1, g, 3); sp(M, [[0, 3, 5], [1, 2, 6], [2, 2, 3], [2, 6, 7], [3, 3, 7], [0, 10, 12], [1, 9, 13], [2, 8, 9], [2, 12, 13], [3, 8, 12]], g); pt(M, g, 3, 7, 3, 8, 3); pt(M, r, 0, 3, 9, 3, 10); pt(M, r, 2, 12, 12, 12, 13, 11, 13); pt(M, M.mat(CREAM), 1, 11, 9, 4, 12); },
  butik(M){ const g = M.mat(GR), v = M.mat(VI), gu = M.mat(GU); M.rect(2, 5, 12, 10, g); M.rect(2, 5, 12, 2, g, 0); M.rect(2, 7, 12, 1, g, 3); sp(M, [[1, 6, 9], [2, 5, 5], [2, 10, 10], [3, 5, 5], [3, 10, 10], [4, 5, 5], [4, 10, 10]], v); pt(M, v, 1, 5, 5, 10, 5, 5, 6, 10, 6); cir(M, gu, 2.6, 7.5, 10.5); pt(M, gu, 0, 6, 9, 7, 9, 6, 10); pt(M, gu, 2, 8, 12, 9, 12, 9, 11); pt(M, M.mat(0xa4622c), 1, 7, 10, 8, 10, 7, 11, 8, 11); M.rect(2, 14, 12, 1, g, 3); },
  kugghjul(M){ const j = M.mat(JA); for(const [x, y, w, h] of [[6, 0, 4, 16], [0, 6, 16, 4]]) M.rect(x, y, w, h, j); for(const [x, y] of [[2, 2], [11, 2], [2, 11], [11, 11]]) M.rect(x, y, 3, 3, j); cir(M, j, 5.7); for(let y = 0; y < 16; y++) for(let x = 0; x < 16; x++){ const d = Math.hypot(x - 7.5, y - 7.5); if(d < 4.4) M.px(x, y, j, x + y < 13 ? 2 : x + y > 17 ? 0 : 1); } cir(M, j, 3.1, 7.5, 7.5, 3); cir(M, 0, 2.2); },
  kalender(M){ const p = M.mat(PA), r = M.mat(RO), j = M.mat(JA), m = M.mat(mix(MORK, PAL.papper[3], 0.4)), g = M.mat(GR[1]); M.rect(2, 3, 12, 11, p); M.rect(2, 3, 12, 3, r); M.rect(4, 1, 2, 4, j); M.rect(10, 1, 2, 4, j);
    for(const y of [7, 9, 11]) for(const x of [4, 7, 10]) M.rect(x, y, 2, 1, m); M.rect(7, 9, 2, 1, r); M.rect(10, 11, 2, 1, g); },
  kon(M){ const o = M.mat(OR), v = M.mat(VI), P = [1, 1, 2, 2, 2, 3, 3, 4, 4, 4, 5, 5]; P.forEach((hw, j) => { const m = (j >= 3 && j <= 4) || (j >= 7 && j <= 8) ? v : o; for(let x = 8 - hw; x < 8 + hw; x++){ const u = (x - 8 + hw) / (hw * 2); M.px(x, 1 + j, m, u < 0.26 ? 0 : u < 0.62 ? 1 : 2); } }); M.rect(1, 13, 14, 2, o); M.rect(1, 13, 14, 1, o, 0); M.rect(1, 14, 14, 1, o, 3); },
  hammare(M){ const j = M.mat(JA), t = M.mat(TR), r = M.mat(RO); M.rect(7, 5, 3, 10, t); M.rect(7, 5, 1, 10, t, 0); M.rect(9, 5, 1, 10, t, 2); M.rect(7, 11, 3, 4, r); M.rect(7, 5, 3, 1, t, 3); sp(M, [[1, 5, 12], [2, 4, 14], [3, 4, 15], [4, 4, 12], [4, 14, 15], [5, 15, 15]], j); M.rect(1, 1, 3, 4, j); M.rect(1, 1, 1, 4, j, 0); M.rect(3, 1, 1, 4, j, 3); M.rect(5, 1, 7, 1, j, 0); M.rect(4, 4, 9, 1, j, 2); },
  tabell(M){ const p = M.mat(PA), t = M.mat(TR), m = M.mat(mix(MORK, PAL.papper[2], 0.35)); M.rect(1, 1, 14, 14, t); M.rect(2, 2, 12, 12, p, 1); M.rect(2, 2, 12, 1, p, 0); M.rect(13, 3, 1, 11, p, 2); M.rect(2, 13, 12, 1, p, 2); [[3, GU, 6], [6, JA, 5], [9, OR, 5], [12, RO, 3]].forEach(([y, c, w], i) => { const q = M.mat(c); M.rect(3, y, 2, i < 3 ? 2 : 1, q, 1); M.px(3, y, q, 0); if(i < 3) M.px(4, y + 1, q, 2); M.rect(6, y, w, 1, m); if(i < 3) M.rect(6, y + 2, 7, 1, p, 2); M.px(12, y, m); }); },
  spela(M){ kula(M); const g = M.mat(GR); sp(M, [[3, 5, 6], [4, 5, 8], [5, 5, 10], [6, 5, 11], [7, 5, 12], [8, 5, 12], [9, 5, 11], [10, 5, 10], [11, 5, 8], [12, 5, 6]], M.mat(0x27604a)); sp(M, [[4, 6, 7], [5, 6, 8], [6, 6, 10], [7, 6, 11], [8, 6, 11], [9, 6, 10], [10, 6, 8], [11, 6, 7]], g, 1); sp(M, [[4, 6, 7], [5, 6, 6], [6, 6, 6], [7, 6, 6]], g, 0); },
  paus(M){ const v = M.mat(VI); M.rect(3, 2, 4, 12, v); M.rect(9, 2, 4, 12, v); },
  snabb(M){ const g = M.mat(GU); tri(M, 2, 8, 6, g); tri(M, 8, 8, 6, g); },
  pil_upp(M){ const g = M.mat(GR); for(let j = 0; j < 6; j++) M.rect(8 - j - 1, 2 + j, (j + 1) * 2, 1, g); M.rect(6, 8, 4, 6, g); },
  pil_ner(M){ const r = M.mat(RO); for(let j = 0; j < 6; j++) M.rect(8 - j - 1, 13 - j, (j + 1) * 2, 1, r); M.rect(6, 2, 4, 6, r); },
  hjarta(M){ const r = M.mat(RO); sp(M, [[2, 3, 5], [2, 10, 12], [3, 2, 6], [3, 9, 13], [4, 1, 14], [5, 1, 14], [6, 1, 14], [7, 1, 14], [8, 2, 13], [9, 3, 12], [10, 4, 11], [11, 5, 10], [12, 6, 9], [13, 7, 8]], r); pt(M, r, 0, 4, 3, 3, 4, 2, 5, 3, 5, 10, 3, 11, 3); pt(M, M.mat(CREAM), 1, 4, 4, 3, 5); sp(M, [[8, 11, 12], [9, 10, 11], [10, 9, 10], [7, 12, 13]], r, 2); },
  blixt(M){ sp(M, [[1, 8, 12], [2, 7, 11], [3, 6, 10], [4, 5, 9], [5, 4, 8], [6, 4, 12], [7, 5, 11], [8, 7, 10], [9, 6, 9], [10, 5, 8], [11, 4, 7], [12, 4, 6], [13, 3, 5], [14, 3, 3]], M.mat(GU)); },
  skold(M){ const b = M.mat(BL), v = M.mat(VI), j = M.mat(JA); sp(M, [[2, 2, 13], [3, 2, 13], [4, 2, 13], [5, 2, 13], [6, 2, 13], [7, 2, 13], [8, 2, 13], [9, 3, 12], [10, 3, 12], [11, 4, 11], [12, 5, 10], [13, 6, 9], [14, 7, 8]], j);
    sp(M, [[3, 3, 12], [4, 3, 12], [5, 3, 12], [6, 3, 12], [7, 3, 12], [8, 3, 12], [9, 4, 11], [10, 4, 11], [11, 5, 10], [12, 6, 9], [13, 7, 8]], b, 1); M.rect(7, 3, 2, 11, v, 1); M.rect(3, 6, 10, 2, v, 1); M.rect(3, 3, 4, 1, b, 0); },
  svard(M){ const j = M.mat(JA), g = M.mat(GU), t = M.mat(TR); M.linje(12, 2, 6, 8, j, 2, 2); M.px(13, 1, j); M.px(14, 1, j); M.px(14, 2, j); M.linje(3, 6, 9, 12, g, 2, 1); M.linje(4, 10, 2, 12, t, 2, 2); M.rect(1, 13, 2, 2, g); },
  vag(M){ const g = M.mat(GU), j = M.mat(JA); M.rect(7, 2, 2, 11, g); M.rect(4, 13, 8, 1, g, 2); M.rect(2, 3, 12, 1, g); M.px(7, 1, g); M.px(8, 1, g);
    for(const x of [2, 13]){ M.px(x, 4, j); M.px(x, 5, j); M.px(x - 1, 6, j); M.px(x + 1, 6, j); } M.rect(0, 7, 5, 1, j); M.rect(1, 8, 3, 1, j, 2); M.rect(11, 7, 5, 1, j); M.rect(12, 8, 3, 1, j, 2); },
  fler(M){ for(const [x, y, r] of [[1, 8, RO], [9, 8, BL], [5, 1, GU]]){ const m = M.mat(r); M.rect(x, y, 6, 7, m, 1); M.rect(x, y, 6, 2, m, 0); M.rect(x + 5, y + 2, 1, 5, m, 2); M.rect(x, y + 6, 6, 1, m, 3); M.rect(x + 1, y + 3, 3, 2, M.mat(CREAM)); M.px(x + 3, y + 4, m, 2); } },
  dela(M){ const v = M.mat(VI), b = M.mat(BL); M.linje(4, 8, 11, 3, v, 1, 2); M.linje(4, 8, 11, 12, v, 1, 2); M.rect(2, 6, 4, 4, b); M.rect(10, 1, 4, 4, b); M.rect(10, 11, 4, 4, b); },
  notis(M){ const g = M.mat(GU), r = M.mat(RO); M.rect(7, 1, 2, 1, g); sp(M, [[2, 6, 9], [3, 5, 10], [4, 4, 11], [5, 4, 11], [6, 4, 11], [7, 4, 11], [8, 4, 11], [9, 3, 12], [10, 2, 13], [11, 2, 13]], g); M.rect(7, 12, 2, 2, g, 2); M.rect(2, 11, 12, 1, g, 2); M.rect(11, 1, 4, 4, r); M.px(12, 2, M.mat(CREAM)); },
  ljud(M){ const j = M.mat(JA), v = M.mat(VI); M.rect(2, 6, 3, 4, j); M.rect(5, 5, 1, 6, j); M.rect(6, 4, 1, 8, j); M.rect(7, 3, 1, 10, j); M.rect(8, 2, 1, 12, j); sp(M, [[6, 10, 10], [7, 11, 11], [8, 11, 11], [9, 10, 10], [4, 12, 12], [5, 13, 13], [6, 14, 14], [7, 14, 14], [8, 14, 14], [9, 14, 14], [10, 13, 13], [11, 12, 12]], v); },
  musik(M){ const l = M.mat(LI); M.rect(5, 2, 9, 2, l); M.rect(5, 4, 2, 8, l); M.rect(12, 4, 2, 7, l); M.ellips(4, 12, 2, 1, l); M.rect(3, 11, 3, 3, l); M.ellips(11, 11, 2, 1, l); M.rect(10, 10, 3, 3, l); },
  sprak(M){ const b = M.mat(PAL.vatten), g = M.mat(GR); cir(M, b); sp(M, [[2, 5, 8], [3, 3, 8], [4, 3, 7], [5, 2, 7], [6, 3, 5], [7, 4, 5], [5, 11, 13], [6, 10, 13], [7, 9, 13], [8, 10, 13], [9, 11, 12], [9, 5, 7], [10, 5, 8], [11, 6, 8], [12, 6, 7]], g, 1); pt(M, g, 0, 5, 2, 4, 3, 5, 3, 3, 4, 11, 5, 10, 6, 5, 9); pt(M, g, 2, 7, 5, 5, 7, 13, 8, 12, 9, 8, 11, 7, 12); },
  guld(M){ const g = M.mat(GU), r = M.mat(RO[3]); M.rect(1, 1, 14, 14, g); M.rect(3, 3, 10, 10, r); sp(M, [[4, 8, 8], [5, 7, 8], [6, 4, 11], [7, 5, 11], [8, 6, 10], [9, 6, 10], [10, 5, 7], [10, 9, 11], [11, 5, 5], [11, 11, 11]], g, 1); M.px(8, 5, g, 0); M.px(7, 7, g, 0);
    for(const [x, y] of [[1, 1], [14, 1], [1, 14], [14, 14]]) M.px(x, y, 0); },
  scout(M){ const m = M.mat(MO), j = M.mat(JA), gl = M.mat(PAL.vatten), g = M.mat(GU); for(const x of [1, 9]){ M.rect(x + 1, 1, 4, 3, m); M.rect(x + 1, 4, 4, 1, g, 1); M.rect(x, 5, 6, 9, m); M.rect(x, 5, 1, 9, m, 0); M.rect(x + 5, 5, 1, 9, m, 3); M.rect(x + 1, 9, 4, 4, gl); M.rect(x + 1, 9, 4, 4, gl, 2); M.rect(x + 1, 9, 3, 2, gl, 1); pt(M, gl, 0, x + 1, 9, x + 2, 9, x + 1, 10); M.px(x + 1, 9, M.mat(CREAM)); M.rect(x + 1, 8, 4, 1, m, 3); } M.rect(7, 5, 2, 4, j); M.rect(7, 6, 2, 1, j, 2); },
  akademi(M){ const b = M.mat(BL), g = M.mat(GU); M.rect(3, 8, 10, 5, b); M.rect(3, 12, 10, 1, b, 3); M.rect(3, 8, 10, 1, b, 3); sp(M, [[2, 7, 8], [3, 5, 10], [4, 3, 12], [5, 1, 14], [6, 1, 14], [7, 3, 12], [8, 5, 10], [9, 7, 8]], b, 1); sp(M, [[2, 7, 8], [3, 5, 7], [4, 3, 5], [5, 1, 3]], b, 0); sp(M, [[7, 10, 12], [8, 8, 10], [9, 7, 8], [6, 12, 14]], b, 2); pt(M, g, 1, 7, 5, 8, 5, 9, 5, 10, 6, 11, 6, 12, 6, 13, 7, 13, 8, 13, 9); M.rect(12, 10, 3, 4, g); pt(M, g, 3, 12, 11, 13, 11, 14, 11); },
  tranare(M){ const r = M.mat(RO), v = M.mat(VI); sp(M, [[3, 4, 8], [4, 2, 10], [5, 1, 11], [6, 1, 12], [7, 1, 12], [8, 1, 12], [9, 1, 12], [10, 1, 12]], r); sp(M, [[4, 7, 9], [5, 7, 11], [6, 7, 12], [7, 7, 12], [8, 7, 12]], v, 1); pt(M, v, 2, 12, 7, 12, 8, 11, 8, 10, 8); sp(M, [[6, 9, 10], [7, 9, 10]], M.mat(GR[2])); sp(M, [[4, 3, 5], [5, 2, 3], [6, 2, 2]], r, 0); pt(M, r, 3, 6, 5, 6, 6, 6, 7, 6, 8); pt(M, r, 1, 6, 2, 5, 2); sp(M, [[9, 7, 15], [10, 6, 15], [11, 8, 15]], r, 1); sp(M, [[9, 7, 14]], r, 0); sp(M, [[11, 8, 15], [10, 1, 6]], r, 2); },
  kiosk(M){ const t = M.mat(TR), m = M.mat(MORK), r = M.mat(RO), v = M.mat(VI), g = M.mat(GU); M.rect(2, 5, 12, 10, t); for(let x = 3; x < 14; x += 3) M.rect(x + 1, 11, 1, 4, t, 2); M.rect(4, 6, 8, 4, m); M.rect(5, 8, 2, 2, r, 1); M.rect(8, 7, 1, 3, g, 1); M.rect(10, 8, 1, 2, v, 1); M.rect(1, 10, 14, 1, t, 0); M.rect(1, 11, 14, 1, t, 3); for(let x = 0; x < 16; x++){ const q = (x >> 1) & 1 ? v : r; M.px(x, 1, q, 0); M.rect(x, 2, 1, 3, q, 1); M.px(x, 5, q, 2); } for(let x = 0; x < 16; x += 4) M.rect(x, 6, 2, 1, r, 2); },
  klubbhus(M){ const r = M.mat(PAL.tak), p = M.mat(PA), t = M.mat(TR), g = M.mat(GU), v = M.mat(VI), gr = M.mat(GR); M.rect(2, 7, 12, 8, p); M.rect(2, 7, 12, 1, p, 3); M.rect(11, 0, 2, 4, M.mat([PAL.sten[0], PAL.sten[1], PAL.sten[2]])); for(let j = 0; j < 6; j++){ M.rect(5 - j, 1 + j, 6 + j * 2, 1, r, j % 2 ? 1 : 0); if(j % 2) for(let x = 5 - j + 2; x < 11 + j; x += 3) M.px(x, 1 + j, r, 2); } M.rect(0, 6, 16, 1, r, 3); M.rect(6, 9, 4, 6, t); M.rect(7, 10, 2, 5, t, 2); M.px(8, 12, g, 0); for(const x of [3, 11]){ M.rect(x, 9, 2, 3, g, 1); M.px(x, 9, g, 0); M.rect(x, 12, 2, 1, v, 1); } pt(M, gr, 1, 2, 14, 3, 14, 3, 13, 12, 14, 13, 14, 12, 13); pt(M, gr, 0, 3, 13, 12, 13); },
  tribun(M){ const t = M.mat(TR), s = M.mat(PAL.skiffer); const F = [RO, BL, GU, GR, VI, LI]; for(const [y, x0] of [[3, 6], [7, 3], [11, 0]]){ M.rect(x0, y + 3, 16 - x0, 1, t, 0); M.rect(x0, y + 4, 16 - x0, y === 11 ? 1 : 1, t, 2); let k = y; for(let x = x0 + 1; x < 15; x += 3){ const f = M.mat(F[k++ % 6]), h = M.mat(PAL.hud[k % 5]); M.rect(x, y + 1, 2, 2, f, 1); M.px(x, y + 1, f, 0); M.rect(x, y - 1, 2, 2, h, 1); M.rect(x, y - 1, 2, 1, M.mat([0x643c28, 0xf6cc58, 0x40344c, 0xec8432][k % 4])); } } M.rect(3, 0, 13, 1, s, 0); M.rect(3, 1, 13, 1, s, 1); },
  ljus(M){ const j = M.mat(JA), m = M.mat(MO), g = M.mat(GU); M.rect(7, 8, 2, 6, j); M.rect(4, 14, 8, 1, j, 2); M.rect(5, 13, 6, 1, j); M.rect(1, 1, 14, 7, m); for(const y of [2, 5]) for(const x of [2, 6, 11]){ M.rect(x, y, 3, 2, g, 1); M.px(x, y, g, 0); M.px(x + 1, y, M.mat(CREAM)); M.px(x + 2, y + 1, g, 2); } },
  parkering(M){ const r = M.mat(RO), gl = M.mat(PAL.vatten), m = M.mat(MO), g = M.mat(GU), j = M.mat(JA); sp(M, [[2, 4, 11], [3, 3, 12], [4, 3, 12], [5, 2, 13], [6, 2, 13]], r); sp(M, [[3, 5, 10], [4, 4, 11], [5, 4, 11], [6, 4, 11]], gl, 1); sp(M, [[3, 5, 6], [4, 4, 5], [5, 4, 4]], gl, 0); sp(M, [[6, 8, 11]], gl, 2); M.rect(1, 7, 14, 6, r); M.rect(1, 7, 14, 1, r, 0); M.rect(1, 12, 14, 1, r, 3); M.rect(2, 13, 3, 2, m); M.rect(11, 13, 3, 2, m); for(const x of [2, 12]){ M.rect(x, 8, 2, 2, g, 1); M.px(x, 8, M.mat(CREAM)); } M.rect(5, 9, 6, 2, m, 2); M.rect(5, 9, 6, 1, j, 2); M.rect(6, 11, 4, 1, j, 0); },
  fanshop(M){ const g = M.mat(GR), v = M.mat(VI); for(let y = 0; y < 4; y++) for(let x = 1; x < 15; x++) M.px(x, 1 + y, ((x - 1) / 2 | 0) & 1 ? v : g, y === 0 ? 0 : y === 3 ? 2 : 1); for(const [x0, h] of [[1, 9], [10, 7]]){ for(let y = 0; y < h; y++) for(let i = 0; i < 5; i++) M.px(x0 + i, 5 + y, (y >> 1) & 1 ? v : g, i === 0 ? 0 : i === 4 ? 2 : 1); for(let i = 0; i < 5; i += 2) M.px(x0 + i, 5 + h, g, 2); } M.rect(1, 5, 14, 1, g, 3); },
  stopp(M){ const r = M.mat(RO), v = M.mat(VI); cir(M, v, 7); cir(M, r, 6, 7.5, 7.5, 1); pt(M, r, 0, 4, 3, 5, 3, 3, 4, 6, 2, 3, 5); pt(M, r, 2, 11, 12, 12, 11, 10, 12, 12, 10, 9, 13); M.rect(4, 6, 8, 4, v, 1); M.rect(4, 6, 8, 1, v, 0); M.rect(4, 9, 8, 1, v, 2); }
};
PFA.IKONER = Object.keys(IK);
PFA.ikon = namn => { if(!IK[namn]) namn = 'boll'; return memo('ikon|' + namn, () => { const M = Mat(16, 16); IK[namn](M); return M.canvas(); }); };

// ---------- paneler ----------
function hornlos(P, w, h){ for(const [x, y] of [[0, 0], [w - 1, 0], [0, h - 1], [w - 1, h - 1]]) P.d[y * w + x] = -1; }
// träramen: 2 bildpunkter bred list med ljus överkant och skuggad underkant, mässingsbeslag i hörnen och en skugga från listen
// in på pappret. Mitten (8..15) är slät så att rutan kan 9-delas.
PFA.panel = () => memo('panel', () => { const P = A.Pix(24, 24), p = PAL.papper, t = PAL.tra, k = 0x3a2028, g = PAL.gul;
  P.rect(0, 0, 24, 24, k); P.rect(1, 1, 22, 22, t[1]); P.rect(1, 1, 22, 1, t[0]); P.rect(1, 1, 1, 22, t[0]); P.rect(2, 22, 21, 1, t[3]); P.rect(22, 2, 1, 21, t[3]); P.rect(2, 21, 20, 1, t[2]); P.rect(21, 2, 1, 20, t[2]);
  P.rect(3, 3, 18, 18, t[4]); P.rect(4, 4, 17, 17, p[1]); P.rect(4, 4, 17, 1, p[3]); P.rect(4, 4, 1, 17, p[3]); P.rect(5, 5, 16, 1, mix(p[1], p[2], 0.7)); P.rect(5, 5, 1, 16, mix(p[1], p[2], 0.7)); P.rect(20, 5, 1, 16, p[0]); P.rect(5, 20, 16, 1, p[0]); P.px(20, 4, p[3]); P.px(4, 20, p[3]);
  for(const [sx, sy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) for(let y = 0; y < 5; y++) for(let x = 0; x < 5; x++){ if(x + y > 5 || (x === 0 && y === 0)) continue; const X = sx ? 23 - x : x, Y = sy ? 23 - y : y, kant = x === 0 || y === 0;   // beslagen
      P.px(X, Y, kant ? k : x + y === 5 ? g[3] : (x === 1 || y === 1) ? ((sy && y === 1) || (sx && x === 1) ? g[2] : g[0]) : g[1]); if(x === 2 && y === 2) P.px(X, Y, g[3]); }
  hornlos(P, 24, 24); return P.canvas(); });
PFA.panelMork = () => memo('panelMork', () => { const P = A.Pix(24, 24), t = PAL.tra, k = 0x2c1820;
  P.rect(0, 0, 24, 24, k); P.rect(1, 1, 22, 22, t[2]);
  for(const y of [6, 17]){ P.rect(1, y, 22, 1, t[3]); P.rect(1, y + 1, 22, 1, mix(t[2], t[1], 0.42)); }                      // plankskarvarna
  for(const [x, y, w] of [[2, 4, 4], [17, 4, 3], [3, 19, 3], [18, 19, 4]]) P.rect(x, y, w, 1, mix(t[2], t[3], 0.45));      // ådringen, bara i hörnen
  P.rect(1, 1, 22, 1, t[0]); P.rect(1, 2, 22, 1, t[1]); P.rect(1, 2, 1, 20, t[1]); P.rect(1, 22, 22, 1, t[4]); P.rect(1, 21, 22, 1, t[3]); P.rect(22, 2, 1, 20, t[3]);
  for(const [x, y] of [[3, 3], [20, 3], [3, 20], [20, 20]]){ P.px(x, y, PAL.gul[1]); P.px(x - 1, y, PAL.gul[0]); P.px(x, y + 1, PAL.gul[3]); P.px(x + 1, y, PAL.gul[2]); P.px(x + 1, y + 1, t[4]); }
  P.px(1, 1, k); P.px(22, 1, k); P.px(1, 22, k); P.px(22, 22, k); hornlos(P, 24, 24); return P.canvas(); });

// ---------- knappar: [glans, yta, skuggkant, läpp, kontur] ----------
const KN = { gron: [0xc8ea74, 0x74bc48, 0x54a048, 0x2f7044, 0x1f4a40], gul: [0xfff6ac, 0xfad24a, 0xe8b03c, 0xb06a30, 0x6c3a30], rod: [0xffb090, 0xec5e4a, 0xcc4246, 0x8a2840, 0x54182e],
  bla: [0xbce6ff, 0x5a96e4, 0x4274c8, 0x2a4486, 0x1a2856], tra: [PAL.tra[0], PAL.tra[1], mix(PAL.tra[1], PAL.tra[2], 0.6), PAL.tra[3], 0x34202a] };
PFA.knapp = (farg = 'gron', tryckt = false) => { if(!KN[farg]) farg = 'gron'; tryckt = !!tryckt; return memo('knapp|' + farg + '|' + tryckt, () => { const P = A.Pix(24, 16), c = KN[farg], y0 = tryckt ? 2 : 0, yb = tryckt ? 13 : 11;
  for(let y = y0; y < 16; y++){ const ins = y === y0 || y === 15 ? 2 : y === y0 + 1 || y === 14 ? 1 : 0; P.rect(ins, y, 24 - ins * 2, 1, c[4]); }
  for(let y = y0 + 1; y <= 14; y++){ const ins = y === y0 + 1 || y === 14 ? 2 : 1, j = y - y0;
    P.rect(ins, y, 24 - ins * 2, 1, y > yb + 1 ? c[3] : y === yb + 1 ? mix(c[3], c[2], 0.3) : j === 1 ? c[0] : j === 2 ? mix(c[1], c[0], 0.5) : j <= 4 ? mix(c[1], c[0], 0.16) : y === yb ? c[2] : c[1]); }
  P.rect(1, y0 + 2, 1, yb - y0 - 2, mix(c[1], c[0], 0.6)); P.rect(22, y0 + 3, 1, yb - y0 - 2, c[2]);
  P.px(3, y0 + 2, CREAM); P.px(4, y0 + 2, mix(c[0], CREAM, 0.5)); P.px(2, y0 + 3, mix(c[0], CREAM, 0.5));                  // glansen
  return P.canvas(); }); };
PFA.flik = (aktiv = false) => { aktiv = !!aktiv; return memo('flik|' + aktiv, () => { const P = A.Pix(24, 14), y0 = aktiv ? 0 : 2, k = aktiv ? 0x5c3228 : 0x34202a, r = aktiv ? [PAL.papper[0], PAL.papper[1], PAL.papper[2]] : [PAL.tra[1], PAL.tra[2], PAL.tra[3]];
  for(let y = y0; y < 14; y++){ const ins = y === y0 ? 2 : y === y0 + 1 ? 1 : 0; P.rect(ins, y, 24 - ins * 2, 1, k); }
  for(let y = y0 + 1; y < 14; y++){ const ins = y === y0 + 1 ? 2 : 1; P.rect(ins, y, 24 - ins * 2, 1, y === y0 + 1 ? r[0] : r[1]); }
  P.rect(22, y0 + 3, 1, 14 - y0 - 3, r[2]); P.rect(1, y0 + 3, 1, 14 - y0 - 3, r[0]); if(aktiv) P.rect(2, 1, 20, 1, PAL.gul[1]);
  if(!aktiv){ P.rect(0, 13, 24, 1, k); P.rect(1, 12, 22, 1, r[2]); }
  return P.canvas(); }); };
// rubrikband i rött tyg med vikta ändar
PFA.band = (w = 96) => { w = Math.max(28, w | 0); return memo('band|' + w, () => { const P = A.Pix(w, 14), r = [0xffb090, 0xec5e4a, 0xc03844, 0x82263e, 0x54182e];
  for(const v of [0, 1]){ const X = i => v ? w - 1 - i : i;                      // ändarna, bakom bandet
    for(let y = 4; y < 13; y++){ const hack = Math.max(0, 3 - Math.abs(y - 8)); for(let i = 1 + hack; i < 9; i++) P.px(X(i), y, y === 4 ? r[2] : r[3]); }
    for(let i = 6; i < 9; i++) for(let y = 11; y < 13; y++) P.px(X(i), y, r[4]); }
  P.rect(6, 1, w - 12, 10, r[1]); P.rect(6, 1, w - 12, 1, r[0]); P.rect(6, 10, w - 12, 1, r[2]); P.rect(6, 2, 1, 8, r[0]); P.rect(w - 7, 2, 1, 9, r[2]);
  for(let x = 9; x < w - 9; x += 3){ P.px(x, 3, mix(r[1], CREAM, 0.55)); P.px(x, 8, mix(r[1], CREAM, 0.55)); }
  P.kontur(); return P.canvas(); }); };
// resultattavlan: mörkt trä med en rad tända lampor
PFA.tavla = (w = 64, h = 20) => { w = Math.max(16, w | 0); h = Math.max(12, h | 0); return memo('tavla|' + w + '|' + h, () => { const P = A.Pix(w, h), t = [PAL.tra[1], PAL.tra[2], PAL.tra[3], PAL.tra[4]], inne = 0x2a2036;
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
// Ritas på 64 × 64 rutor (×16), så att spelaren, bollen, publiken och gräset har samma pixelstorlek i hela ikonen.
PFA.appikon = () => memo('appikon', () => { const N = 64, P = A.Pix(N, N), T = PAL.tra, LJ = mix(G0, PAL.gras[0], 0.45), MK = mix(G0, PAL.gras[2], 0.35), r = A.rng ? A.rng(11) : null;
  // varm kvällshimmel i fyra band och strålkastare
  [[0, 5, 0xffb866], [5, 4, 0xffcb7a], [9, 4, 0xffdd96], [13, 4, 0xffecb8]].forEach(([y, h, c]) => P.rect(0, y, N, h, c));
  // läktaren: tre rader publik i klubbens färger, mörkare längre bort
  P.rect(0, 11, N, 2, PAL.tak[1]); P.rect(0, 11, N, 1, PAL.tak[0]); P.rect(0, 13, N, 1, PAL.tak[3]); P.rect(0, 14, N, 24, 0x4c2e3c);
  const fa = [PAL.rod, PAL.gul, [0xd2ec78, 0x78be4a, 0x3f8e48], PAL.vitt, PAL.bla, [0xd2ec78, 0x78be4a, 0x3f8e48], PAL.vitt], ha = [0x643c28, 0xf6cc58, 0x40344c, 0xec8432, 0xd4d0dc];
  for(let R = 0; R < 3; R++) for(let k = -1; k < 11; k++){ const x = k * 6 + (R & 1) * 3 + 1, y = 15 + R * 7, h = hash(k, R, 5), f = fa[(h * 97 | 0) % fa.length], hu = PAL.hud[(h * 5) | 0], m = (2 - R) * 0.16, q = c => mix(c, 0x4c2e3c, m), upp = hash(k, R, 9) < 0.5;
    P.rect(x, y, 4, 2, q(ha[(h * 53 | 0) % 5])); P.rect(x, y + 1, 4, 3, q(hu[1])); P.rect(x, y + 1, 4, 1, q(ha[(h * 53 | 0) % 5])); P.rect(x + 3, y + 2, 1, 2, q(hu[2])); P.px(x + 1, y + 2, 0x3a2430); P.px(x + 2, y + 2, 0x3a2430); P.rect(x - 1, y + 4, 6, 4, q(f[1])); P.rect(x - 1, y + 4, 6, 1, q(f[0])); P.rect(x + 4, y + 5, 1, 3, q(f[2]));
    if(upp){ P.rect(x - 1, y + 1, 1, 3, q(hu[1])); P.rect(x + 4, y + 1, 1, 3, q(hu[2])); } }
  // sargen
  P.rect(0, 37, N, 5, 0xfff4dc); P.rect(0, 37, N, 1, 0xfffaee); P.rect(0, 41, N, 1, PAL.vitt[2]); for(let x = -2; x < N; x += 10){ P.rect(x, 38, 5, 3, PAL.rod[1]); P.rect(x, 40, 5, 1, PAL.rod[2]); } P.rect(0, 42, N, 1, PAL.gras[4]);
  // gräset
  for(let y = 43; y < N; y++) for(let x = 0; x < N; x++){ const b = ((y - 43) / 7 | 0) & 1; P.px(x, y, hash(x, (y + x % 3) >> 1, 3) < 0.12 ? (b ? PAL.gras[2] : PAL.gras[0]) : b ? MK : LJ); }
  const c = P.canvas(), g = c.getContext('2d');
  // spelaren: jublande, framifrån, med näven i luften
  const M = Mat(N, N), sk = M.mat(PAL.hud[0]), hr = M.mat([0xffc85c, 0xf08a34, 0xc05430, 0x86342e]), gr = M.mat([0xd2ec78, 0x6cb644, 0x3f8e48, 0x27604a]), v = M.mat(VI), by = M.mat(VI), mo = M.mat(0x3a2038);
  // kroppen och byxorna
  M.rect(12, 34, 22, 21, gr); M.rect(10, 36, 26, 7, gr); for(const x of [14, 20, 26, 31]) M.rect(x, x === 20 || x === 26 ? 36 : 35, 3, 20, v); M.rect(32, 37, 2, 18, gr, 2); M.rect(12, 44, 1, 11, gr, 0); M.rect(12, 54, 22, 10, by); M.rect(22, 60, 2, 4, by, 3); M.rect(12, 54, 22, 1, by, 3); M.rect(13, 55, 2, 9, gr, 1);
  // höger arm (till vänster i bild) i sidan
  M.rect(6, 36, 6, 8, gr); M.rect(5, 38, 6, 5, gr); M.rect(5, 43, 6, 1, v, 1); M.rect(4, 44, 6, 7, sk); M.rect(5, 50, 8, 5, sk); M.rect(6, 54, 7, 1, sk, 2);
  // den lyfta armen med näven
  M.linje(34, 36, 41, 28, gr, 6, 6); M.linje(39, 27, 43, 23, sk, 6, 5); M.linje(39, 28, 44, 32, v, 2, 1, 1); M.rect(43, 14, 9, 9, sk); M.rect(42, 16, 11, 6, sk); for(const x of [45, 48, 51]) M.rect(x, 14, 1, 4, sk, 2); M.rect(43, 19, 6, 2, sk, 2); M.rect(43, 18, 6, 1, sk, 0);
  // halsen och kragen
  M.rect(19, 31, 8, 5, sk, 2); M.rect(17, 34, 3, 2, v, 1); M.rect(26, 34, 3, 2, v, 2); M.rect(19, 36, 8, 1, v, 1); M.rect(21, 37, 4, 1, v, 2);
  // huvudet: runt ansikte, öron, hår med lugg
  for(let y = 12; y < 33; y++) for(let x = 10; x < 36; x++){ const nx = (x - 22.5) / 11.4, ny = (y - 21.5) / 10.8; if(Math.pow(Math.abs(nx), 2.5) + Math.pow(Math.abs(ny), 2.5) <= 1) M.px(x, y, sk, nx + ny * 0.7 > 0.86 ? 2 : nx < -0.72 && ny < 0.4 ? 0 : 1); }
  M.rect(9, 21, 3, 6, sk); M.rect(34, 21, 3, 6, sk, 2); M.rect(10, 23, 1, 2, sk, 2);
  sp(M, [[6, 18, 27], [7, 15, 31], [8, 13, 33], [9, 12, 34], [10, 11, 35], [11, 11, 36], [12, 10, 36], [13, 10, 36], [14, 10, 36], [15, 10, 36], [16, 10, 20], [16, 23, 36], [17, 10, 18], [17, 25, 29], [17, 31, 36], [18, 10, 14], [18, 16, 17], [18, 32, 36], [19, 10, 12], [19, 33, 36], [20, 10, 11], [20, 34, 36], [21, 34, 35], [5, 24, 29], [4, 26, 30]], hr);
  sp(M, [[8, 16, 23], [9, 14, 21], [10, 14, 18], [11, 13, 15], [6, 25, 27]], hr, 0); sp(M, [[13, 28, 35], [14, 26, 35], [15, 28, 36], [12, 31, 36], [15, 12, 13], [14, 18, 19], [15, 18, 20]], hr, 2); sp(M, [[16, 11, 13], [17, 15, 17]], hr, 2);
  for(const x of [15, 26]){ M.rect(x, 21, 4, 5, mo); M.rect(x, 21, 2, 2, v, 0); M.px(x + 3, 24, M.mat(0x7a5a7c)); M.rect(x - 1, 19, 5, 1, hr, 3); }
  M.rect(21, 25, 3, 1, sk, 2); M.rect(17, 28, 12, 1, mo); M.rect(18, 29, 10, 2, mo); M.rect(18, 28, 10, 1, v, 0); M.rect(20, 30, 6, 1, M.mat(PAL.rod[1])); for(const x of [12, 30]) M.rect(x, 26, 3, 2, M.mat(0xf49a84));
  const Q = A.Pix(N, N); M.pix(Q); Q.kontur(); g.fillStyle = 'rgba(30,50,40,.35)'; g.drawImage(Q.canvas(), 0, 0);
  // bollen i förgrunden: kula med femhörningar
  const bx = 46, by2 = 48, br = 13, B = A.Pix(N, N), V = [0xfffdf4, 0xf6ecde, 0xd8cace, 0xa898ae], F = [];
  for(let i = 0; i < 12; i++){ const f = (1 + Math.sqrt(5)) / 2, a = i & 1 ? 1 : -1, b = i & 2 ? f : -f, w = [[0, a, b], [a, b, 0], [b, 0, a]][(i / 4) | 0]; F.push(w); }
  const tu = (p, a, b) => { let [x, y, z] = p; const l = Math.hypot(x, y, z); x /= l; y /= l; z /= l; let t = x * Math.cos(a) + z * Math.sin(a); z = -x * Math.sin(a) + z * Math.cos(a); x = t; t = y * Math.cos(b) - z * Math.sin(b); z = y * Math.sin(b) + z * Math.cos(b); return [x, t, z]; }, C = F.map(p => tu(p, 0.32, 0.3));
  for(let y = -br; y <= br; y++) for(let x = -br; x <= br; x++){ const u = x / (br + 0.3), w = y / (br + 0.3), d = u * u + w * w; if(d > 1) continue; const z = Math.sqrt(1 - d), l = -u * 0.5 - w * 0.65 + z * 0.57, s0 = C.map(q => q[0] * u + q[1] * w + q[2] * z).sort((p, q) => q - p), t = l > 0.72 ? 0 : l > 0.2 ? 1 : l > -0.22 ? 2 : 3;
    B.px(bx + x, by2 + y, s0[0] > 0.945 ? [0x6e5a80, 0x4a3a5c, 0x32263e, 0x221a2c][t] : s0[0] - s0[1] < 0.035 ? mix(V[Math.min(3, t + 1)], 0x6a5670, 0.25) : V[t]); }
  B.px(bx - 6, by2 - 8, 0xffffff); B.kontur(); const sh = A.Pix(N, N); for(let x = -14; x <= 14; x++) for(let y = -2; y <= 2; y++) if((x * x) / 200 + (y * y) / 5 <= 1) sh.px(bx + x, 61 + y, PAL.gras[4], 1); g.globalAlpha = 0.6; g.drawImage(sh.canvas(), 0, 0); g.globalAlpha = 1; g.drawImage(B.canvas(), 0, 0);
  const o = Object.assign(document.createElement('canvas'), { width: 1024, height: 1024 }), og = o.getContext('2d'); og.imageSmoothingEnabled = false;
  og.fillStyle = '#84be4a'; og.fillRect(0, 0, 1024, 1024); og.drawImage(c, 0, 0, 1024, 1024); return o; });
})();
