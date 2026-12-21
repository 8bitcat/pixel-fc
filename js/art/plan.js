/* plan.js – Pixel FC: matchplanen sedd rakt uppifrån (360 × 560 bildpunkter, 5 bildpunkter per meter), målramar,
   hörnflagga och reklamskyltar, i Drömgården-stilen. Marken har ingen kontur. Linjerna är gräddvita, 1 bildpunkt.
   Spelytan: x 10..349, y 17..541 (68 × 105 m). Mitten: x 179,5 · y 279.
   window.PFA: plan(niva), malram(upp, niva), MAL (var målramarna ska ritas), PLAN (mått), hornflagga(frame), reklam(i, w). */
(function(){
'use strict';
const A = window.ARK, PAL = A.PAL, mix = A.mix, hash = A.hash, PFA = window.PFA = window.PFA || {}, U = PFA._, memo = U.memo;
const CREAM = 0xfff8ec, G0 = PAL.gras[1];
const X0 = 10, X1 = 349, Y0 = 17, Y1 = 541, CX = 179.5, CY = 279;      // spelytans kanter (linjernas bildpunkter) och mitten
const MX0 = 161, MX1 = 198, MH = 8;                                     // målstolparna (x) och ribbans höjd på skärmen
PFA.PLAN = { w: 360, h: 560, x0: X0, x1: X1, y0: Y0, y1: Y1, cx: 180, cy: CY, bpPerMeter: 5, malX0: MX0, malX1: MX1 };
PFA.MAL = { upp: { x: MX0 - 1, y: Y0 - MH - 1 }, ner: { x: MX0 - 1, y: Y1 - MH - 1 }, w: MX1 - MX0 + 3, h: MH + 3 };

const LJ = mix(G0, PAL.gras[0], 0.32), MK = mix(G0, PAL.gras[2], 0.42);
const inne = (x, y) => x >= X0 && x <= X1 && y >= Y0 && y <= Y1;

// gräsets grundfärg i en bildpunkt
function bas(n, x, y){
  if(!inne(x, y)) return n === 0 ? mix(G0, PAL.gras[2], 0.12) : n === 4 ? mix(G0, PAL.gras[2], 0.55) : mix(G0, PAL.gras[2], 0.3);
  if(n < 2) return G0;
  const band = Math.floor((y - Y0) / (262.5 / 8)) & 1, kol = Math.floor((x - X0) / 42.5) & 1;
  if(n === 2) return band ? MK : LJ;
  if(n === 3) return band ^ kol ? MK : LJ;
  const c = band ? MK : LJ; return kol ? mix(c, PAL.gras[2], 0.14) : c;
}

function ritaPlan(n){
  const P = A.Pix(360, 560), W = 360, H = 560;
  const flack = [0.035, 0.025, 0.015, 0.015, 0.008][n];
  for(let y = 0; y < H; y++) for(let x = 0; x < W; x++){
    let c = bas(n, x, y); const h = hash(x, y, 11 + n), ute = !inne(x, y), f = ute && n < 4 ? flack * 1.6 : flack;
    if(h < f) c = mix(c, PAL.gras[0], 0.4); else if(h > 1 - f) c = mix(c, PAL.gras[3], 0.3);
    P.px(x, y, c);
  }
  // tuvor och blommor: överallt på byängen, bara utanför linjerna på nivå 1–3
  if(n < 4) for(let cy = 0; cy < H; cy += 8) for(let cx = 0; cx < W; cx += 8){
    const h = hash(cx, cy, 31), x = cx + ((hash(cx, cy, 32) * 6) | 0) + 1, y = cy + ((hash(cx, cy, 33) * 5) | 0) + 2, ute = !inne(x, y) || !inne(x + 2, y) || !inne(x - 2, y);
    if(n > 0 && !ute) continue;
    if(h < (ute ? 0.42 : 0.26)){ P.px(x - 1, y, PAL.gras[0]); P.px(x, y - 1, PAL.gras[0]); P.px(x + 1, y, mix(G0, PAL.gras[0], 0.5)); P.px(x, y, PAL.gras[2]); P.px(x, y + 1, PAL.gras[3]); }
    else if(h > (ute ? 0.86 : 0.95) && n < 2){ P.px(x, y, h > 0.93 ? PAL.gul[0] : CREAM); P.px(x, y + 1, PAL.gras[2]); }
  }
  // lera och slitage
  const flack2 = (cx, cy, rx, ry, s, styrka) => { for(let y = -ry - 2; y <= ry + 2; y++) for(let x = -rx - 2; x <= rx + 2; x++){
    const X = Math.round(cx + x), Y = Math.round(cy + y), d = (x * x) / (rx * rx) + (y * y) / (ry * ry) + (hash(X >> 1, Y >> 1, s) - 0.5) * 0.5;
    if(d > 1 || X < 0 || Y < 0 || X >= W || Y >= H) continue; const g = bas(n, X, Y), h = hash(X, Y, s + 1);
    let c = d < 0.45 ? mix(PAL.jord[1], g, 0.12) : d < 0.75 ? mix(PAL.jord[1], g, 0.42) : mix(PAL.jord[1], g, 0.7);
    if(styrka < 1) c = mix(g, mix(PAL.sand[1], PAL.jord[1], 0.4), d < 0.5 ? 0.42 * styrka + 0.1 : 0.2);
    else if(h < 0.06 && d < 0.75) c = PAL.jord[2]; else if(h > 0.95 && d < 0.75) c = PAL.jord[0];
    P.px(X, Y, c); } };
  if(n === 0){
    flack2(180, 34, 36, 15, 51, 1); flack2(180, 525, 36, 15, 52, 1); flack2(180, 279, 17, 11, 53, 1); flack2(180, 74, 7, 4, 54, 1); flack2(180, 484, 7, 4, 55, 1);
    const r = A.rng(77); for(let i = 0; i < 16; i++) flack2(20 + r() * 320, 30 + r() * 500, 5 + r() * 10, 3 + r() * 6, 60 + i, 1);
    // en pöl i leran
    for(const [px, py] of [[96, 330], [262, 190]]){ flack2(px, py, 11, 6, 90 + px, 1); P.ellips(px, py, 6, 2, PAL.jord[3]); P.ellips(px, py, 5, 1, mix(PAL.vatten[2], PAL.jord[3], 0.35)); P.px(px - 2, py - 1, PAL.vatten[0]); P.px(px + 1, py, PAL.vatten[1]); }
  } else if(n === 1){ flack2(180, 30, 26, 9, 51, 0.8); flack2(180, 529, 26, 9, 52, 0.8); flack2(180, 279, 9, 6, 53, 0.5); }
  else if(n === 2){ flack2(180, 26, 18, 5, 51, 0.4); flack2(180, 533, 18, 5, 52, 0.4); }

  // ---------- linjer ----------
  const L = (x, y) => { x = Math.round(x); y = Math.round(y); if(x < 0 || y < 0 || x >= W || y >= H) return; const h = hash(x, y, 71);
    if(n === 0){ if(h < 0.2) return; P.px(x, y, mix(CREAM, P.get(x, y), h < 0.5 ? 0.38 : 0.12)); if(h > 0.9) P.px(x + (h > 0.95 ? 1 : -1), y, mix(CREAM, P.get(x, y), 0.55)); }
    else if(n === 1){ if(h < 0.05) return; P.px(x, y, mix(CREAM, P.get(x, y), h < 0.3 ? 0.2 : 0.04)); }
    else P.px(x, y, CREAM); };
  const hl = (x0, x1, y) => { for(let x = x0; x <= x1; x++) L(x, y); }, vl = (x, y0, y1) => { for(let y = y0; y <= y1; y++) L(x, y); };
  const cirkel = (cx, cy, r, ok) => { const set = new Set(); for(let a = 0; a < 360; a += 0.2){ const co = Math.cos(a * Math.PI / 180), si = Math.sin(a * Math.PI / 180);
    const x = Number.isInteger(cx) ? Math.round(cx + r * co) : (co >= 0 ? Math.floor(cx + 0.5 + r * co) : Math.ceil(cx - 0.5 + r * co)), y = Math.round(cy + r * si), k = x + ',' + y;
    if(set.has(k) || (ok && !ok(x, y))) continue; set.add(k); L(x, y); } };
  hl(X0, X1, Y0); hl(X0, X1, Y1); vl(X0, Y0, Y1); vl(X1, Y0, Y1); hl(X0, X1, CY);          // sidlinjer, mållinjer, mittlinje
  cirkel(CX, CY, 46); P.rect(179, CY - 1, 2, 3, n === 0 ? mix(CREAM, G0, 0.3) : CREAM);    // mittcirkel och mittpunkt
  for(const upp of [true, false]){ const s = upp ? 1 : -1, gy = upp ? Y0 : Y1;
    vl(79, Math.min(gy, gy + s * 82), Math.max(gy, gy + s * 82)); vl(280, Math.min(gy, gy + s * 82), Math.max(gy, gy + s * 82)); hl(79, 280, gy + s * 82);     // straffområde 40,3 × 16,5 m
    vl(134, Math.min(gy, gy + s * 27), Math.max(gy, gy + s * 27)); vl(225, Math.min(gy, gy + s * 27), Math.max(gy, gy + s * 27)); hl(134, 225, gy + s * 27);   // målområde 18,3 × 5,5 m
    const sy = gy + s * 55; P.rect(179, sy, 2, 1, n === 0 ? mix(CREAM, G0, 0.3) : CREAM); if(n > 0) P.rect(179, sy + (upp ? 1 : -1), 2, 1, CREAM);             // straffpunkt 11 m
    cirkel(CX, sy, 46, (x, y) => upp ? y > gy + 82 : y < gy - 82);                                                                                               // straffbåge
  }
  for(const [cx, cy] of [[X0, Y0], [X1, Y0], [X0, Y1], [X1, Y1]]) cirkel(cx, cy, 5, (x, y) => x > X0 && x < X1 && y > Y0 && y < Y1);                             // hörnbågar

  // ---------- hagstängsel runt byängen ----------
  if(n === 0){ const T = PAL.tra;
    for(const x of [3, 355]){ for(let y = 4; y < H - 4; y++){ if(y > 250 && y < 300 && x === 355) continue; P.px(x, y, T[2]); P.px(x + 1, y, T[3]); }
      for(let y = 6; y < H - 6; y += 22){ if(y > 246 && y < 304 && x === 355) continue; P.rect(x - 1, y, 4, 3, T[1]); P.rect(x - 1, y, 4, 1, T[0]); P.rect(x - 1, y + 3, 4, 1, T[4]); P.px(x + 3, y + 3, 0x1e1a14, 0.26); P.px(x + 3, y + 2, 0x1e1a14, 0.26); } }
    for(const y of [1, 556]){ for(let x = 4; x < W - 4; x++){ P.px(x, y, T[1]); P.px(x, y + 1, T[3]); }
      for(let x = 14; x < W - 8; x += 26){ P.rect(x, y - 1, 3, 3, T[1]); P.rect(x, y - 1, 3, 1, T[0]); P.rect(x, y + 2, 3, 1, T[4]); } }
  }

  // ---------- målen: nät bakom linjen, stolpar och ribba med lite höjd ----------
  mal(P, true, n); mal(P, false, n);
  return P.canvas();
}
// stolparnas och nätets färger per nivå
const stolp = n => n === 0 ? [PAL.tra[0], PAL.tra[1], PAL.tra[3]] : [CREAM, PAL.vitt[1], PAL.vitt[2]];
function mal(P, upp, n){
  const S = stolp(n), nat = n === 0 ? PAL.sand[0] : CREAM, tat = n === 0 ? 4 : 3, a = n === 0 ? 0.5 : 0.62;
  const gy = upp ? Y0 : Y1, ty = gy - MH;                    // ribban ligger MH bildpunkter ovanför mållinjen på skärmen
  const y0 = upp ? 3 : ty + 1, y1 = upp ? gy - 1 : 554;      // nätets utbredning
  // skugga på gräset till höger om målet
  for(let y = y0 + 2; y <= y1 + 1; y++) for(let x = MX1 + 1; x <= MX1 + 3; x++) if(y < 560) P.px(x, y, 0x1e1a14, 0.2);
  for(let y = y0; y <= y1; y++) for(let x = MX0 + 1; x < MX1; x++){
    if(!upp && y <= gy) { if((x - MX0) % tat === 0 || (y - y0) % tat === 0) P.px(x, y, nat, a * 0.55); continue; }        // nättaket över gräset framför linjen
    const bak = upp ? y < y0 + 5 : y > 548;                                                                                 // bakväggen är tätare
    P.px(x, y, 0x1e1a14, 0.16);
    if((x - MX0) % tat === 0 || (y - y0) % (bak ? 2 : tat) === 0) P.px(x, y, nat, bak ? a + 0.12 : a);
  }
  // nätets ram på marken
  const R = n === 0 ? PAL.tra[2] : PAL.sten[1], RD = n === 0 ? PAL.tra[3] : PAL.sten[2], by = upp ? y0 - 1 : 555;
  for(let x = MX0; x <= MX1; x++){ P.px(x, by, R); P.px(x, by + 1, RD); }
  for(let y = Math.min(by, gy); y <= Math.max(by, gy); y++){ if(!upp && y < gy) continue; P.px(MX0, y, R); P.px(MX1, y, RD); }
  ram(P, MX0, ty, S, n);
}
// ribba och stolpar: (x, ty) = vänstra stolpens topp
function ram(P, x, ty, S, n){
  const K = mix(A.mul(S[2], 0.42), PAL.kontur, 0.4), w = MX1 - MX0 + 1;
  P.rect(x - 1, ty - 1, w + 2, 4, K); P.rect(x - 1, ty, 3, MH + 2, K); P.rect(x + w - 2, ty, 3, MH + 2, K);
  P.rect(x, ty, w, 1, S[0]); P.rect(x, ty + 1, w, 1, S[1]);
  for(const px of [x, x + w - 1]){ P.rect(px, ty, 1, MH + 1, px === x ? S[0] : S[1]); P.px(px, ty + MH, S[2]); }
  if(n === 0){ for(let i = 5; i < w - 2; i += 9) P.px(x + i, ty + 1, S[2]); }
}
// gräset utanför planbilden (runt arenan i matchen), samma ton och fläckar som planens kant så att skarven inte syns
PFA.plankant = (n, x, y) => { n = Math.max(0, Math.min(4, n | 0)); const flack = [0.035, 0.025, 0.015, 0.015, 0.008][n] * (n < 4 ? 1.6 : 1);
  let c = n === 0 ? mix(G0, PAL.gras[2], 0.12) : n === 4 ? mix(G0, PAL.gras[2], 0.55) : mix(G0, PAL.gras[2], 0.3); const h = hash(x, y, 11 + n);
  if(h < flack) c = mix(c, PAL.gras[0], 0.4); else if(h > 1 - flack) c = mix(c, PAL.gras[3], 0.3); return c; };
PFA.plan = (niva = 0) => { niva = Math.max(0, Math.min(4, niva | 0)); return memo('plan|' + niva, () => ritaPlan(niva)); };
// bara ribban och stolparna, att rita OVANPÅ spelarna på plats PFA.MAL.upp / PFA.MAL.ner
PFA.malram = (upp = true, niva = 2) => { niva = Math.max(0, Math.min(4, niva | 0)); return memo('malram|' + (niva === 0 ? 0 : 1), () => {
  const P = A.Pix(PFA.MAL.w, PFA.MAL.h); ram(P, 1, 1, stolp(niva), niva); return P.canvas(); }); };

// ---------- hörnflagga 5 × 12, två rutor ----------
PFA.hornflagga = (frame = 0) => { frame = (frame | 0) & 1; return memo('hf|' + frame, () => { const P = A.Pix(5, 12), R = PAL.rod, G = PAL.gul;
  P.rect(1, 1, 1, 10, PAL.vitt[1]); P.px(1, 1, G[1]); P.px(1, 10, PAL.vitt[2]); P.px(1, 6, PAL.vitt[2]);
  if(frame === 0){ P.rect(2, 1, 2, 2, R[1]); P.px(2, 1, R[0]); P.px(3, 2, R[2]); P.px(2, 3, R[2]); }
  else { P.px(2, 1, R[0]); P.rect(2, 2, 2, 2, R[1]); P.px(3, 3, R[2]); P.px(2, 4, R[2]); }
  P.kontur(); return P.canvas(); }); };

// ---------- reklamskyltar w × 8: påhittade bymärken, bara figurer ----------
const B = PAL.tra, IK = {
  brod: [['.bbbbb.', 'bLlLlLb', 'blmlmlb', 'bmmmmmb', '.bbbbb.'], { b: B[3], L: PAL.sand[0], l: B[0], m: B[1] }],
  ax: [['..g.g..', '.g.g.g.', '..ggg..', '.g.g.g.', '...d...'], { g: PAL.gul[1], d: PAL.gul[3] }],
  sag: [['.s.s.s.', 'sSSSSSs', '.SSdSS.', 'sSSSSSs', '.s.s.s.'], { s: PAL.sten[2], S: PAL.sten[0], d: PAL.sten[4] }],
  stock: [['.bbbbb.', 'bLlllob', 'bmmmmob', '.bbbbb.'], { b: B[4], L: B[0], l: B[1], m: B[2], o: PAL.papper[1] }],
  flaska: [['..bb...', '..ww...', '.wwww..', '.wWww..', '.wwww..'], { b: PAL.bla[1], w: CREAM, W: PAL.bla[0] }],
  ost: [['....gg.', '..ggGg.', 'ggGgggd', 'gggdGgd', 'ddddddd'], { g: PAL.gul[1], G: PAL.gul[3], d: PAL.gul[2] }],
  sko: [['.ss.ss.', 's.....s', 's.....s', 's.....s', '.s...s.', '..sss..'], { s: PAL.sten[0] }],
  stad: [['SSSSSSs', '.sssss.', '..sss..', '.sssss.', 'sssssss'], { S: PAL.sten[0], s: PAL.sten[2] }],
  burk: [['.rrrrr.', '.gGggg.', '.gGggd.', '.ggggd.', '..ddd..'], { r: PAL.rod[1], g: PAL.gul[1], G: PAL.gul[0], d: PAL.gul[2] }],
  bi: [['.w.w...', 'gkgkg..', 'gkgkgk.', '.gkg...'], { w: CREAM, g: PAL.gul[1], k: 0x3c3242 }],
  fisk: [['..bbb..', 'bbBbbkb', '.bbbbb.', 'b.bbb..'], { b: PAL.bla[0], B: CREAM, k: 0x3c3242 }],
  vag: [['.w...w.', 'w.w.w.w', '...w...'], { w: PAL.vatten[0] }]
};
const SKYLT = [
  { bg: PAL.papper[0], kant: PAL.rod[2], a: 'brod', b: 'ax', prick: PAL.rod[1] },
  { bg: PAL.gras[3], kant: PAL.gras[4], a: 'sag', b: 'stock', prick: PAL.gul[1] },
  { bg: PAL.bla[2], kant: PAL.bla[3], a: 'flaska', b: 'ost', prick: CREAM },
  { bg: 0x4e4252, kant: 0x342a3a, a: 'sko', b: 'stad', prick: PAL.rod[0] },
  { bg: PAL.rod[2], kant: PAL.rod[3], a: 'burk', b: 'bi', prick: PAL.gul[0] },
  { bg: PAL.vatten[3], kant: PAL.vatten[4], a: 'fisk', b: 'vag', prick: PAL.vatten[0] }
];
PFA.reklam = (i = 0, w = 48) => { i = ((i | 0) % 6 + 6) % 6; w = Math.max(12, w | 0); return memo('rek|' + i + '|' + w, () => { const P = A.Pix(w, 8), S = SKYLT[i];
  P.rect(0, 0, w, 8, S.kant); P.rect(1, 1, w - 2, 6, S.bg); P.rect(1, 1, w - 2, 1, mix(S.bg, CREAM, 0.35)); P.rect(1, 6, w - 2, 1, mix(S.bg, S.kant, 0.5));
  P.rect(0, 0, w, 1, mix(S.kant, CREAM, 0.25)); P.rect(0, 7, w, 1, mix(S.kant, PAL.kontur, 0.5)); P.px(0, 0, mix(S.kant, PAL.kontur, 0.5)); P.px(w - 1, 0, mix(S.kant, PAL.kontur, 0.5));
  const antal = Math.max(1, Math.floor((w - 4) / 12)), steg = (w - 4) / antal;
  for(let k = 0; k < antal; k++){ const [rader, pal] = IK[k % 2 ? S.b : S.a], x0 = Math.round(2 + steg * k + (steg - 7) / 2), y0 = 1 + ((6 - rader.length) >> 1);
    rader.forEach((r, y) => { for(let x = 0; x < r.length; x++) if(pal[r[x]] != null) P.px(x0 + x, y0 + y, pal[r[x]]); });
    if(k > 0) P.px(Math.round(2 + steg * k), 4, S.prick); }
  return P.canvas(); }); };
})();
