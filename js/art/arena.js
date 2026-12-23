/* arena.js – Pixel FC: klubbens område på startskärmen i Drömgården-stilen (snett uppifrån, framsidorna synliga).
   Varje byggnad ritas i två lager: marken (skugga, grus, gräs – utan kontur) och föremålen (med sel-out-kontur).
   Canvasen har alltid rutans fulla mått (se KONTRAKT.md), med byggnaden stående på nederkanten.
   window.PFA: kartplan(niva), byggnad(typ, niva), platser(typ, niva), publik(n, seed, frame, kit), mark(w, h, seed),
   stig(w, h), natur(typ, seed), RUTA (måtten per byggnadstyp). */
(function(){
'use strict';
const A = window.ARK, PAL = A.PAL, mix = A.mix, mul = A.mul, hash = A.hash, rng = A.rng, PFA = window.PFA = window.PFA || {}, U = PFA._, memo = U.memo, lager = U.lager, ramp = U.ramp;
const CREAM = 0xfff8ec, SK = 0x1e1a14, K = PAL.kontur, G0 = PAL.gras[1];
const LJ = mix(G0, PAL.gras[0], 0.3), MK = mix(G0, PAL.gras[2], 0.5);

// ---------- ramper (ljus → mörk, fem toner) ----------
const R = {
  tra: PAL.tra,
  mork: [0xc08450, 0x92583a, 0x6e402e, 0x4c2a28, 0x321a20],
  puts: [0xfff8e2, 0xf8e8c4, 0xe8d0a4, 0xc8a27c, 0x946c54],
  vit: [0xfffaee, 0xf2e8d6, 0xd6c8bc, 0xaa9a9c, 0x7c6c74],
  rod: [0xf68460, 0xd44e42, 0xaa343e, 0x7e2638, 0x541c30],
  tegel: [0xfa9a6c, 0xdc664c, 0xb44442, 0x86303a, 0x58202e],
  skiffer: [0xb0d4dc, 0x7aa6bc, 0x54789c, 0x3a527a, 0x283658],
  sten: [0xf0e4cc, 0xd2c2a6, 0xae9c8c, 0x82726e, 0x564a54],
  gra: [0xdad6d0, 0xaca8b0, 0x827e92, 0x5a566c, 0x3a364e],
  gron: [0xaad868, 0x76b050, 0x4e8c48, 0x346c44, 0x244a3c],
  halm: [0xffee98, 0xf0c85c, 0xcc963e, 0xa06834, 0x704430],
  bla: [0xb0e0f8, 0x6aaae4, 0x4476c0, 0x305296, 0x22366a],
  jarn: [0xd0d8e4, 0x8e9ab4, 0x5c6684, 0x3c4260, 0x26283e],
  asfalt: [0x928e98, 0x787480, 0x605c6c, 0x4a4658, 0x383446],
  glas: [0xe4fcff, 0xa0e0f4, 0x5caee0, 0x3a78c0],
  lyse: [0xfff8c0, 0xffde70, 0xf8ac44, 0xcc7434]
};
const KLUBB = R.gron;          // klubbens färg i flaggor, markiser och skyltar (grönt och gräddvitt)

// ---------- små hjälpare ----------
const mork = (P, x, y, w, h, al = 0.22) => {   // skuggan under takfoten: två rader, den nedre svagare
  if(h === 1 && al >= 0.25) mork1(P, x, y + 1, w, 1, al * 0.5); mork1(P, x, y, w, h, al); };
const mork1 = (P, x, y, w, h, al) => { for(let j = 0; j < h; j++) for(let i = 0; i < w; i++) if(P.get(x + i, y + j) >= 0) P.px(x + i, y + j, K, al); };
const skuggrad = (G, x, y, w, h = 2, al = 0.24) => { for(let j = 0; j < h; j++) for(let i = 0; i < w; i++) G.px(x + i + (j ? 1 : 0), y + j, SK, al); };
const bjalke = (P, x, y, w, h, r) => { P.rect(x, y, w, h, r[1]); P.rect(x, y, w, 1, r[0]); if(h > 1) P.rect(x, y + h - 1, w, 1, r[2]); };
const stolpe = (P, x, y, w, h, r) => { P.rect(x, y, w, h, r[1]); P.rect(x, y, 1, h, r[0]); if(w > 1) P.rect(x + w - 1, y, 1, h, r[2]); };
function vagg(P, x, y, w, h, typ, r, s = 0){
  for(let j = 0; j < h; j++) for(let i = 0; i < w; i++){ let c;
    if(typ === 'ligg'){ // liggande panel: varje bräda har sin egen ton, ljus överkant, mörk fog och en och annan kvist
      const k = j & 3, b = j >> 2, t = hash(b, s + 3, 17), bas = t < 0.3 ? mix(r[1], r[0], 0.22) : t > 0.75 ? mix(r[1], r[2], 0.3) : r[1], skarv = (i + b * 23 + s * 5) % 31;
      c = k === 0 ? mix(bas, r[0], 0.6) : k === 3 ? r[3] : bas; if(k !== 3 && skarv === 0) c = r[3]; else if(k === 1 && (skarv === 1 || skarv === 30)) c = r[2]; else if(k === 2 && hash(i >> 2, b, s + 5) < 0.12) c = r[2]; }
    else if(typ === 'sta'){ // stående panel
      const k = i & 3, b = i >> 2, t = hash(b, s + 1, 19), bas = t < 0.3 ? mix(r[1], r[0], 0.25) : t > 0.72 ? mix(r[1], r[2], 0.32) : r[1];
      c = k === 0 ? mix(bas, r[0], 0.6) : k === 3 ? r[3] : bas; if(k === 1 && j === 1) c = r[3]; if(k === 2 && hash(b, j >> 2, s + 9) < 0.14) c = r[2]; }
    else if(typ === 'puts'){ // slät puts: fläckar av ljusare och mörkare ton i klungor, aldrig brus
      const t = hash(((x + i) / 4) | 0, ((y + j) / 3) | 0, s + 2); c = t < 0.1 ? mix(r[1], r[2], 0.45) : t > 0.88 ? mix(r[1], r[0], 0.6) : r[1]; }
    else { const rad = (j / 3) | 0, k = j % 3, ii = (i + (rad & 1) * 3) % 6, t = hash(((i + (rad & 1) * 3) / 6) | 0, rad, s), b = t < 0.24 ? r[2] : t < 0.8 ? r[1] : mix(r[1], r[0], 0.45);
      c = (k === 2 || ii === 5) ? mix(r[3], r[2], 0.35) : k === 0 ? mix(b, r[0], 0.42) : b; }
    P.px(x + i, y + j, c); }
  // ljuset: vänsterkanten ljus, de två högra raderna i skugga, foten smutsig
  if(w > 8) for(let j = 0; j < h; j++){ P.px(x, y + j, r[0], 0.4); P.px(x + w - 1, y + j, r[4] ?? r[3], 0.4); P.px(x + w - 2, y + j, r[4] ?? r[3], 0.18); }
  if(h > 12) for(let i = 0; i < w; i++) if(hash(x + i >> 1, s, 23) < 0.7) P.px(x + i, y + h - 3, r[3], 0.3);
}
// takfall sett framifrån: rader av pannor, ins = hur mycket sidorna drar in sig mot nocken
function tak(P, x, y, w, h, r, ins = 0, s = 0){
  // takpannor i rader om tre: ljus överkant, bas, skugga under pannan. Översta raderna fångar solen, de nedre är mörkare.
  for(let j = 0; j < h; j++){ const a = Math.round((h - 1 - j) * ins / Math.max(1, h - 1)), rd = (j / 3) | 0, u = j / Math.max(1, h - 1);
    for(let i = a; i < w - a; i++){ const k = j % 3, q = (i + (rd & 1) * 2 + s) % 4, t = hash(((i + (rd & 1) * 2 + s) / 4) | 0, rd, s + 31);
      let b = t < 0.16 ? mix(r[1], r[2], 0.55) : t > 0.86 ? mix(r[1], r[0], 0.5) : r[1]; b = u < 0.34 ? mix(b, r[0], 0.26) : u > 0.7 ? mix(b, r[2], 0.34) : b;
      let c = k === 0 ? (q === 3 ? r[2] : q === 0 ? r[0] : mix(b, r[0], 0.45)) : k === 1 ? (q === 3 ? r[3] : b) : q === 3 ? r[3] : mix(r[2], r[3], u > 0.6 ? 0.55 : 0.2);
      if(j === h - 1) c = q === 3 ? r[4] : r[3];
      if(i >= w - a - 2) c = mix(c, r[4], 0.42); else if(i > w * 0.76) c = mix(c, r[4], 0.16); else if(i === a) c = mix(c, r[0], 0.55);
      P.px(x + i, y + j, c); } }
  // nocken: rundade nockpannor
  for(let i = ins; i < w - ins; i++){ const q = (i - ins) % 5; P.px(x + i, y - 1, q === 4 ? r[2] : q === 0 ? mix(r[0], CREAM, 0.35) : r[0]); }
}
// gavel framifrån: trekantig vägg med takkanter (vindskivor)
function gavel(P, x, w, y, gh, typ, r, tr){
  const cx = x + w / 2;
  for(let j = 0; j < gh; j++){ const half = Math.round((j + 1) * (w / 2) / gh), x0 = Math.round(cx - half), x1 = Math.round(cx + half) - 1;
    for(let i = x0; i <= x1; i++){ let c = typ === 'sta' ? [r[0], r[1], r[1], r[2]][(i - x) & 3] : typ === 'ligg' ? [r[0], r[1], r[1], r[2]][j & 3] : r[1]; P.px(i, y - gh + j, c); }
    P.px(x0 - 2, y - gh + j, tr[1]); P.px(x0 - 1, y - gh + j, tr[0]); P.px(x0, y - gh + j, tr[2]);
    P.px(x1, y - gh + j, tr[2]); P.px(x1 + 1, y - gh + j, tr[3]); P.px(x1 + 2, y - gh + j, tr[4]);
    if(j > 0){ P.px(x0 + 1, y - gh + j, K, 0.25); } }
  P.rect(Math.round(cx) - 1, y - gh - 1, 2, 1, tr[0]);
}
function fonster(P, x, y, w, h, o = {}){
  const t = o.karm || R.vit, gl = o.lyse ? R.lyse : R.glas, W = w - 2, H = h - 2;
  P.rect(x, y, w, h, t[1]); P.rect(x, y, w, 1, t[0]); P.rect(x, y, 1, h, t[0]); P.rect(x + w - 1, y + 1, 1, h - 1, t[2]);
  for(let j = 0; j < H; j++) for(let i = 0; i < W; i++) P.px(x + 1 + i, y + 1 + j, gl[j === 0 ? 2 : j < H * 0.55 ? 1 : 2]);
  if(o.lyse){ // lampsken i mitten, gardiner i sidorna
    for(let j = 1; j < H - 1; j++) for(let i = 1; i < W - 1; i++) P.px(x + 1 + i, y + 1 + j, i > W * 0.25 && i < W * 0.75 && j < H * 0.7 ? gl[0] : gl[1]);
    if(W >= 5 && H >= 4) for(const cx of [x + 1, x + w - 2]){ P.rect(cx, y + 1, 1, H - 1, 0xec7c5c); P.px(cx, y + 1, 0xffa07c); } }
  else { // himlen speglas: ett snett ljust stråk
    for(let j = 0; j < H; j++){ const i = Math.round(W * 0.62) - j; if(i >= 0 && i < W) P.px(x + 1 + i, y + 1 + j, gl[0]); if(i + 1 >= 0 && i + 1 < W && W > 4) P.px(x + 2 + i, y + 1 + j, gl[0], 0.6); } }
  if(w >= 7 && o.sprojs !== false) P.rect(x + (w >> 1), y + 1, 1, h - 2, t[1]);
  if(h >= 8 && o.sprojs !== false) P.rect(x + 1, y + (h >> 1), w - 2, 1, t[1]);
  P.rect(x - 1, y + h, w + 2, 1, t[0]); for(let i = 0; i < w + 1; i++) if(P.get(x + i, y + h + 1) >= 0) P.px(x + i, y + h + 1, K, 0.24);
  if(o.lada){ P.rect(x - 1, y + h, w + 2, 2, R.mork[1]); P.rect(x - 1, y + h, w + 2, 1, R.mork[0]); P.rect(x - 1, y + h + 1, w + 2, 1, R.mork[3]);
    for(let i = 0; i < w + 2; i++){ P.px(x - 1 + i, y + h - 1, i % 3 === 1 ? [0xff6a80, 0xffd650, CREAM][((i / 3) | 0) % 3] : R.gron[i % 3 ? 2 : 1]); if(i % 3 === 0 && i) P.px(x - 1 + i, y + h, R.gron[2]); } }
  if(o.luckor){ const L = o.luckor; for(const lx of [x - 2, x + w]){ P.rect(lx, y, 2, h, L[1]); P.rect(lx, y, 1, h, L[0]); P.rect(lx, y + h - 1, 2, 1, L[3]); for(let j = 1; j < h; j += 2) P.px(lx + 1, y + j, L[3]); } }
}
function dorr(P, x, y, w, h, r, o = {}){
  P.rect(x - 1, y - 1, w + 2, h + 1, (o.karm || R.mork)[3]); P.rect(x - 1, y - 1, w + 2, 1, (o.karm || R.mork)[1]); P.rect(x - 1, y - 1, 1, h + 1, (o.karm || R.mork)[2]);
  P.rect(x, y, w, h, r[1]); P.rect(x, y, 1, h, r[0]); P.rect(x + w - 1, y, 1, h, r[2]); P.rect(x, y, w, 1, r[2]);
  const halvor = o.dubbel ? [[x, w >> 1], [x + (w >> 1) + 1, w - (w >> 1) - 1]] : [[x, w]];
  if(o.dubbel) P.rect(x + (w >> 1), y, 1, h, r[3]);
  if(o.ruta){ const gh = Math.min(4, h - 4), g = o.lyse ? R.lyse : R.glas; for(const [hx, hw] of halvor){ P.rect(hx + 1, y + 1, Math.max(1, hw - 2), gh, g[1]); P.px(hx + 1, y + 1, g[0]); P.rect(hx + 1, y + gh + 2, Math.max(1, hw - 2), Math.max(0, h - gh - 4), r[2]); } }
  else for(const [hx, hw] of halvor) if(hw > 3) for(let j = 2; j < h - 3; j += 5){ P.rect(hx + 1, y + j, hw - 2, Math.min(3, h - j - 2), r[2]); P.rect(hx + 1, y + j, hw - 2, 1, r[3]); }
  const my = y + (h >> 1) + 1; if(o.dubbel){ P.px(x + (w >> 1) - 1, my, PAL.gul[1]); P.px(x + (w >> 1) + 1, my, PAL.gul[1]); } else P.px(x + w - 2, my, PAL.gul[1]);
}
// randig markis med flikar i nederkanten
function markis(P, x, y, w, h, c1, c2){
  P.rect(x, y - 1, w, 1, R.mork[2]);
  for(let i = 0; i < w; i++){ const f = (i / 3) | 0, r = f & 1 ? c2 : c1;
    for(let j = 0; j < h; j++) P.px(x + i, y + j, j === 0 ? mix(r[0], CREAM, 0.2) : j >= h - 1 ? r[2] : j < h / 2 ? mix(r[1], r[0], 0.4) : r[1]);
    P.px(x + i, y + h, i % 3 === 1 ? r[1] : r[2]); if(i % 3 === 1) P.px(x + i, y + h + 1, r[3] ?? r[2]); }
  mork1(P, x + 1, y + h + 1, w - 2, 1, 0.3);
}
function flagga(P, x, y, len, c, c2){
  P.rect(x, y, 1, len, R.gra[0]); P.px(x, y + len - 1, R.gra[2]); P.px(x, y - 1, PAL.gul[1]);
  // duken i vinden: en våg med en ljus och en mörk vikning
  P.rect(x + 1, y, 6, 3, c[1]); P.rect(x + 1, y, 2, 1, c[0]); P.px(x + 3, y, c[0]); P.rect(x + 3, y + 1, 1, 2, c[2]); P.px(x + 6, y + 2, c[2]); P.px(x + 5, y + 2, c[2]); P.px(x + 6, y, -1); P.px(x + 4, y + 3, c[2]); P.px(x + 5, y + 3, c[3]);
  if(c2 != null){ P.px(x + 2, y + 1, c2); P.px(x + 4, y + 1, c2); P.px(x + 5, y + 1, c2); }
}
function buske(P, x, y, blom){ P.rect(x + 1, y - 1, 3, 1, R.gron[0]); P.rect(x, y, 6, 1, R.gron[1]); P.px(x, y, R.gron[0]); P.rect(x, y + 1, 6, 2, R.gron[2]); P.rect(x, y + 1, 3, 1, R.gron[1]); P.px(x + 4, y + 1, R.gron[1]); P.rect(x + 2, y + 2, 4, 1, R.gron[3]); P.px(x + 5, y + 1, R.gron[3]);
  if(blom != null){ for(const [bx, b] of [[1, 0], [4, 0], [2, 2], [5, 2]]) P.px(x + bx, y + b, b ? mix(blom, 0xc03844, 0.25) : blom); P.px(x + 3, y - 1, mix(blom, CREAM, 0.5)); } }
function tunna(P, x, y){ P.rect(x, y, 4, 5, R.tra[2]); P.rect(x, y, 1, 5, R.tra[1]); P.rect(x + 3, y, 1, 5, R.tra[3]); P.rect(x, y + 1, 4, 1, R.gra[2]); P.rect(x, y + 3, 4, 1, R.gra[2]); }
function trojaLiten(P, x, y, c, c2){ P.px(x, y, c[1]); P.px(x + 1, y, c[1]); P.px(x + 3, y, c[1]); P.px(x + 4, y, c[1]); P.rect(x, y + 1, 5, 1, c[1]); P.rect(x + 1, y + 2, 3, 3, c[1]); P.px(x + 1, y + 1, c[0]); P.px(x + 3, y + 4, c[2]); if(c2 != null) P.rect(x + 2, y + 1, 1, 4, c2); }
function bollLiten(P, x, y){ P.rect(x, y, 3, 3, PAL.vitt[0]); P.px(x + 1, y + 1, 0x5e3a20); P.px(x + 2, y + 2, PAL.vitt[2]); P.px(x, y, -1); P.px(x + 2, y, PAL.vitt[1]); P.px(x, y, PAL.vitt[0]); }
function kon(P, x, y){ const o = [0xffb060, 0xf08030, 0xc85a20]; P.px(x + 1, y, o[0]); P.rect(x + 1, y + 1, 2, 1, o[1]); P.px(x + 1, y + 1, o[0]); P.rect(x, y + 2, 4, 1, CREAM); P.rect(x, y + 3, 4, 1, o[1]); P.px(x + 3, y + 3, o[2]); P.rect(x - 1, y + 4, 6, 1, o[2]); P.px(x - 1, y + 4, o[1]); }
function litetMal(P, x, y, w, h){ for(let j = 1; j < h; j++) for(let i = 1; i < w - 1; i++) if((i + j) % 2 === 0) P.px(x + i, y + j, PAL.vitt[1]); else P.px(x + i, y + j, mix(PAL.vitt[2], R.gron[3], 0.5));
  P.rect(x, y, w, 1, CREAM); P.rect(x, y, 1, h, CREAM); P.rect(x + w - 1, y, 1, h, PAL.vitt[1]); }
function rok(P, x, y){ P.px(x, y, CREAM, 0.7); P.px(x + 1, y - 1, CREAM, 0.7); P.px(x + 1, y - 2, CREAM, 0.55); P.px(x + 2, y - 3, CREAM, 0.45); P.px(x + 2, y - 4, CREAM, 0.3); }
function skorsten(P, x, y, h){ vagg(P, x, y, 4, h, 'tegel', R.tegel); P.rect(x + 3, y, 1, h, R.tegel[3]); P.rect(x, y, 1, h, R.tegel[0]); P.rect(x - 1, y, 6, 1, R.sten[3]); P.rect(x - 1, y - 1, 6, 1, R.sten[0]); P.rect(x + 1, y - 1, 2, 1, R.jarn[4]); }
function lykta(P, x, y){ P.rect(x, y, 3, 1, R.jarn[3]); P.rect(x, y + 1, 3, 3, R.lyse[1]); P.px(x, y + 1, R.lyse[0]); P.rect(x, y + 4, 3, 1, R.jarn[3]); }

// en tom tomt: utstakad mark med snöre mellan pinnar, en jordhög och en träskylt med en hammare
function tomt(G, O, w, h){
  const cx = w >> 1, by = h - 3, rx = Math.min(cx - 2, 17), ry = w >= 30 ? 5 : 3, J = PAL.jord;
  if(w >= 30){ // den avbanade ytan: jord i organisk form med en ljus kant uppe till vänster och grästuvor i kanten
    for(let y = -ry; y <= ry; y++) for(let x = -rx; x <= rx; x++){ const d = (x * x) / (rx * rx) + (y * y) / (ry * ry) + (hash((cx + x) >> 1, y >> 1, 5) - 0.5) * 0.34; if(d >= 1) continue;
      const t = hash((cx + x) >> 1, (y + 9) >> 1, 8); G.px(cx + x, by + y - 2, d > 0.78 ? (y < 0 ? mix(J[1], G0, 0.45) : mix(J[2], G0, 0.4)) : t < 0.16 ? J[2] : t > 0.86 ? J[0] : mix(J[1], J[0], 0.25)); }
    // pinnar och snöre
    const P4 = [[cx - rx + 1, by - 6], [cx + rx - 2, by - 6], [cx - rx - 1, by + 1], [cx + rx, by + 1]];
    for(let x = P4[2][0]; x <= P4[3][0]; x++) if(Math.abs(x - cx) > 2) G.px(x, by - 1 + (Math.abs(x - cx) < rx / 2 ? 1 : 0), PAL.vitt[0], 0.85);
    for(const [px, py] of P4){ O.rect(px, py - 3, 1, 4, R.tra[1]); O.px(px, py, R.tra[3]); O.px(px, py - 4, PAL.rod[1]); }
    // en liten jordhög med en spade
    if(w >= 38){ const hx = cx + rx - 9; O.rect(hx, by - 3, 6, 2, J[2]); O.rect(hx + 1, by - 4, 3, 1, J[1]); O.px(hx + 1, by - 4, J[0]); O.rect(hx + 4, by - 3, 2, 2, J[3]); O.rect(hx + 3, by - 10, 1, 7, R.tra[1]); O.rect(hx + 2, by - 11, 3, 1, R.tra[0]); } }
  else G.skugga(cx, by, 4, 1, 0.26);
  // skylten
  G.skugga(cx - (w >= 38 ? 5 : 0), by - 1, 4, 1, 0.3); const sx = cx - (w >= 38 ? 5 : 0);
  stolpe(O, sx - 1, by - 8, 2, 8, R.tra.slice(1)); O.px(sx, by - 8, R.tra[4]);
  const bx = sx - 6, y0 = by - 18, T = R.tra; O.rect(bx, y0, 12, 10, T[1]); O.rect(bx, y0, 12, 1, T[0]); O.rect(bx, y0, 1, 10, T[0]); O.rect(bx + 11, y0 + 1, 1, 9, T[2]); O.rect(bx, y0 + 9, 12, 1, T[3]);
  O.rect(bx + 1, y0 + 1, 10, 8, PAL.papper[1]); O.rect(bx + 1, y0 + 1, 10, 1, PAL.papper[0]); O.rect(bx + 10, y0 + 2, 1, 7, PAL.papper[2]);
  // hammaren: stålhuvud och träskaft
  O.linje(bx + 3, y0 + 7, bx + 6, y0 + 4, T[3]); O.linje(bx + 3, y0 + 6, bx + 5, y0 + 4, T[2]); O.linje(bx + 5, y0 + 2, bx + 8, y0 + 5, R.jarn[2]); O.linje(bx + 6, y0 + 2, bx + 8, y0 + 4, R.jarn[1]); O.px(bx + 6, y0 + 2, R.jarn[0]); O.px(bx + 8, y0 + 5, R.jarn[3]);
}

// ---------- läktare ----------
// en rad på läktaren sedd framifrån: sittyta (3 rader) och sättsteg (2 rader)
function rad(P, x, y, w, r, stolar){
  P.rect(x, y, w, 1, r[0]); P.rect(x, y + 1, w, 2, r[1]); P.rect(x, y + 3, w, 1, r[2]); P.rect(x, y + 4, w, 1, r[4] ?? r[3]);
  for(let i = 0; i < w; i++){ const b = ((x + i) / 13) | 0, t = hash(b, y, 27); if(t < 0.3) P.px(x + i, y + 1, r[0], 0.35); else if(t > 0.78) P.px(x + i, y + 2, r[2], 0.5); if((x + i) % 13 === 0){ P.rect(x + i, y + 1, 1, 3, r[3]); P.px(x + i, y, r[1]); } }
  P.rect(x + w - 3, y, 3, 4, r[4] ?? r[3], 0.2);
  if(stolar) for(let i = 1; i < w - 2; i += 3){ P.px(x + i, y + 1, stolar[1]); P.px(x + i + 1, y + 1, stolar[2]); P.px(x + i, y, stolar[0]); P.px(x + i + 1, y, stolar[0]); }
}
const LANG = { // nivå → rader [{x, y, w}] bakifrån och framåt (y = radens överkant)
  1: [{ x: 6, y: 28, w: 40 }, { x: 55, y: 28, w: 40 }, { x: 104, y: 28, w: 40 }],
  2: [{ x: 12, y: 28, w: 126 }, { x: 12, y: 33, w: 126 }],
  3: [{ x: 3, y: 23, w: 144 }, { x: 3, y: 28, w: 144 }, { x: 3, y: 33, w: 144 }],
  4: [{ x: 8, y: 23, w: 134 }, { x: 8, y: 28, w: 134 }, { x: 8, y: 33, w: 134 }],
  5: [{ x: 6, y: 18, w: 138 }, { x: 6, y: 23, w: 138 }, { x: 6, y: 28, w: 138 }, { x: 6, y: 33, w: 138 }]
};
function lang(G, O, n){
  const T = LANG[n], by = 38;
  if(n === 1){ for(const t of T){ skuggrad(G, t.x + 1, by, t.w, 2);
      bjalke(O, t.x, t.y - 6, t.w, 3, R.tra); bjalke(O, t.x, t.y, t.w, 3, R.tra);
      for(const px of [t.x + 2, t.x + (t.w >> 1) - 1, t.x + t.w - 4]){ stolpe(O, px, t.y - 3, 2, 3, R.mork); stolpe(O, px, t.y + 3, 2, by - t.y - 3, R.mork); } }
    return; }
  const x0 = T[0].x, w = T[0].w; skuggrad(G, x0 + 1, by, w + 1, 2);
  const tr = n === 5 ? R.sten : R.tra;
  if(n === 2){ vagg(O, x0, 18, w, 10, 'ligg', R.mork); mork(O, x0, 18, w, 3, 0.3);
    T.forEach(t => rad(O, t.x, t.y, t.w, tr));
    vagg(O, x0 - 3, 10, w + 6, 7, 'sta', R.tra, 3); O.rect(x0 - 3, 10, w + 6, 1, R.tra[0]); O.rect(x0 - 3, 17, w + 6, 1, R.mork[4]);
    for(const px of [x0, x0 + (w >> 1) - 1, x0 + w - 2]) stolpe(O, px, 18, 2, 20, R.mork);
  } else if(n === 3){ vagg(O, x0, 13, w, 10, 'ligg', R.mork); mork(O, x0, 13, w, 3, 0.3);
    T.forEach(t => rad(O, t.x, t.y, t.w, tr));
    vagg(O, x0 - 2, 4, w + 4, 8, 'sta', R.tra, 1); O.rect(x0 - 2, 4, w + 4, 1, R.tra[0]); O.rect(x0 - 2, 12, w + 4, 1, R.mork[4]);
    for(let i = 0; i < 4; i++) stolpe(O, x0 + Math.round(i * (w - 2) / 3), 13, 2, 25, R.mork);
    bjalke(O, x0, 36, w, 2, R.mork);
  } else if(n === 4){ vagg(O, x0, 13, w, 10, 'puts', R.puts); mork(O, x0, 13, w, 3, 0.26);
    for(let i = 12; i < w - 8; i += 22) fonster(O, x0 + i, 15, 7, 6, { sprojs: false });
    T.forEach(t => rad(O, t.x, t.y, t.w, tr));
    vagg(O, x0 - 6, 12, 6, 26, 'tegel', R.tegel); vagg(O, x0 + w, 12, 6, 26, 'tegel', R.tegel, 2);
    tak(O, 0, 3, 150, 10, R.tegel, 3);
    for(let i = 1; i < 3; i++) stolpe(O, x0 + Math.round(i * w / 3), 13, 2, 25, R.vit);
    bjalke(O, x0, 36, w, 2, R.sten.slice(1));
  } else { vagg(O, x0, 10, w, 8, 'puts', R.gra); mork(O, x0, 10, w, 3, 0.3);
    for(let i = 8; i < w - 10; i += 14) fonster(O, x0 + i, 12, 9, 5, { lyse: true, sprojs: false, karm: R.gra });
    T.forEach((t, i) => rad(O, t.x, t.y, t.w, tr, i % 2 ? KLUBB.slice(1) : R.vit));
    vagg(O, 0, 8, 6, 30, 'tegel', R.tegel); vagg(O, 144, 8, 6, 30, 'tegel', R.tegel, 2);
    tak(O, 0, 5, 150, 5, R.skiffer, 2); O.rect(0, 10, 150, 2, R.vit[0]); O.rect(0, 11, 150, 1, R.vit[2]); for(let i = 10; i < 150; i += 20) O.rect(i, 10, 2, 2, KLUBB[1]);
    for(let i = 1; i < 4; i++) stolpe(O, 6 + Math.round(i * 138 / 4), 12, 2, 6, R.vit);
    for(const fx of [18, 72, 126]) flagga(O, fx, 1, 4, fx === 72 ? R.vit : KLUBB, fx === 72 ? KLUBB[1] : CREAM);
    bjalke(O, x0, 36, w, 2, R.sten.slice(1));
    for(const sx of [40, 75, 110]){ O.rect(sx, 18, 3, 18, R.sten[2]); for(let y = 19; y < 36; y += 2) O.rect(sx, y, 3, 1, R.sten[0]); }       // trappor
  }
}
// kortsidan (ritad för vänster gavel): raderna är stående remsor som stiger bort från planen
const KORT = { 1: { n: 2, bw: 8, r: null }, 2: { n: 2, bw: 6 }, 3: { n: 3, bw: 6 }, 4: { n: 3, bw: 6 }, 5: { n: 4, bw: 6 } };
function kortRemsa(n, k){ const c = KORT[n], x = 30 - c.bw * (k + 1), topp = (n === 5 ? 14 : n === 4 ? 14 : 10) - 0, bot = 92; return { x, w: c.bw, y0: topp - k * 3 + 6, y1: bot - k * 3 - 4, lyft: k * 3 }; }
function kort(G, O, n){
  const c = KORT[n];
  for(let k = c.n - 1; k >= 0; k--){ const s = kortRemsa(n, k), h = s.y1 - s.y0 + 1;
    if(k === 0) skuggrad(G, 12, 91, 19, 2);
    if(n === 1){ // jordvall: gräs ovanpå, jord i slänten
      for(let j = 0; j < h; j++) for(let i = 0; i < s.w; i++){ const t = hash(s.x + i, s.y0 + j, 9); O.px(s.x + i, s.y0 + j, i === 0 ? PAL.gras[0] : t < 0.14 ? mix(PAL.jord[1], PAL.gras[2], 0.35) : t > 0.9 ? PAL.gras[1] : PAL.gras[2]); }
      for(let j = 0; j < s.lyft + 5; j++) for(let i = 0; i < s.w; i++) O.px(s.x + i, s.y1 + 1 + j, hash(s.x + i, j, 4) < 0.2 ? PAL.jord[3] : j === 0 ? PAL.jord[1] : PAL.jord[2]);
      for(let j = 0; j < h; j += 1) O.px(s.x + s.w - 1, s.y0 + j, PAL.jord[2]);
    } else { const r = n === 5 ? R.sten : R.tra;
      O.rect(s.x, s.y0, s.w, h, r[1]); O.rect(s.x, s.y0, 1, h, r[0]); O.rect(s.x + s.w - 2, s.y0, 1, h, r[2]); O.rect(s.x + s.w - 1, s.y0, 1, h, r[3]); O.rect(s.x, s.y0, s.w - 1, 1, r[0]);
      for(let j = 6; j < h; j += n === 5 ? 9 : 7) O.rect(s.x + 1, s.y0 + j, s.w - 3, 1, r[2]);
      if(n === 5) for(let j = 2; j < h - 2; j += 3){ const st = k % 2 ? KLUBB.slice(1) : R.vit; O.rect(s.x + 1, s.y0 + j, 2, 2, st[1]); O.px(s.x + 1, s.y0 + j, st[0]); }
      // gaveln mot kameran: plank eller sten under remsan
      const gr = n === 5 ? R.sten : R.mork; for(let j = 0; j < s.lyft + 4; j++){ O.rect(s.x, s.y1 + 1 + j, s.w, 1, j === 0 ? gr[3] : (j & 3) === 1 ? gr[1] : gr[2]); }
    } }
  const b = kortRemsa(n, c.n - 1);
  if(n === 3){ for(let y = b.y0; y < b.y1; y += 12) stolpe(O, b.x - 2, y - 4, 2, 6, R.mork); O.rect(b.x - 2, b.y0 - 3, 1, b.y1 - b.y0, R.tra[1]); }
  if(n >= 4){ const tr = n === 5 ? R.skiffer : R.tegel, tw = n === 5 ? 16 : 13, ty = b.y0 - 10, th = b.y1 - b.y0 + 1;
    for(let j = 0; j < th; j++) for(let i = 0; i < tw; i++){ const k = i % 4, q = (j + ((i / 4) | 0) * 3) % 6; O.px(1 + i, ty + j, k === 3 ? tr[3] : q === 0 ? tr[2] : k === 0 ? tr[0] : tr[1]); }
    O.rect(1, ty, tw, 1, tr[0]); O.rect(1 + tw, ty, 1, th, n === 5 ? R.vit[0] : tr[4]); O.rect(1, ty + th, tw + 1, 2, n === 5 ? R.vit[1] : R.mork[2]); O.rect(1, ty + th + 1, tw + 1, 1, n === 5 ? R.vit[3] : R.mork[4]);
    for(const px of [2, tw - 2]) stolpe(O, px, ty + th + 2, 2, 9, n === 5 ? R.vit : R.mork);
    if(n === 5){ flagga(O, 4, ty - 5, 5, KLUBB, CREAM); flagga(O, 4, ty + 40, 5, R.vit, KLUBB[1]); } }
}

// ---------- kiosk ----------
function kiosk(G, O, n){
  const by = 37;
  if(n === 1){ G.skugga(20, by, 12, 2, 0.26);
    O.rect(19, 9, 1, 16, R.gra[2]);                                                         // parasollets stång
    for(let j = 0; j < 5; j++){ const hw = [5, 9, 11, 12, 12][j]; for(let i = -hw; i < hw; i++){ const r = (((i + 12) / 4) | 0) & 1 ? R.vit : R.rod; O.px(20 + i, 5 + j, j === 0 ? r[0] : j === 4 ? r[2] : r[1]); } }
    O.rect(10, 22, 18, 9, R.rod[1]); O.rect(10, 22, 18, 1, R.rod[0]); O.rect(10, 26, 18, 2, R.vit[0]); O.rect(27, 23, 1, 8, R.rod[3]); O.rect(10, 30, 18, 1, R.rod[3]);
    O.rect(9, 21, 20, 1, R.tra[0]); O.rect(28, 23, 5, 1, R.gra[2]); O.px(32, 24, R.gra[3]);  // disk och handtag
    for(const cx of [14, 24]){ O.ellips(cx, 33, 3, 3, R.jarn[3]); O.ellips(cx, 33, 1, 1, R.gra[0]); }
    O.rect(13, 19, 4, 2, 0xc8643c); O.px(13, 19, 0xf0a070); O.rect(21, 19, 4, 2, PAL.gul[1]); rok(O, 15, 17);
    return; }
  if(n === 2){ skuggrad(G, 9, by, 24, 2);
    vagg(O, 8, 16, 24, 21, 'sta', R.tra); O.rect(11, 20, 18, 8, R.mork[4]); O.rect(11, 20, 18, 1, K); O.rect(10, 28, 20, 2, R.tra[0]); O.rect(10, 29, 20, 1, R.mork[1]);
    O.rect(13, 24, 3, 4, R.rod[1]); O.rect(18, 25, 4, 3, PAL.gul[1]); O.rect(24, 23, 3, 5, R.vit[0]); O.px(24, 23, R.rod[1]);       // flaskor och bröd på disken
    bjalke(O, 6, 12, 28, 4, R.mork); O.rect(6, 12, 28, 1, R.tra[1]);
    O.rect(15, 6, 10, 6, PAL.papper[1]); O.rect(15, 6, 10, 1, PAL.papper[0]); O.rect(17, 8, 6, 2, 0xc8643c); O.rect(17, 8, 6, 1, 0xf0a070); O.px(16, 9, PAL.gul[1]); O.px(23, 9, PAL.gul[1]);   // korvskylten
    tunna(O, 3, 32); return; }
  if(n === 3){ skuggrad(G, 5, by, 31, 2);
    vagg(O, 4, 15, 32, 22, 'puts', R.puts); O.rect(4, 35, 32, 2, R.sten[2]); O.rect(4, 35, 32, 1, R.sten[1]);
    O.rect(8, 21, 18, 8, R.mork[4]); O.rect(7, 29, 20, 2, R.tra[0]); O.rect(7, 30, 20, 1, R.mork[1]); O.rect(10, 25, 3, 4, R.rod[1]); O.rect(15, 26, 4, 3, PAL.gul[1]); O.rect(21, 24, 3, 5, R.vit[0]);
    dorr(O, 29, 24, 5, 11, R.bla, {}); bjalke(O, 2, 9, 36, 5, R.mork); O.rect(2, 9, 36, 1, R.tra[1]);
    markis(O, 5, 14, 24, 5, R.rod, R.vit);
    O.rect(13, 3, 12, 6, PAL.papper[1]); O.rect(13, 3, 12, 1, PAL.papper[0]); O.rect(15, 5, 6, 2, 0xc8643c); O.rect(15, 5, 6, 1, 0xf0a070); O.rect(22, 4, 2, 4, R.vit[0]); O.px(22, 4, R.bla[1]);
    return; }
  if(n === 4){ skuggrad(G, 4, by, 35, 2);
    vagg(O, 3, 16, 34, 21, 'puts', R.puts); O.rect(3, 35, 34, 2, R.sten[2]); O.rect(3, 35, 34, 1, R.sten[1]);
    skorsten(O, 28, 2, 6); rok(O, 30, 0); tak(O, 1, 6, 38, 10, R.tegel, 3); mork(O, 3, 16, 34, 1, 0.3);
    fonster(O, 7, 23, 15, 9, { lyse: true, lada: true }); markis(O, 5, 18, 19, 4, KLUBB, R.vit);
    dorr(O, 27, 22, 7, 13, R.bla, { ruta: true }); lykta(O, 24, 20);
    // kaffekoppen över dörren
    O.rect(29, 17, 3, 3, R.vit[0]); O.px(32, 18, R.vit[0]); O.px(30, 16, R.vit[2]);
    return; }
  skuggrad(G, 2, by, 38, 2);
  vagg(O, 1, 10, 38, 27, 'tegel', R.tegel); O.rect(1, 35, 38, 2, R.sten[2]); O.rect(1, 35, 38, 1, R.sten[0]); O.rect(1, 22, 38, 1, R.sten[1]);
  skorsten(O, 6, 0, 4); tak(O, 0, 3, 40, 7, R.skiffer, 3); mork(O, 1, 10, 38, 1, 0.3);
  for(const x of [4, 16, 28]) fonster(O, x, 12, 8, 7, { lyse: true, lada: true });
  markis(O, 2, 22, 36, 4, R.rod, R.vit);
  fonster(O, 3, 28, 11, 7, { lyse: true }); fonster(O, 26, 28, 11, 7, { lyse: true }); dorr(O, 16, 26, 8, 11, R.mork, { ruta: true, lyse: true, dubbel: true });
  // skylten: gaffel och kniv på rund bricka
  O.ellips(20, 6, 4, 3, PAL.papper[0]); O.rect(18, 4, 1, 5, R.gra[3]); O.rect(21, 4, 1, 5, R.gra[3]); O.px(17, 4, R.gra[3]); O.px(19, 4, R.gra[3]); O.px(22, 5, R.gra[3]);
}

// ---------- klubbhus ----------
function klubbhus(G, O, n){
  const by = 53;
  if(n === 1){ skuggrad(G, 20, by, 27, 2);
    vagg(O, 19, 33, 26, 20, 'sta', R.tra); bjalke(O, 16, 28, 32, 5, R.mork); O.rect(16, 28, 32, 1, R.tra[1]); mork(O, 19, 33, 26, 1, 0.3);
    dorr(O, 23, 39, 7, 14, R.mork, {}); fonster(O, 34, 38, 7, 6, {}); tunna(O, 46, 48); bollLiten(O, 14, 50); return; }
  if(n === 2){ skuggrad(G, 13, by, 41, 2);
    vagg(O, 12, 36, 40, 17, 'sta', R.rod); O.rect(12, 51, 40, 2, R.sten[2]); O.rect(12, 51, 40, 1, R.sten[1]); O.rect(12, 36, 1, 15, R.vit[0]); O.rect(51, 36, 1, 15, R.vit[2]);
    skorsten(O, 40, 18, 8); rok(O, 42, 16); tak(O, 9, 24, 46, 12, R.gra, 4); mork(O, 12, 36, 40, 1, 0.3);
    dorr(O, 28, 40, 7, 11, R.vit, { karm: R.vit }); fonster(O, 16, 40, 8, 7, { lada: true }); fonster(O, 40, 40, 8, 7, { lada: true }); buske(O, 6, 49, 0xff7a8a); return; }
  if(n === 3 || n === 4){ skuggrad(G, 6, by, 55, 2);
    vagg(O, 5, 31, 54, 22, 'ligg', R.tra); O.rect(5, 51, 54, 2, R.sten[2]); O.rect(5, 51, 54, 1, R.sten[1]);
    skorsten(O, 46, 10, 8); rok(O, 48, 8); tak(O, 2, 16, 60, 15, R.tegel, 5); mork(O, 5, 31, 54, 1, 0.3);
    fonster(O, 10, 37, 10, 8, { lyse: true, lada: true, luckor: KLUBB }); fonster(O, 44, 37, 10, 8, { lyse: true, lada: true, luckor: KLUBB });
    dorr(O, 27, 37, 10, 14, R.mork, { dubbel: true, ruta: true });
    // klubbmärket över dörren
    O.rect(30, 26, 5, 4, KLUBB[1]); O.rect(31, 30, 3, 1, KLUBB[2]); O.px(32, 31, KLUBB[3]); O.px(32, 28, CREAM); O.px(31, 27, CREAM); O.px(33, 27, CREAM); O.rect(30, 26, 5, 1, KLUBB[0]);
    if(n === 4){ // kupa på taket, veranda med stolpar, räcke och trappsteg
      O.rect(12, 19, 9, 7, R.puts[1]); fonster(O, 14, 20, 5, 5, { lyse: true, sprojs: false }); O.rect(11, 18, 11, 1, R.tegel[0]); O.rect(11, 19, 11, 1, R.tegel[3]);
      tak(O, 16, 31, 32, 5, R.tegel, 2, 2); for(const px of [18, 30, 44]) stolpe(O, px + (px === 30 ? -8 : 0), 36, 2, 15, R.vit);
      stolpe(O, 40, 36, 2, 15, R.vit);
      for(const [a, b] of [[18, 22], [40, 46]]){ O.rect(a, 45, b - a, 1, R.vit[0]); for(let x = a + 1; x < b; x += 2) O.rect(x, 46, 1, 5, R.vit[1]); }
      O.rect(24, 51, 16, 2, R.sten[0]); O.rect(24, 52, 16, 1, R.sten[2]); lykta(O, 39, 38); buske(O, 0, 49, 0xffd24f); buske(O, 58, 49, 0xff7a8a);
    } else { bjalke(O, 9, 49, 12, 2, R.mork); stolpe(O, 10, 51, 1, 2, R.mork); stolpe(O, 19, 51, 1, 2, R.mork); buske(O, 58, 49, 0xffd24f); }
    return; }
  skuggrad(G, 3, by, 61, 2);
  vagg(O, 2, 24, 60, 29, 'tegel', R.tegel); O.rect(2, 51, 60, 2, R.sten[2]); O.rect(2, 51, 60, 1, R.sten[0]); O.rect(2, 37, 60, 1, R.sten[1]);
  for(let y = 24; y < 51; y += 4){ O.rect(2, y, 3, 2, R.sten[0]); O.rect(59, y, 3, 2, R.sten[1]); }                                     // hörnstenar
  skorsten(O, 8, 6, 8); skorsten(O, 50, 6, 8); rok(O, 52, 4);
  tak(O, 0, 12, 64, 12, R.skiffer, 5); mork(O, 2, 24, 60, 1, 0.3);
  // mittgavel med klubbmärke
  O.rect(24, 16, 16, 8, R.tegel[1]); gavel(O, 22, 20, 16, 9, 'puts', R.tegel, R.vit); O.ellips(31.5, 14, 3, 3, R.vit[0]); O.ellips(31.5, 14, 2, 2, KLUBB[1]); O.px(31, 13, CREAM); O.px(32, 14, CREAM);
  flagga(O, 31, 1, 7, KLUBB, CREAM);
  for(const x of [6, 17, 39, 50]) fonster(O, x, 27, 8, 8, { lyse: x !== 17, lada: true });
  fonster(O, 28, 27, 8, 8, { lyse: true });
  fonster(O, 6, 40, 10, 9, { lyse: true, luckor: KLUBB }); fonster(O, 48, 40, 10, 9, { lyse: true, luckor: KLUBB });
  dorr(O, 26, 39, 12, 12, R.mork, { dubbel: true, ruta: true, lyse: true }); O.rect(24, 37, 16, 2, R.vit[0]); O.rect(24, 38, 16, 1, R.vit[2]); stolpe(O, 24, 39, 2, 12, R.vit); stolpe(O, 38, 39, 2, 12, R.vit);
  O.rect(22, 51, 20, 2, R.sten[0]); O.rect(22, 52, 20, 1, R.sten[2]); lykta(O, 20, 41); lykta(O, 42, 41); buske(O, 17, 49, 0xff7a8a); buske(O, 43, 49, 0xffd24f);
}

// ---------- träningsplan ----------
function gronYta(G, x, y, w, h, n){ for(let j = 0; j < h; j++) for(let i = 0; i < w; i++){ const horn = (i === 0 || i === w - 1) && (j === 0 || j === h - 1); if(horn) continue;
  let c = n >= 3 ? ((((i / 8) | 0) & 1) ? MK : LJ) : LJ; const t = hash(x + i, y + j, 3); if(t < 0.03) c = mix(c, PAL.gras[0], 0.4); else if(t > 0.97) c = mix(c, PAL.gras[3], 0.3); G.px(x + i, y + j, c); } }
function traning(G, O, n){
  if(n === 5){ const by = 45; skuggrad(G, 3, by, 61, 2);
    vagg(O, 2, 22, 60, 24, 'puts', R.puts); O.rect(2, 44, 60, 2, R.sten[2]); O.rect(2, 44, 60, 1, R.sten[1]);
    // välvt tak i skiffer
    for(let i = 0; i < 64; i++){ const t = (i - 31.5) / 32, top = Math.round(4 + t * t * 14); for(let y = top; y < 23; y++){ const k = (y - top), q = (i + ((y / 3) | 0) * 2) % 5; O.px(i, y, y === 22 ? R.skiffer[4] : k === 0 ? R.skiffer[0] : y % 3 === 2 ? R.skiffer[3] : q === 0 ? R.skiffer[2] : R.skiffer[1]); } }
    mork(O, 2, 23, 60, 1, 0.3);
    // den öppna porten: konstgräs, linjer och lampor där inne
    O.rect(12, 26, 40, 18, R.mork[4]); for(let j = 0; j < 12; j++) for(let i = 0; i < 38; i++) O.px(13 + i, 32 + j, (((i / 6) | 0) & 1) ? MK : LJ);
    O.rect(13, 27, 38, 5, 0x3a4a44); for(const lx of [18, 31, 44]){ O.rect(lx, 27, 3, 1, R.lyse[0]); O.px(lx + 1, 28, R.lyse[1], 0.6); }
    O.rect(13, 37, 38, 1, CREAM); O.rect(31, 32, 1, 12, CREAM); litetMal(O, 15, 33, 8, 5); kon(O, 38, 38); kon(O, 45, 35); bollLiten(O, 27, 40);
    stolpe(O, 10, 25, 2, 19, R.vit); stolpe(O, 52, 25, 2, 19, R.vit); O.rect(10, 24, 44, 2, R.vit[0]); O.rect(10, 25, 44, 1, R.vit[2]);
    fonster(O, 4, 30, 5, 6, { sprojs: false }); fonster(O, 55, 30, 5, 6, { sprojs: false }); flagga(O, 31, 0, 5, KLUBB, CREAM);
    return; }
  gronYta(G, 4, 14, 56, 30, n);
  const linje = (x, y, w, h) => { for(let i = 0; i < w; i++) for(let j = 0; j < h; j++) G.px(x + i, y + j, n < 3 ? mix(CREAM, LJ, 0.25) : CREAM); };
  if(n >= 2){ linje(8, 17, 48, 1); linje(8, 40, 48, 1); linje(8, 17, 1, 24); linje(55, 17, 1, 24); linje(31, 17, 1, 24); }
  if(n >= 3){ for(let a = 0; a < 360; a += 6) G.px(Math.round(31.5 + 7 * Math.cos(a * Math.PI / 180)), Math.round(28.5 + 5 * Math.sin(a * Math.PI / 180)), CREAM); }
  const sk = (x, y, r = 3) => G.skugga(x, y, r, 1, 0.24);
  if(n === 1){ kon(O, 16, 24); sk(18, 29); kon(O, 42, 32); sk(44, 37); bollLiten(O, 30, 30); sk(31, 33, 2); return; }
  if(n >= 3){ // stängsel bakom och på sidorna
    for(let i = 3; i < 61; i++) for(let j = 5; j < 13; j++) if((i + j) % 2 === 0) O.px(i, j, R.gra[1], 0.75);
    O.rect(3, 4, 58, 1, R.gra[0]); O.rect(3, 13, 58, 1, R.gra[3]); for(let x = 3; x <= 60; x += 19) stolpe(O, x, 3, 2, 12, R.gra.slice(1));
    for(const x of [2, 61]){ O.rect(x, 14, 1, 30, R.gra[2]); for(let y = 16; y < 44; y += 9) O.rect(x - (x === 2 ? 0 : 1), y, 2, 3, R.gra[1]); } }
  litetMal(O, 25, n >= 3 ? 14 : 12, 14, 7); sk(32, n >= 3 ? 21 : 19, 7);
  for(const [x, y] of [[12, 24], [20, 32], [12, 36], [44, 22], [50, 30]]){ kon(O, x, y); sk(x + 2, y + 5); }
  bollLiten(O, 34, 27); sk(35, 30, 2);
  if(n === 4){ // bollkanon, dockor och stege
    O.rect(40, 33, 8, 5, R.bla[2]); O.rect(40, 33, 8, 1, R.bla[0]); O.rect(46, 31, 5, 3, R.jarn[2]); O.px(50, 31, R.jarn[4]); O.ellips(42, 39, 1, 1, R.jarn[4]); O.ellips(47, 39, 1, 1, R.jarn[4]); sk(44, 41, 5);
    for(const x of [9, 15, 21]){ O.rect(x, 26 - (x === 15 ? 1 : 0), 3, 3, R.rod[1]); O.rect(x - 1, 29 - (x === 15 ? 1 : 0), 5, 6, R.rod[1]); O.rect(x - 1, 29 - (x === 15 ? 1 : 0), 1, 6, R.rod[0]); O.rect(x + 1, 35 - (x === 15 ? 1 : 0), 1, 3, R.gra[3]); sk(x + 1, 38, 3); }
    for(let i = 0; i < 6; i++){ G.rect(24 + i * 3, 36, 1, 4, PAL.gul[1]); } G.rect(24, 36, 16, 1, PAL.gul[0]); G.rect(24, 39, 16, 1, PAL.gul[2]);
  }
}

// ---------- akademi ----------
function minplan(G, O, y){ for(let j = 0; j < 9; j++) for(let i = 0; i < 44; i++){ if((i === 0 || i === 43) && (j === 0 || j === 8)) continue; G.px(2 + i, y + j, (((i / 6) | 0) & 1) ? MK : LJ); }
  for(let i = 1; i < 43; i++){ G.px(2 + i, y + 1, CREAM); G.px(2 + i, y + 7, CREAM); } for(let j = 1; j < 8; j++){ G.px(3, y + j, CREAM); G.px(44, y + j, CREAM); G.px(23, y + j, CREAM); }
  litetMal(O, 4, y + 1, 3, 6); kon(O, 30, y + 2); bollLiten(O, 18, y + 4); }
function akademi(G, O, n){
  const by = 45;
  if(n === 1){ G.skugga(24, by, 14, 2, 0.26);
    for(let j = 0; j < 20; j++){ const hw = Math.round(2 + j * 0.62); for(let i = -hw; i <= hw; i++){ const r = (((i + 20) / 3) | 0) & 1 ? R.rod : R.vit; O.px(24 + i, 25 + j, i === -hw ? r[0] : i > hw * 0.5 ? r[2] : r[1]); } }
    for(let j = 0; j < 11; j++){ const hw = Math.round(j * 0.35); O.rect(24 - hw, 34 + j, hw * 2 + 1, 1, R.mork[4]); }
    O.rect(24, 17, 1, 8, R.tra[2]); O.rect(25, 17, 4, 3, KLUBB[1]); O.rect(25, 17, 4, 1, KLUBB[0]); O.px(28, 19, -1);
    O.linje(11, 44, 8, 45, R.tra[3]); O.linje(37, 44, 40, 45, R.tra[3]); kon(O, 4, 39); bollLiten(O, 39, 39); return; }
  if(n === 2){ skuggrad(G, 11, by, 29, 2);
    vagg(O, 10, 27, 28, 19, 'sta', R.tra); bjalke(O, 7, 22, 34, 5, R.mork); O.rect(7, 22, 34, 1, R.tra[1]); mork(O, 10, 27, 28, 1, 0.3);
    dorr(O, 29, 33, 6, 13, R.mork, {});
    // taktiktavlan
    O.rect(12, 30, 14, 10, R.tra[0]); O.rect(13, 31, 12, 8, 0x3c6a56); O.px(15, 33, CREAM); O.px(17, 35, CREAM); O.px(22, 33, PAL.gul[1]); O.px(21, 36, PAL.gul[1]); O.linje(18, 33, 20, 34, CREAM); O.rect(13, 38, 12, 1, 0x2a4c40);
    kon(O, 3, 40); kon(O, 42, 40); bollLiten(O, 22, 43); return; }
  if(n === 3 || n === 4){ const dy = n === 4 ? -11 : 0, b = by + dy; skuggrad(G, 7, b, 35, 2);
    vagg(O, 6, 28 + dy, 36, 18, 'sta', R.rod); O.rect(6, 44 + dy, 36, 2, R.sten[2]); O.rect(6, 44 + dy, 36, 1, R.sten[1]); O.rect(6, 28 + dy, 1, 16, R.vit[0]); O.rect(41, 28 + dy, 1, 16, R.vit[2]);
    tak(O, 3, 17 + dy, 42, 11, R.gra, 4); mork(O, 6, 28 + dy, 36, 1, 0.3);
    // klocktornet
    O.rect(21, 11 + dy, 6, 7, R.vit[1]); O.rect(21, 11 + dy, 1, 7, R.vit[0]); O.rect(23, 13 + dy, 2, 3, PAL.gul[1]); O.px(23, 13 + dy, PAL.gul[0]); O.rect(20, 9 + dy, 8, 2, R.gra[2]); O.rect(22, 8 + dy, 4, 1, R.gra[1]); O.px(23, 7 + dy, PAL.gul[1]);
    dorr(O, 20, 34 + dy, 8, 10, R.vit, { karm: R.vit, dubbel: true }); fonster(O, 9, 32 + dy, 8, 8, { lada: n === 3 }); fonster(O, 31, 32 + dy, 8, 8, { lada: n === 3 });
    if(n === 4) minplan(G, O, 37); else { kon(O, 1, 41); bollLiten(O, 44, 43); }
    return; }
  skuggrad(G, 3, 35, 45, 2);
  vagg(O, 2, 13, 44, 22, 'tegel', R.sten); O.rect(2, 33, 44, 2, R.sten[3]); O.rect(2, 33, 44, 1, R.sten[2]); O.rect(2, 23, 44, 1, R.sten[0]);
  tak(O, 0, 5, 48, 8, R.skiffer, 3); mork(O, 2, 13, 44, 1, 0.3);
  for(const x of [5, 14, 27, 36]) fonster(O, x, 15, 7, 7, { lyse: true });
  fonster(O, 5, 26, 9, 6, { lyse: true }); fonster(O, 34, 26, 9, 6, { lyse: true });
  dorr(O, 19, 25, 10, 9, R.bla, { dubbel: true, ruta: true }); O.rect(17, 23, 14, 2, R.vit[0]); O.rect(17, 24, 14, 1, R.vit[2]);
  O.ellips(23.5, 18, 2, 2, KLUBB[1]); O.px(23, 17, CREAM); O.px(24, 18, CREAM);
  flagga(O, 8, 0, 5, KLUBB, CREAM); flagga(O, 36, 0, 5, R.vit, KLUBB[1]);
  minplan(G, O, 37);
}

// ---------- strålkastare ----------
function ljus(G, O, n){
  const by = 45; G.skugga(6, by + 1, n >= 4 ? 4 : 3, 1, 0.26);
  const lampa = (x, y) => { O.rect(x, y, 2, 2, R.lyse[1]); O.px(x, y, R.lyse[0]); };
  if(n === 1){ stolpe(O, 5, 28, 2, 18, R.tra.slice(1)); O.rect(4, 20, 4, 1, R.jarn[3]); O.rect(5, 19, 2, 1, R.jarn[2]); O.rect(4, 21, 4, 5, R.lyse[1]); O.rect(4, 21, 1, 5, R.lyse[0]); O.px(7, 25, R.lyse[2]); O.rect(4, 26, 4, 2, R.jarn[3]); return; }
  if(n === 2){ stolpe(O, 5, 19, 2, 27, R.tra.slice(1)); O.rect(2, 19, 8, 2, R.mork[2]); O.rect(2, 19, 8, 1, R.mork[0]); O.rect(3, 13, 6, 6, R.jarn[2]); O.rect(3, 13, 6, 1, R.jarn[0]); O.rect(4, 14, 4, 4, R.lyse[1]); O.rect(4, 14, 2, 2, R.lyse[0]); O.rect(4, 44, 4, 2, R.tra[3]); return; }
  const mast = (y0, gles) => { for(let y = y0; y <= by; y++){ const bred = gles && y > by - 10 ? 1 : 0; O.px(4 - bred, y, R.jarn[1]); O.px(7 + bred, y, R.jarn[3]); if(gles){ const k = (y - y0) % 4; O.px(4 + (k < 2 ? 1 : 2), y, R.jarn[2]); if(k === 3) O.rect(5, y, 2, 1, R.jarn[2]); } else O.rect(5, y, 2, 1, R.jarn[2]); }
    O.rect(3, by - 1, 6, 2, R.sten[2]); O.rect(3, by - 1, 6, 1, R.sten[0]); };
  if(n === 3){ mast(16, false); O.rect(2, 9, 8, 7, R.jarn[3]); O.rect(2, 9, 8, 1, R.jarn[1]); lampa(3, 11); lampa(7, 11); O.px(2, 16, R.jarn[4]); return; }
  if(n === 4){ mast(14, true); O.rect(1, 4, 10, 10, R.jarn[3]); O.rect(1, 4, 10, 1, R.jarn[1]); for(const y of [6, 10]){ lampa(3, y); lampa(7, y); } return; }
  mast(14, true); O.rect(1, 1, 10, 13, R.jarn[3]); O.rect(1, 1, 10, 1, R.jarn[1]); for(const y of [3, 6, 9]){ lampa(3, y); lampa(7, y); } O.rect(1, 12, 10, 2, R.jarn[4]); O.px(0, 5, R.lyse[0], 0.8); O.px(11, 5, R.lyse[0], 0.8); O.px(0, 9, R.lyse[0], 0.6); O.px(11, 9, R.lyse[0], 0.6);
}

// ---------- parkering ----------
function bil(O, G, x, y, r){ G.skugga(x + 7, y + 8, 8, 1, 0.3); const D = r[3] ?? r[2];
  // kaross med rundad front, tak med två rutor, dörrlinje, lyktor och fälgar
  O.rect(x, y + 3, 14, 4, r[1]); O.rect(x + 1, y + 3, 12, 1, r[0]); O.rect(x, y + 5, 14, 1, r[2]); O.rect(x, y + 6, 14, 1, D); O.px(x, y + 3, r[2]);
  O.rect(x + 3, y, 7, 3, r[1]); O.rect(x + 3, y, 7, 1, r[0]); O.px(x + 10, y + 1, r[1]); O.px(x + 10, y + 2, r[1]); O.px(x + 11, y + 2, r[1]); O.px(x + 2, y + 2, r[1]);
  O.rect(x + 3, y + 1, 3, 2, R.glas[1]); O.px(x + 3, y + 1, R.glas[0]); O.px(x + 4, y + 1, R.glas[0]); O.rect(x + 7, y + 1, 3, 2, R.glas[2]); O.px(x + 7, y + 1, R.glas[1]);
  O.rect(x + 6, y + 3, 1, 3, r[2]); O.px(x + 8, y + 4, D); O.px(x + 13, y + 4, R.lyse[0]); O.px(x, y + 4, R.rod[1]); O.px(x + 13, y + 6, R.gra[2]);
  for(const hx of [x + 3, x + 10]){ O.ellips(hx, y + 7, 1, 1, R.jarn[4]); O.px(hx, y + 7, R.gra[0]); } }
function buss(O, G, x, y){ G.skugga(x + 15, y + 13, 15, 1, 0.28);
  O.rect(x, y, 30, 11, R.vit[0]); O.rect(x, y, 30, 1, CREAM); O.rect(x, y + 6, 30, 3, KLUBB[1]); O.rect(x, y + 6, 30, 1, KLUBB[0]); O.rect(x, y + 9, 30, 2, R.vit[2]); O.rect(x + 29, y + 1, 1, 10, R.vit[2]);
  for(let i = 2; i < 24; i += 5){ O.rect(x + i, y + 2, 4, 3, R.glas[1]); O.px(x + i, y + 2, R.glas[0]); } O.rect(x + 25, y + 2, 4, 6, R.glas[2]); O.px(x + 25, y + 2, R.glas[0]); O.px(x + 29, y + 9, R.lyse[0]);
  O.px(x + 12, y + 7, CREAM); O.px(x + 13, y + 7, CREAM);
  for(const hx of [x + 6, x + 23]){ O.ellips(hx, y + 11, 2, 2, R.jarn[4]); O.px(hx, y + 11, R.gra[1]); } }
function cykel(O, x, y, c){ for(const hx of [x + 2, x + 8]){ O.ellips(hx, y + 4, 2, 2, R.jarn[3]); for(const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) O.d[(y + 4 + dy) * O.w + hx + dx] = -1; O.px(hx, y + 4, R.gra[1]); }
  O.linje(x + 2, y + 4, x + 5, y + 1, c); O.linje(x + 5, y + 1, x + 8, y + 4, c); O.linje(x + 5, y + 4, x + 5, y + 1, c); O.rect(x + 4, y, 3, 1, R.mork[3]); O.rect(x + 8, y, 2, 1, R.jarn[3]); O.px(x + 8, y + 1, c); }
function parkering(G, O, n){
  const asf = n >= 3;
  for(let j = 0; j < 30; j++) for(let i = 0; i < 60; i++){ const horn = (i < 2 && (j < 2 - i || j > 27 + i)) || (i > 57 && (j < i - 57 || j > 86 - i)); if(horn) continue;
    const t = hash(i, j, 21); let c;
    if(asf){ c = t < 0.04 ? R.asfalt[0] : t > 0.96 ? R.asfalt[2] : R.asfalt[1]; if(j === 0 || i === 0) c = R.sten[1]; if(j === 29 || i === 59) c = R.sten[3]; }
    else { const b = mix(PAL.sand[1], PAL.jord[0], 0.45); c = t < 0.07 ? PAL.sand[0] : t > 0.93 ? PAL.jord[1] : b; if(j === 0 || i === 0 || j === 29 || i === 59) c = hash(i, j, 22) < 0.7 ? PAL.jord[2] : mix(b, G0, 0.5); }
    G.px(2 + i, 8 + j, c); }
  if(!asf){ for(const y of [20, 27]) for(let i = 6; i < 54; i++) if(hash(i, y, 5) > 0.25) G.px(2 + i, y + (i > 30 ? 1 : 0), PAL.jord[1]); }
  else { for(let i = 5; i < 58; i += 9){ G.rect(2 + i, 10, 1, 10, CREAM); G.rect(2 + i, 27, 1, 10, CREAM); } }
  if(n === 1){ stolpe(O, 5, 4, 2, 8, R.tra.slice(1)); O.rect(2, 2, 8, 4, PAL.papper[1]); O.rect(2, 2, 8, 1, PAL.papper[0]); O.ellips(5.5, 3.5, 1, 1, R.mork[3]);
    O.rect(52, 30, 4, 2, R.sten[1]); O.px(52, 30, R.sten[0]); O.rect(53, 32, 3, 1, R.sten[3]); return; }
  if(n === 2){ O.rect(8, 16, 22, 1, R.gra[1]); for(let x = 8; x <= 30; x += 5) O.rect(x, 16, 1, 5, R.gra[2]); G.skugga(19, 22, 12, 1, 0.22);
    cykel(O, 9, 14, R.rod[1]); cykel(O, 20, 15, R.bla[1]); cykel(O, 40, 26, KLUBB[1]); G.skugga(45, 33, 5, 1, 0.22);
    stolpe(O, 56, 2, 2, 8, R.tra.slice(1)); O.rect(53, 0, 8, 4, PAL.papper[1]); O.rect(53, 0, 8, 1, PAL.papper[0]); return; }
  // skylt och lykta
  stolpe(O, 59, 3, 1, 9, R.gra.slice(1)); O.rect(57, 0, 5, 5, R.bla[2]); O.rect(57, 0, 5, 1, R.bla[0]); O.rect(59, 1, 1, 3, CREAM); O.px(60, 1, CREAM); O.px(60, 2, CREAM);
  if(n === 3){ bil(O, G, 9, 12, R.rod); return; }
  if(n === 4){ bil(O, G, 8, 11, R.rod); bil(O, G, 26, 11, R.bla); bil(O, G, 17, 28, R.halm); bil(O, G, 44, 28, R.vit); return; }
  buss(O, G, 6, 8); bil(O, G, 44, 11, R.rod); bil(O, G, 8, 28, R.bla); bil(O, G, 26, 28, R.halm); bil(O, G, 44, 28, R.gra);
  stolpe(O, 3, 0, 1, 10, R.jarn.slice(1)); O.rect(2, 0, 4, 2, R.jarn[3]); O.rect(3, 2, 2, 1, R.lyse[0]);
}

// ---------- fanshop ----------
function halsduk(P, x, y, h, c){ for(let j = 0; j < h; j++){ P.px(x, y + j, (j & 1) ? CREAM : c[1]); P.px(x + 1, y + j, (j & 1) ? R.vit[2] : c[2]); } P.px(x, y + h, c[3]); }
function butik(G, O, n){
  const by = 37;
  if(n === 1){ G.skugga(20, by, 13, 2, 0.26);
    bjalke(O, 8, 25, 24, 3, R.tra); stolpe(O, 10, 28, 2, 9, R.mork); stolpe(O, 28, 28, 2, 9, R.mork); O.linje(12, 30, 27, 35, R.mork[2]);
    for(let i = 0; i < 4; i++) halsduk(O, 12 + i * 4, 26, 6, i % 2 ? R.vit : KLUBB.slice(0));
    trojaLiten(O, 22, 20, KLUBB.slice(1), CREAM); O.rect(11, 22, 5, 3, KLUBB[2]); O.rect(11, 22, 5, 1, KLUBB[1]); O.px(16, 24, KLUBB[3]);
    O.rect(33, 12, 1, 25, R.tra[2]); O.rect(34, 12, 5, 3, KLUBB[1]); O.rect(34, 12, 5, 1, KLUBB[0]); O.px(38, 14, -1); O.px(36, 13, CREAM); return; }
  if(n === 2){ skuggrad(G, 7, by, 27, 2);
    stolpe(O, 6, 14, 2, 23, R.mork); stolpe(O, 32, 14, 2, 23, R.mork); O.rect(8, 17, 24, 1, R.mork[1]);
    trojaLiten(O, 10, 18, KLUBB.slice(1), CREAM); trojaLiten(O, 17, 18, R.vit, KLUBB[1]); trojaLiten(O, 24, 18, R.rod.slice(1));
    vagg(O, 6, 28, 28, 9, 'sta', R.tra); O.rect(5, 26, 30, 2, R.tra[0]); O.rect(5, 27, 30, 1, R.mork[1]);
    for(let i = 0; i < 5; i++) halsduk(O, 9 + i * 5, 28, 5, i % 2 ? R.vit : KLUBB.slice(0));
    markis(O, 3, 8, 34, 6, KLUBB.slice(1), R.vit); O.rect(3, 7, 34, 1, R.mork[1]); return; }
  if(n === 3){ skuggrad(G, 7, by, 29, 2);
    vagg(O, 6, 17, 28, 20, 'ligg', R.tra); O.rect(6, 35, 28, 2, R.sten[2]); O.rect(6, 35, 28, 1, R.sten[1]);
    tak(O, 3, 8, 34, 9, R.mork, 3); mork(O, 6, 17, 28, 1, 0.3);
    O.rect(9, 21, 13, 11, R.vit[1]); O.rect(9, 21, 13, 1, R.vit[0]); O.rect(10, 22, 11, 9, 0x5a4a4e); trojaLiten(O, 11, 24, KLUBB.slice(1), CREAM); halsduk(O, 18, 23, 6, KLUBB.slice(0)); O.rect(8, 32, 15, 1, R.vit[2]);
    dorr(O, 25, 22, 6, 13, R.mork, { ruta: true });
    for(let i = 0; i < 7; i++){ O.px(8 + i * 4, 18 + (i % 2), i % 2 ? CREAM : KLUBB[1]); O.px(9 + i * 4, 19 - (i % 2 ? 0 : 1) + 1, i % 2 ? KLUBB[1] : CREAM); }
    return; }
  if(n === 4){ skuggrad(G, 4, by, 35, 2);
    vagg(O, 3, 15, 34, 22, 'puts', R.puts); O.rect(3, 35, 34, 2, R.sten[2]); O.rect(3, 35, 34, 1, R.sten[1]);
    tak(O, 1, 5, 38, 10, R.tegel, 3); mork(O, 3, 15, 34, 1, 0.3);
    O.rect(15, 1, 10, 8, PAL.papper[1]); O.rect(15, 1, 10, 1, PAL.papper[0]); O.rect(15, 8, 10, 1, PAL.papper[3]); O.ellips(19.5, 4.5, 2, 2, CREAM); O.px(19, 4, 0x5e3a20); O.px(21, 5, 0x5e3a20); O.px(18, 6, 0x5e3a20);
    O.rect(5, 22, 20, 11, R.vit[1]); O.rect(5, 22, 20, 1, R.vit[0]); O.rect(6, 23, 18, 9, 0x5a4a4e); trojaLiten(O, 7, 25, KLUBB.slice(1), CREAM); trojaLiten(O, 14, 25, R.vit, KLUBB[1]); halsduk(O, 21, 24, 6, KLUBB.slice(0)); O.rect(4, 33, 22, 1, R.vit[2]);
    markis(O, 4, 17, 22, 4, KLUBB.slice(1), R.vit); dorr(O, 28, 22, 7, 13, KLUBB.slice(1), { ruta: true, lyse: true }); lykta(O, 28, 16);
    return; }
  skuggrad(G, 2, by, 38, 2);
  vagg(O, 1, 10, 38, 27, 'tegel', R.tegel); O.rect(1, 35, 38, 2, R.sten[2]); O.rect(1, 35, 38, 1, R.sten[0]); O.rect(1, 21, 38, 2, R.vit[0]); O.rect(1, 22, 38, 1, R.vit[2]);
  tak(O, 0, 4, 40, 6, R.skiffer, 2); mork(O, 1, 10, 38, 1, 0.3);
  for(const x of [4, 28]) fonster(O, x, 12, 8, 7, { lyse: true, lada: true });
  O.ellips(19.5, 15, 4, 4, R.vit[0]); O.ellips(19.5, 15, 3, 3, CREAM); O.px(19, 15, 0x5e3a20); O.px(20, 15, 0x5e3a20); O.px(18, 13, 0x5e3a20); O.px(22, 14, 0x5e3a20); O.px(21, 17, 0x5e3a20); O.px(17, 16, 0x5e3a20);
  markis(O, 2, 23, 36, 3, KLUBB.slice(1), R.vit);
  for(const x of [3, 26]){ O.rect(x, 27, 11, 8, R.vit[1]); O.rect(x, 27, 11, 1, R.vit[0]); O.rect(x + 1, 28, 9, 6, 0x5a4a4e); }
  trojaLiten(O, 5, 29, KLUBB.slice(1), CREAM); halsduk(O, 11, 28, 5, R.vit); trojaLiten(O, 28, 29, R.vit, KLUBB[1]); halsduk(O, 34, 28, 5, KLUBB.slice(0));
  dorr(O, 16, 26, 8, 11, KLUBB.slice(1), { ruta: true, lyse: true, dubbel: true }); flagga(O, 34, 0, 5, KLUBB, CREAM);
}

// ---------- s6: arenan växer vidare – läktarnas nivå 6–10 och fyra nya byggnader (21 dec) ----------
// Långsidestribunen blir 150 × 56 från nivå 6 (16 rader högre, mot den bakre raden), kortsidan är kvar i 32 × 96.
// 6: fem rader i klubbens färger och tak · 7: två våningar med en gång emellan · 8: tre rader uppe och ett stålfackverkstak ·
// 9: strålkastare längs taket och klubbens sköld · 10: guldkant, glastorn och en entré med röd matta.
const GULD = PAL.gul;
const TRAPP = [40, 75, 110];
// stolarna i block: sektion för sektion (trapporna delar) och rad för rad växlar klubbens grönt och gräddvitt
function stolar(P, x, y, w, j, guldMitt){
  for(let i = 1; i < w - 2; i += 3){ const s = TRAPP.filter(v => v < x + i).length, mitt = guldMitt && s === 2 && j < 2;
    const st = mitt ? GULD.slice(0) : ((s + j) & 1) ? KLUBB.slice(1) : R.vit;
    P.px(x + i, y, st[0]); P.px(x + i + 1, y, st[0]); P.px(x + i, y + 1, st[1]); P.px(x + i + 1, y + 1, st[1]); P.px(x + i, y + 2, st[2]); P.px(x + i + 1, y + 2, st[2]); } }
const L6 = {
  6: { nedre: [26, 31, 36, 41, 46], vagg: [20, 26], takY: 12, takH: 6 },
  7: { nedre: [31, 36, 41, 46], gang: [24, 31], ovre: [14, 19], vagg: [11, 14], takY: 4, takH: 5 },
  8: { nedre: [31, 36, 41, 46], gang: [24, 31], ovre: [9, 14, 19], takY: 2, takH: 5 }
};
const l6 = (n) => L6[Math.min(8, n)];
function langStor(G, O, n){
  const C = l6(n), x0 = 6, w = 138, by = 54, stal = n >= 8;
  skuggrad(G, 1, by, 149, 2);
  // bakväggen bakom de översta raderna (nivå 6–7)
  if(C.vagg){ vagg(O, x0, C.vagg[0], w, C.vagg[1] - C.vagg[0], 'puts', R.gra); mork(O, x0, C.vagg[0], w, 2, 0.3);
    if(n === 6) for(let i = 8; i < w - 10; i += 14) fonster(O, x0 + i, C.vagg[0] + 1, 9, 4, { lyse: true, sprojs: false, karm: R.gra }); }
  // övre läktaren
  (C.ovre || []).forEach((y, j) => { rad(O, x0, y, w, R.sten); stolar(O, x0, y, w, j + 1, false); });
  // gången mellan våningarna: puts, upplysta fönster, en grön rand och (nivå 10) klubbens banderoller
  if(C.gang){ const [g0, g1] = C.gang; vagg(O, x0, g0, w, g1 - g0, 'puts', R.puts); O.rect(x0, g0, w, 1, KLUBB[1]); O.rect(x0, g0 + 1, w, 1, KLUBB[2]);
    for(let i = 5; i < w - 6; i += 11) fonster(O, x0 + i, g0 + 3, 6, 3, { lyse: true, sprojs: false, karm: R.puts });
    if(n === 10) for(const bx of [20, 56, 92, 128]){ O.rect(x0 + bx, g0 + 2, 4, 6, KLUBB[1]); O.rect(x0 + bx, g0 + 2, 1, 6, KLUBB[0]); O.rect(x0 + bx + 1, g0 + 4, 2, 2, CREAM); O.px(x0 + bx, g0 + 8, KLUBB[2]); O.px(x0 + bx + 3, g0 + 8, KLUBB[2]); } }
  // nedre läktaren
  C.nedre.forEach((y, j) => { rad(O, x0, y, w, R.sten); stolar(O, x0, y, w, j, n >= 9); });
  // trapporna genom båda våningarna
  const toppRad = (C.ovre || C.nedre)[0];
  for(const sx of TRAPP){ for(const [a, b] of C.gang ? [[toppRad, C.gang[0]], [C.gang[1], 51]] : [[toppRad, 51]]){ O.rect(sx, a, 3, b - a, R.sten[2]); for(let y = a + 1; y < b; y += 2) O.rect(sx, y, 3, 1, R.sten[0]); } }
  // främre muren, och på nivå 10 en entré med röd matta mitt på
  bjalke(O, x0, 51, w, 2, R.sten.slice(1)); O.rect(x0, 53, w, 1, R.sten[3]);
  if(n === 10){ O.rect(68, 45, 14, 9, GULD[2]); O.rect(69, 46, 12, 8, 0x5a4a4e); O.rect(68, 45, 14, 1, GULD[0]); O.rect(69, 46, 1, 8, mix(0x5a4a4e, GULD[1], 0.3));
    for(let y = 47; y < 54; y++) O.rect(71, y, 8, 1, y & 1 ? R.rod[1] : R.rod[2]); G.rect(71, 54, 8, 2, R.rod[1]); G.rect(71, 54, 8, 1, R.rod[0]);
    for(const px of [66, 83]){ O.rect(px, 49, 1, 5, GULD[1]); O.px(px, 48, GULD[0]); } }
  // tornen i båda ändarna: tegel (6–7), sten med glas (8–9), glas med guldkrön (10)
  const ty = C.takY - 2;
  for(const tx of [0, 144]){
    if(!stal){ vagg(O, tx, ty, 6, by - ty, 'tegel', R.tegel, tx ? 2 : 0); }
    else { vagg(O, tx, ty, 6, by - ty, 'puts', R.sten); O.rect(tx + 5, ty, 1, by - ty, R.sten[3]);
      for(let y = ty + 4; y < by - 4; y += 6) fonster(O, tx + 1, y, 4, 4, { lyse: n === 10 || y % 12 < 6, sprojs: false, karm: R.sten }); }
    O.rect(tx, ty, 6, 2, n === 10 ? GULD[1] : R.sten[1]); O.rect(tx, ty, 6, 1, n === 10 ? GULD[0] : R.sten[0]); }
  // taket
  if(!stal){ tak(O, 0, C.takY, 150, C.takH, R.skiffer, 2); const fy = C.takY + C.takH;
    O.rect(0, fy, 150, 2, R.vit[0]); O.rect(0, fy + 1, 150, 1, R.vit[2]); for(let i = 10; i < 150; i += 20) O.rect(i, fy, 2, 2, KLUBB[1]);
    for(const fx of n === 6 ? [18, 72, 126] : [30, 114]) flagga(O, fx, C.takY - 5, 4, fx === 72 ? R.vit : KLUBB, fx === 72 ? KLUBB[1] : CREAM); }
  else { const y0 = C.takY, h = C.takH;
    // stålfackverket: ljus överram, mörk underram och diagonaler
    O.rect(0, y0, 150, h, R.jarn[1]); O.rect(0, y0, 150, 1, R.jarn[0]); O.rect(0, y0 + h - 1, 150, 1, R.jarn[3]);
    for(let x = 0; x < 150; x += 6){ O.linje(x, y0 + h - 2, x + 3, y0 + 1, R.jarn[2]); O.linje(x + 3, y0 + 1, x + 6, y0 + h - 2, R.jarn[2]); O.px(x + 3, y0 + 1, R.jarn[0]); }
    O.rect(0, y0 + h, 150, 2, n === 10 ? GULD[1] : KLUBB[1]); O.rect(0, y0 + h, 150, 1, n === 10 ? GULD[0] : KLUBB[0]); O.rect(0, y0 + h + 1, 150, 1, n === 10 ? GULD[2] : KLUBB[2]);
    for(let i = 12; i < 150; i += 25) O.rect(i, y0 + h, 3, 1, CREAM);
    if(n >= 9){ for(let x = 8; x < 144; x += 12){ if(x > 62 && x < 86) continue; O.rect(x, y0 - 2, 6, 2, R.jarn[3]); O.rect(x + 1, y0 - 2, 4, 1, R.lyse[0]); O.px(x + 5, y0 - 1, R.lyse[2]); } }
    if(n >= 9){ // klubbens sköld mitt på taket
      const sx = 69; O.rect(sx, 0, 12, 7, KLUBB[1]); O.rect(sx, 0, 12, 1, KLUBB[0]); O.rect(sx, 0, 1, 6, KLUBB[0]); O.rect(sx + 11, 1, 1, 6, KLUBB[3]);
      O.rect(sx + 1, 7, 10, 1, KLUBB[2]); O.rect(sx + 3, 8, 6, 1, KLUBB[2]); O.rect(sx + 5, 9, 2, 1, KLUBB[3]);
      O.ellips(sx + 5.5, 4, 2, 2, CREAM); O.px(sx + 5, 3, 0x5e3a20); O.px(sx + 6, 5, 0x5e3a20); if(n === 10){ O.rect(sx, 0, 12, 1, GULD[0]); O.px(sx - 1, 1, GULD[1]); O.px(sx + 12, 1, GULD[1]); } } }
}
// kortsidan nivå 6–10: fem remsor à 5 bp. Taket täcker de två bakersta; 6–7 skiffer, 8–10 stålfackverk.
// 7: en bakvägg med upplysta fönster · 9: strålkastare längs takkanten · 10: guldkant och ett torn i övre änden.
function kortRemsa6(k){ return { x: 26 - k * 5, w: 5, y0: 16 - k * 3, y1: 88 - k * 3, lyft: k * 3 }; }
function kortStor(G, O, n){
  skuggrad(G, 12, 91, 19, 2);
  for(let k = 4; k >= 0; k--){ const s = kortRemsa6(k), h = s.y1 - s.y0 + 1, r = R.sten;
    O.rect(s.x, s.y0, s.w, h, r[1]); O.rect(s.x, s.y0, 1, h, r[0]); O.rect(s.x + s.w - 1, s.y0, 1, h, r[3]); O.rect(s.x, s.y0, s.w - 1, 1, r[0]);
    for(let j = 2; j < h - 2; j += 3){ const blk = ((j / 12) | 0) + k, st = n >= 9 && k <= 1 && j > 30 && j < 46 ? GULD : (blk & 1) ? KLUBB.slice(1) : R.vit;
      O.rect(s.x + 1, s.y0 + j, 3, 2, st[1]); O.px(s.x + 1, s.y0 + j, st[0]); O.px(s.x + 2, s.y0 + j, st[0]); O.px(s.x + 3, s.y0 + j + 1, st[2]); }
    for(let j = 0; j < s.lyft + 4; j++) O.rect(s.x, s.y1 + 1 + j, s.w, 1, j === 0 ? R.sten[3] : (j & 3) === 1 ? R.sten[1] : R.sten[2]); }
  // bakväggen (nivå 7–10): puts med upplysta fönster längs hela kortsidan
  if(n >= 7){ vagg(O, 0, 2, 3, 86, 'puts', R.puts); for(let y = 8; y < 84; y += 8) { O.rect(1, y, 1, 4, R.lyse[1]); O.px(1, y, R.lyse[0]); } }
  // taket över de två bakersta remsorna
  const tx = n >= 7 ? 3 : 1, tw = 11 - tx, ty = 2, th = 76, stal = n >= 8;
  if(!stal){ const tr = R.skiffer; for(let j = 0; j < th; j++) for(let i = 0; i < tw; i++){ const k = i % 4, q = (j + ((i / 4) | 0) * 3) % 6; O.px(tx + i, ty + j, k === 3 ? tr[3] : q === 0 ? tr[2] : k === 0 ? tr[0] : tr[1]); }
    O.rect(tx, ty, tw, 1, tr[0]); }
  else { O.rect(tx, ty, tw, th, R.jarn[1]); O.rect(tx, ty, 1, th, R.jarn[0]); for(let y = ty; y < ty + th - 4; y += 6){ O.linje(tx + 1, y + 6, tx + tw - 2, y + 1, R.jarn[2]); O.rect(tx, y, tw, 1, R.jarn[3]); } }
  const kant = n === 10 ? GULD : stal ? KLUBB : R.vit;
  O.rect(tx + tw, ty, 2, th, kant[stal || n === 10 ? 1 : 0]); O.rect(tx + tw + 1, ty, 1, th, kant[2]);
  O.rect(tx, ty + th, tw + 2, 2, kant === R.vit ? R.vit[1] : kant[2]); O.rect(tx, ty + th + 1, tw + 2, 1, R.mork[4]);
  for(const py of [ty + th + 2]) for(const px of [tx + 2, tx + tw - 3]) stolpe(O, px, py, 2, 6, R.vit);
  if(n >= 9) for(let y = ty + 4; y < ty + th - 2; y += 10){ O.rect(tx + tw + 2, y, 2, 6, R.jarn[3]); O.rect(tx + tw + 2, y + 1, 1, 4, R.lyse[0]); O.px(tx + tw + 3, y + 5, R.lyse[2]); }
  if(n < 8){ flagga(O, tx + 1, ty + 6, 5, KLUBB, CREAM); flagga(O, tx + 1, ty + 50, 5, R.vit, KLUBB[1]); }
  if(n === 10){ // tornet i övre änden: glas och guldkrön
    vagg(O, 0, 0, 20, 12, 'puts', R.sten); O.rect(0, 0, 20, 2, GULD[1]); O.rect(0, 0, 20, 1, GULD[0]); O.rect(19, 2, 1, 10, R.sten[3]);
    for(const fx of [2, 8, 14]) fonster(O, fx, 4, 4, 5, { lyse: true, sprojs: false, karm: R.sten }); }
}
// platserna för publiken på nivå 6–10 (matchens arena): raderna som inte står under taket
function platser6(typ, n){
  if(typ === 'lang'){ const C = l6(n); return [...(C.ovre || []), ...C.nedre].map(y => ({ x: 7, y: y + 3, w: 132 })); }
  const ut = []; for(let k = 3; k >= 0; k--){ const s = kortRemsa6(k); for(let y = s.y0 + 9; y <= s.y1; y += 7) ut.push({ x: s.x, y, w: 6 }); }
  return ut.sort((a, b) => a.y - b.y);
}

// ---------- de nya byggnaderna (s6): VIP-loge, storbildsskärm, klubbmuseum, spelarhotell, nivå 1–3 ----------
// röd matta på marken (ritas i marklagret, utan kontur) med guldstolpar och rep
function mattan(G, O, x, y0, w, y1, rep){
  for(let y = y0; y < y1; y++) G.rect(x, y, w, 1, (y & 1) ? R.rod[1] : mix(R.rod[1], R.rod[0], 0.4)); G.rect(x - 1, y0, 1, y1 - y0, R.rod[3]);
  if(rep) for(const px of [x - 3, x + w + 2]){ O.rect(px, y1 - 5, 1, 4, GULD[2]); O.px(px, y1 - 6, GULD[0]); O.rect(px, y1 - 4, 1, 1, R.rod[1]); }
}
function vip(G, O, n){
  const by = 40; G.skugga(18, by, 15, 2, 0.26);
  // markplanet: glas från golv till tak, gräddvit ram
  const gx = 4, gw = 28, gy = n === 1 ? 22 : 26;
  O.rect(gx, gy, gw, by - gy - 2, R.vit[1]); O.rect(gx, gy, gw, 1, R.vit[0]); O.rect(gx, gy, 1, by - gy - 2, R.vit[0]); O.rect(gx + gw - 1, gy, 1, by - gy - 2, R.vit[3]);
  for(const fx of [gx + 2, gx + gw - 9]) fonster(O, fx, gy + 2, 7, by - gy - 7, { lyse: true, karm: R.vit });
  dorr(O, gx + 11, gy + 3, 6, by - gy - 5, R.glas.concat(R.bla[3]), { dubbel: true, ruta: true, lyse: true, karm: GULD });
  bjalke(O, gx - 1, by - 2, gw + 2, 2, R.sten.slice(1));
  mattan(G, O, gx + 11, by - 1, 6, 42, true);
  if(n === 1){ // platt tak i klubbens grönt med guldkant och en flagga
    O.rect(gx - 2, gy - 4, gw + 4, 4, KLUBB[1]); O.rect(gx - 2, gy - 4, gw + 4, 1, GULD[1]); O.rect(gx - 2, gy - 1, gw + 4, 1, KLUBB[3]);
    flagga(O, gx + gw - 4, gy - 10, 5, KLUBB, CREAM); return; }
  // våningen ovanpå med balkong
  const uy = n === 2 ? 12 : 14;
  markis(O, gx + 8, gy - 2, 12, 2, KLUBB.slice(1), R.vit);
  vagg(O, gx + 1, uy, gw - 2, gy - uy - 2, 'puts', R.puts); for(const fx of [gx + 3, gx + 11, gx + 19]) fonster(O, fx, uy + 2, 6, 6, { lyse: true, karm: R.vit });
  O.rect(gx, gy - 3, gw, 1, R.vit[0]); for(let x = gx; x < gx + gw; x += 3) O.rect(x, gy - 3, 1, 3, R.vit[1]);   // balkongräcket
  if(n === 2){ tak(O, gx - 2, uy - 6, gw + 4, 6, R.skiffer, 3); O.rect(gx - 2, uy, gw + 4, 1, GULD[1]); flagga(O, gx + 2, uy - 12, 5, KLUBB, CREAM); return; }
  // nivå 3: takvåning i glas med guldtak, pelare och lyktor vid mattan
  O.rect(gx + 6, 6, gw - 12, 8, R.vit[1]); fonster(O, gx + 7, 7, 14, 6, { lyse: true, karm: R.vit });
  O.rect(gx + 4, 3, gw - 8, 3, GULD[1]); O.rect(gx + 4, 3, gw - 8, 1, GULD[0]); O.rect(gx + 4, 5, gw - 8, 1, GULD[3]); O.rect(gx, 13, gw, 1, GULD[2]);
  for(const px of [gx + 9, gx + 18]) stolpe(O, px, gy + 1, 1, by - gy - 3, R.vit);
  flagga(O, gx + 12, 0, 3, KLUBB, CREAM); lykta(O, 0, by - 9); lykta(O, 33, by - 9); stolpe(O, 1, by - 5, 1, 5, R.jarn); stolpe(O, 34, by - 5, 1, 5, R.jarn);
}
// storbildsskärmen: bilden visar en liten match (1), klubbens sköld och resultatet (2), och en repris med en spelare (3)
const SIFFROR = { 1: ['010', '110', '010', '010', '111'], 2: ['111', '001', '111', '100', '111'], 3: ['111', '001', '011', '001', '111'] };
function siffra(P, x, y, d, c){ (SIFFROR[d] || SIFFROR[1]).forEach((r, j) => { for(let i = 0; i < 3; i++) if(r[i] === '1') P.px(x + i, y + j, c); }); }
function skarm(G, O, n){
  const by = 50; G.skugga(16, by, n === 3 ? 13 : 11, 1, 0.26);
  const f = n === 1 ? { x: 3, y: 12, w: 26, h: 18 } : n === 2 ? { x: 1, y: 8, w: 30, h: 22 } : { x: 0, y: 6, w: 32, h: 26 };
  // benen och stagen
  for(const lx of [f.x + 5, f.x + f.w - 7]) { stolpe(O, lx, f.y + f.h, 2, by - f.y - f.h, R.jarn); if(n >= 2){ O.rect(lx - 1, by - 2, 4, 2, R.sten[2]); O.rect(lx - 1, by - 2, 4, 1, R.sten[0]); } }
  if(n >= 2) O.linje(f.x + 7, f.y + f.h + 2, f.x + f.w - 7, by - 4, R.jarn[2]);
  // ramen
  O.rect(f.x, f.y, f.w, f.h, R.jarn[3]); O.rect(f.x, f.y, f.w, 1, R.jarn[1]); O.rect(f.x, f.y, 1, f.h, R.jarn[2]); O.rect(f.x, f.y + f.h - 1, f.w, 1, R.jarn[4]);
  const ix = f.x + 2, iy = f.y + 2, iw = f.w - 4, ih = f.h - 4;
  // bilden: planen i grönt med mittlinjen
  for(let j = 0; j < ih; j++) for(let i = 0; i < iw; i++) O.px(ix + i, iy + j, ((i >> 2) & 1) ? 0x67a63e : 0x76b444);
  O.rect(ix + (iw >> 1), iy, 1, ih, mix(CREAM, 0x67a63e, 0.25));
  if(n === 1){ O.ellips(ix + (iw >> 1), iy + (ih >> 1), 3, 3, mix(CREAM, 0x67a63e, 0.25)); O.ellips(ix + (iw >> 1), iy + (ih >> 1), 2, 2, 0x76b444); O.rect(ix + 15, iy + 8, 3, 3, CREAM); O.px(ix + 16, iy + 9, 0x5e3a20); }
  if(n === 2){ // resultattavlan: mörk list upptill med två siffror, och klubbens sköld
    O.rect(ix, iy, iw, 7, 0x2a2838); for(let k = 0; k < 5; k++) O.rect(ix + 4 + k * 4, iy + 3, 2, 1, k % 2 ? R.lyse[1] : R.lyse[0]);   // ljuslist i stället för ett fast resultat
    O.rect(ix + 10, iy + 9, 6, 6, KLUBB[1]); O.rect(ix + 10, iy + 9, 6, 1, KLUBB[0]); O.rect(ix + 11, iy + 15, 4, 1, KLUBB[2]); O.rect(ix + 12, iy + 11, 2, 2, CREAM); }
  if(n === 3){ // reprisen: en spelare i klubbens tröja skjuter, bollen på väg mot målet, resultatet i hörnet
    O.rect(ix, iy, 13, 7, 0x2a2838); for(let k = 0; k < 3; k++) O.rect(ix + 2 + k * 4, iy + 3, 2, 1, k % 2 ? R.lyse[1] : R.lyse[0]);
    const px = ix + 7, py = iy + 10; O.rect(px, py, 3, 2, PAL.hud[1][1]); O.rect(px, py + 2, 3, 4, KLUBB[1]); O.px(px + 1, py + 3, CREAM); O.rect(px, py + 6, 1, 3, CREAM); O.linje(px + 2, py + 6, px + 4, py + 8, CREAM);
    O.rect(ix + 17, iy + 12, 2, 2, CREAM); O.px(ix + 15, iy + 14, mix(CREAM, 0x67a63e, 0.5)); O.px(ix + 13, iy + 15, mix(CREAM, 0x67a63e, 0.6));
    O.rect(ix + iw - 3, iy + 8, 3, 10, CREAM); for(let y = iy + 9; y < iy + 18; y += 2) O.px(ix + iw - 2, y, mix(CREAM, 0x67a63e, 0.5)); }
  // glansen i övre vänstra hörnet
  O.px(ix, iy, mix(O.get(ix, iy), CREAM, 0.6)); O.px(ix + 1, iy, mix(O.get(ix + 1, iy), CREAM, 0.4)); O.px(ix, iy + 1, mix(O.get(ix, iy + 1), CREAM, 0.4));
  if(n >= 2){ for(const sx of [f.x + 2, f.x + f.w - 6]){ O.rect(sx, f.y - 4, 4, 4, R.jarn[3]); O.rect(sx, f.y - 4, 4, 1, R.jarn[1]); O.px(sx + 1, f.y - 2, R.jarn[0]); O.px(sx + 2, f.y - 2, R.jarn[4]); } }
  if(n === 3){ O.rect(f.x + 8, f.y - 4, f.w - 16, 4, R.skiffer[2]); O.rect(f.x + 8, f.y - 4, f.w - 16, 1, R.skiffer[0]);
    for(let x = f.x + 2; x < f.x + f.w - 2; x += 4) O.px(x, f.y + f.h - 1, R.lyse[0]);
    O.rect(f.x + 9, by - 8, f.w - 18, 5, R.vit[1]); O.rect(f.x + 9, by - 8, f.w - 18, 1, R.vit[0]); O.rect(f.x + 11, by - 7, f.w - 22, 3, GULD[1]); O.rect(f.x + 11, by - 7, f.w - 22, 1, GULD[0]); }
}
// klubbmuseet: pelare, gavel och vitriner där spelet ställer ut pokalerna (PFA.vitriner)
const VITRIN = { 1: [{ x: 9, y: 27, w: 6, h: 7 }, { x: 25, y: 27, w: 6, h: 7 }], 2: [{ x: 6, y: 27, w: 7, h: 7 }, { x: 27, y: 27, w: 7, h: 7 }], 3: [{ x: 6, y: 27, w: 7, h: 7 }, { x: 27, y: 27, w: 7, h: 7 }, { x: 16, y: 13, w: 8, h: 6 }] };
function museum(G, O, n){
  const by = 44, bred = n >= 2, x0 = bred ? 2 : 5, w = bred ? 36 : 30;
  skuggrad(G, x0 + 1, by, w + 1, 2);
  // trappan
  for(let i = 0; i < 3; i++){ bjalke(O, x0 - 1 + i, by - 2 - i * 2, w + 2 - i * 2, 2, R.sten); }
  const vy = 23, vh = by - 6 - vy;
  vagg(O, x0 + 1, vy, w - 2, vh, 'puts', R.sten); mork(O, x0 + 1, vy, w - 2, 1, 0.3);
  for(const v of VITRIN[n]) if(v.y > vy){ O.rect(v.x - 1, v.y - 1, v.w + 2, v.h + 2, R.vit[1]); O.rect(v.x - 1, v.y - 1, v.w + 2, 1, R.vit[0]); O.rect(v.x, v.y, v.w, v.h, 0x4a3e4c); O.rect(v.x, v.y + v.h - 1, v.w, 1, 0x6a5a5c); O.px(v.x, v.y, 0x6a6a84); }
  dorr(O, 17, 30, 6, by - 6 - 30, R.mork, { dubbel: true });
  // pelarna
  const pel = bred ? [x0 + 2, x0 + 12, x0 + w - 15, x0 + w - 5] : [x0 + 2, x0 + w - 5];
  for(const px of pel){ stolpe(O, px, vy - 1, 3, vh + 1, R.vit); O.rect(px - 1, vy - 2, 5, 1, R.vit[0]); O.rect(px - 1, by - 7, 5, 1, R.vit[2]); }
  if(bred) for(const bx of [x0 + 7, x0 + w - 10]){ O.rect(bx, vy + 1, 3, 7, KLUBB[1]); O.rect(bx, vy + 1, 1, 7, KLUBB[0]); O.px(bx + 1, vy + 3, CREAM); O.px(bx, vy + 8, KLUBB[2]); O.px(bx + 2, vy + 8, KLUBB[2]); }
  // bjälklaget och gaveln
  bjalke(O, x0 - 1, vy - 4, w + 2, 3, R.sten);
  const gh = bred ? 9 : 8; gavel(O, x0, w, vy - 4, gh, 'puts', R.sten, R.sten);
  O.ellips(20, vy - 8, 2, 2, n === 3 ? GULD[1] : KLUBB[1]); O.px(19, vy - 9, CREAM);
  if(n === 3){ // kupolen i kopparärg med en guldpokal på toppen
    const K = [0x9ce0c0, 0x6cc0a0, 0x4c9a80, 0x346e5c]; const cy = vy - 4 - gh - 1;
    for(let j = 0; j < 9; j++){ const hw = Math.round(Math.sqrt(Math.max(0, 81 - (8 - j) * (8 - j))) * 0.9); for(let i = -hw; i <= hw; i++){ const t = i / Math.max(1, hw); O.px(20 + i, cy - 8 + j, t < -0.45 ? K[0] : t < 0.35 ? K[1] : K[2]); } }
    O.rect(13, cy, 15, 1, K[3]); O.rect(15, cy - 3, 1, 3, K[3]); O.rect(24, cy - 3, 1, 3, K[3]);
    O.rect(19, cy - 13, 3, 2, GULD[1]); O.px(19, cy - 13, GULD[0]); O.rect(20, cy - 11, 1, 2, GULD[2]); O.rect(19, cy - 9, 3, 1, GULD[2]); O.px(18, cy - 13, GULD[1]); O.px(22, cy - 13, GULD[2]); }
  else flagga(O, x0 + w - 6, vy - 4 - gh - 4, 4, KLUBB, CREAM);
}
// spelarhotellet: våningar i puts (1–2) eller sten och glas (3), stjärnor över entrén, en pool vid nivå 3
function hotell(G, O, n){
  const by = 52, vaningar = n + 2, x0 = n === 3 ? 3 : 5, w = n === 3 ? 26 : 30, yv = by - 2 - vaningar * 8;
  skuggrad(G, x0 + 1, by, w + 1, 2);
  const mat = n === 3 ? R.sten : R.puts;
  vagg(O, x0, yv, w, by - yv, 'puts', mat); O.rect(x0 + w - 1, yv, 1, by - yv, mat[3]);
  for(let v = 0; v < vaningar; v++){ const y = by - 2 - (v + 1) * 8 + 2;
    if(v === 0) continue;
    for(let i = 0; i < 3; i++){ const fx = x0 + 3 + i * Math.round((w - 9) / 2); fonster(O, fx, y, 5, 5, { lyse: hash(v, i, n) < 0.55, sprojs: false, karm: n === 3 ? R.vit : R.vit }); }
    if(n >= 2 && v > 0){ O.rect(x0 + 1, y + 6, w - 2, 1, R.vit[0]); for(let x = x0 + 1; x < x0 + w - 1; x += 3) O.px(x, y + 7, R.vit[2]); } }
  // entrén med markis och stjärnorna
  dorr(O, x0 + (w >> 1) - 3, by - 9, 6, 7, R.glas.concat(R.bla[3]), { dubbel: true, ruta: true, lyse: true });
  markis(O, x0 + (w >> 1) - 6, by - 12, 12, 2, KLUBB.slice(1), R.vit);
  const st = n === 1 ? 1 : n === 2 ? 3 : 5, sw = st * 4 + 1, sx = x0 + ((w - sw) >> 1), sy = by - 17;
  O.rect(sx, sy, sw, 4, R.mork[3]); for(let i = 0; i < st; i++){ const cx = sx + 2 + i * 4; O.px(cx, sy + 1, GULD[0]); O.px(cx - 1, sy + 2, GULD[1]); O.px(cx, sy + 2, GULD[1]); O.px(cx + 1, sy + 2, GULD[2]); }
  if(n === 1){ tak(O, x0 - 2, yv - 8, w + 4, 8, R.tegel, 4); skorsten(O, x0 + w - 8, yv - 11, 4); }
  else if(n === 2){ tak(O, x0 - 2, yv - 7, w + 4, 7, R.skiffer, 3); flagga(O, x0 + 3, yv - 13, 5, KLUBB, CREAM); }
  else { O.rect(x0 - 1, yv - 3, w + 2, 3, GULD[1]); O.rect(x0 - 1, yv - 3, w + 2, 1, GULD[0]); O.rect(x0 - 1, yv - 1, w + 2, 1, GULD[3]);
    for(let v = 1; v < vaningar; v++) O.rect(x0, by - 2 - v * 8, w, 1, R.glas[2]);
    flagga(O, x0 + (w >> 1), yv - 9, 5, KLUBB, CREAM);
    // poolen vid sidan av, med ett parasoll
    for(let j = 0; j < 6; j++) for(let i = 0; i < 9; i++){ if((i === 0 || i === 8) && (j === 0 || j === 5)) continue; G.px(30 + i, 45 + j, j === 0 ? PAL.vatten[0] : (i + j) % 5 === 0 ? PAL.vatten[0] : PAL.vatten[1]); }
    G.rect(29, 44, 11, 1, R.sten[1]); G.rect(29, 51, 11, 1, R.sten[3]);
    O.rect(35, 38, 1, 7, R.vit[2]); for(let j = 0; j < 3; j++){ const hw = [2, 3, 4][j]; for(let i = -hw; i <= hw; i++) O.px(35 + i, 36 + j, ((i + 4) >> 1) & 1 ? R.vit[0] : KLUBB[1]); } }
}
PFA.vitriner = (niva) => (VITRIN[Math.max(1, Math.min(3, niva | 0))] || []).map(v => ({ ...v }));

const RUTA = { lang: [150, 40], kort: [32, 96], kiosk: [40, 40], klubbhus: [64, 56], traning: [64, 48], akademi: [48, 48], ljus: [12, 48], parkering: [64, 40], butik: [40, 40],
  vip: [36, 42], skarm: [32, 52], museum: [40, 46], hotell: [40, 54] };
const RUTA6 = { lang: [150, 56] };                                   // s6: långsidestribunen är högre från nivå 6
const MAXN = { lang: 10, kort: 10, vip: 3, skarm: 3, museum: 3, hotell: 3 };
const RITA = { lang: (G, O, n) => (n >= 6 ? langStor(G, O, n) : lang(G, O, n)), kort: (G, O, n) => (n >= 6 ? kortStor(G, O, n) : kort(G, O, n)),
  kiosk, klubbhus, traning, akademi, ljus, parkering, butik, vip, skarm, museum, hotell };
const niv = (typ, n) => Math.max(0, Math.min(MAXN[typ] ?? 5, n | 0));
PFA.RUTA = RUTA; PFA.MAXN = MAXN;
PFA.byggnad = (typ, niva = 0) => { if(!RUTA[typ]) typ = 'kiosk'; niva = niv(typ, niva); return memo('bygg|' + typ + '|' + niva, () => {
  const [w, h] = (niva >= 6 && RUTA6[typ]) || RUTA[typ], G = A.Pix(w, h), O = A.Pix(w, h);
  if(niva === 0) tomt(G, O, w, h); else RITA[typ](G, O, niva);
  O.kontur(); return lager(w, h, G.canvas(), O.canvas()); }); };
// var publiken får plats: [{x, y, w}] i byggnadens canvas, bakifrån och framåt. y = åskådarnas nederkant (rita publik på y − 8).
PFA.platser = (typ, niva = 0) => { niva = niv(typ, niva);
  if(niva >= 6 && (typ === 'lang' || typ === 'kort')) return platser6(typ, niva);
  if(typ === 'lang' && LANG[niva]) return LANG[niva].map(t => ({ x: t.x + 1, y: t.y + (niva === 1 ? 1 : 3), w: Math.floor((t.w - 2) / 6) * 6 }));
  if(typ === 'kort' && KORT[niva]){ const ut = [], c = KORT[niva];
    for(let k = c.n - 1; k >= 0; k--){ const s = kortRemsa(niva, k); if(niva >= 4 && s.x < (niva === 5 ? 16 : 13)) continue; for(let y = s.y0 + 9; y <= s.y1; y += 7) ut.push({ x: s.x + (c.bw > 6 ? 1 : 0), y, w: 6 }); }
    return ut.sort((a, b) => a.y - b.y); }
  return []; };

// ---------- publik: n åskådare på rad, 6 × 8 var ----------
const HAR = [0x3c3242, 0x5a3820, 0x8e5e36, 0xf2c860, 0xe8822e, 0xcfccd4], TROJ = [0xc23e3a, 0x3d6cb8, 0xf6d050, 0xfff8ec, 0x7a4ca8, 0xe8604c, 0x5a90dc, 0x8a603a, 0x4e5a74, 0xf592b8, 0x35c2a8];
PFA.publik = (n = 8, seed = 0, frame = 0, kit) => { n = Math.max(1, n | 0); frame = (frame | 0) & 1; const kf = kit ? (kit.shirt & 0xffffff) + ',' + ((kit.shirt2 == null ? kit.shirt : kit.shirt2) & 0xffffff) : '-';
  return memo('pub|' + n + '|' + (seed | 0) + '|' + frame + '|' + kf, () => { const P = A.Pix(n * 6, 8), r = rng((seed | 0) * 131 + 7);
    for(let k = 0; k < n; k++){ const x = k * 6, hud = PAL.hud[(r() * 5) | 0], har = HAR[(r() * 6) | 0], fan = kit && r() < 0.42, tr = ramp(fan ? kit.shirt : TROJ[(r() * TROJ.length) | 0]),
        halsd = fan && r() < 0.5, mossa = r() < 0.18, jubel = frame === 1 && r() < 0.85, liten = r() < 0.25, dy = (jubel ? -1 : 0) + (liten ? 1 : 0);
      // ansikte med ljus kind till vänster och skugga till höger, hår med en glansdager
      P.rect(x + 1, 1 + dy, 4, 3, hud[1]); P.rect(x + 1, 2 + dy, 1, 2, hud[0]); P.rect(x + 4, 2 + dy, 1, 2, hud[2]); P.px(x + 2, 3 + dy, 0x3a2430); if(jubel) P.px(x + 3, 3 + dy, 0x8c2636); else P.px(x + 4, 3 + dy, 0x3a2430);
      const h1 = mossa ? tr[1] : har; P.rect(x + 1, 1 + dy, 4, 1, h1); P.px(x + 2, 1 + dy, mix(h1, 0xfff2b8, 0.4)); P.px(x + 4, 1 + dy, mix(h1, 0x2a1c3a, 0.35));
      if(!mossa && r() < 0.5){ P.px(x + 1, 2 + dy, har); P.px(x + 4, 2 + dy, mix(har, 0x2a1c3a, 0.3)); } if(mossa) P.px(x + 3, dy, CREAM);
      P.rect(x + 1, 4 + dy, 4, 8, tr[1]); P.rect(x + 1, 4 + dy, 1, 8, tr[0]); P.rect(x + 4, 4 + dy, 1, 8, tr[2]); P.rect(x + 1, 7, 4, 1, tr[2]);
      if(halsd){ const hr = ramp(kit.shirt2 == null ? CREAM : kit.shirt2); P.rect(x + 1, 4 + dy, 4, 1, hr[1]); P.px(x + 2, 4 + dy, tr[1]); P.px(x + 3, 5 + dy, hr[1]); P.px(x + 3, 6 + dy, hr[2]); }
      if(jubel){ P.px(x, 2 + dy, hud[1]); P.px(x, 3 + dy, tr[1]); P.px(x + 5, 2 + dy, hud[1]); P.px(x + 5, 3 + dy, tr[2]); } }
    P.kontur(); return P.canvas(); }); };

// ---------- arenan runt matchplanen ----------
// Hela matchens värld i bildpunkter: planbilden (360 × 560) med läktare, publik, reklamskyltar och strålkastare runt om.
// Långsidestribunen (o.lang) står längs båda sidlinjerna (kortsidesbilden är ritad stående, därför den), kortsidestribunen
// (o.kort) bakom det övre målet. o.fyll = andel av platserna som är fyllda (0–1), o.folk = antal åskådare när det inte finns
// någon läktare, o.frame 1 = publiken jublar, o.kit = hemmalagets dräkt (en del av publiken bär den).
// Planen ligger i (MA.x, MA.y) i bilden. Marken har ingen kontur, läktarna och publiken har sin egen.
const MA = { x: 48, y: 80, w: 360 + 96, h: 560 + 80 + 34 };   // s6: 16 bp mer ovanför planen för den högre långsidestribunen
PFA.MATCHARENA = MA;
PFA.matcharena = (o = {}) => { const niva = Math.max(0, Math.min(4, o.niva | 0)), lv = niv('lang', o.lang), kv = niv('kort', o.kort), lj = Math.max(0, Math.min(5, o.ljus | 0)), sk = niv('skarm', o.skarm),
    fyll = Math.max(0, Math.min(1, o.fyll ?? 0.6)), folk = Math.max(0, o.folk | 0), frame = (o.frame | 0) & 1, kit = o.kit;
  const kf = kit ? kit.shirt + ',' + kit.shirt2 : '-';
  // egen liten cache (de fyra senaste): bilden är stor och fyllnaden ändras från match till match
  const key = ['ma', niva, lv, kv, lj, sk, Math.round(fyll * 20), Math.min(80, folk >> 2), frame, kf].join('|');
  const hit = ARENOR.get(key); if(hit) return hit;
  const ny = ritaArena();
  ARENOR.set(key, ny); if(ARENOR.size > 4) ARENOR.delete(ARENOR.keys().next().value);
  return ny;
  function ritaArena(){
    const c = Object.assign(document.createElement('canvas'), { width: MA.w, height: MA.h }), g = c.getContext('2d'); g.imageSmoothingEnabled = false;
    // marken runt planen
    const G = A.Pix(MA.w, MA.h);
    for(let y = 0; y < MA.h; y++) for(let x = 0; x < MA.w; x++){ const px = x - MA.x, py = y - MA.y; if(px >= 0 && px < 360 && py >= 0 && py < 560) continue; G.px(x, y, PFA.plankant(niva, px, py)); }
    g.drawImage(G.canvas(), 0, 0);
    g.drawImage(PFA.plan(niva), MA.x, MA.y);
    const r = rng(9173 + lv * 31 + kv * 7), vald = (n, k) => { const ut = []; for(let i = 0; i < n; i++) ut.push(i); for(let i = n - 1; i > 0; i--){ const j = (r() * (i + 1)) | 0; [ut[i], ut[j]] = [ut[j], ut[i]]; } return new Set(ut.slice(0, k)); };
    const en = (seed) => PFA.publik(1, seed, frame, kit);
    // ---- långsidorna: läktare i fem sektioner på varje sida (eller folk som står på gräset) ----
    const sektioner = [0, 1, 2, 3, 4].map(k => MA.y + 21 + k * 105);   // fem sektioner längs sidlinjen, plats för strålkastarna i hörnen
    for(const hoger of [false, true]){
      const x0 = hoger ? MA.x + 360 + 12 : MA.x - 12 - 32;
      if(lv > 0){
        const st = PFA.byggnad('kort', lv), pl = PFA.platser('kort', lv), sek = sektioner.length, alla = pl.length * sek, valda = vald(alla, Math.round(alla * fyll));
        sektioner.forEach((y0, si) => {
          const t = Object.assign(document.createElement('canvas'), { width: 32, height: 96 }), tg = t.getContext('2d'); tg.imageSmoothingEnabled = false;
          tg.drawImage(st, 0, 0);
          pl.forEach((p, i) => { if(valda.has(si * pl.length + i)) tg.drawImage(en(si * 97 + i * 13 + (hoger ? 5000 : 0)), p.x, p.y - 8); });
          if(hoger){ g.save(); g.translate(x0 + 32, y0); g.scale(-1, 1); g.drawImage(t, 0, 0); g.restore(); } else g.drawImage(t, x0, y0);
        });
      } else {
        // ingen läktare: folk står i en glesare rad på gräset
        const n = Math.min(70, folk >> 1), steg = 520 / Math.max(1, n);
        for(let i = 0; i < n; i++){ const y = MA.y + 24 + i * steg + r() * steg * 0.5, x = hoger ? MA.x + 360 + 6 + r() * 14 : MA.x - 20 - r() * 14;
          g.drawImage(PFA.skugga(6), Math.round(x), Math.round(y) + 6); g.drawImage(en(i * 31 + (hoger ? 777 : 0)), Math.round(x), Math.round(y) - 2); }
      }
    }
    // ---- bakom det övre målet: kortsidestribunen, och reklamskyltar längs båda kortsidorna ----
    if(kv > 0){
      const st = PFA.byggnad('lang', kv), pl = PFA.platser('lang', kv), sx = MA.x + 105, sy = MA.y - 62 - (st.height - 40);
      const t = Object.assign(document.createElement('canvas'), { width: 150, height: st.height }), tg = t.getContext('2d'); tg.imageSmoothingEnabled = false; tg.drawImage(st, 0, 0);
      const platser = []; pl.forEach((p, i) => { for(let k = 0; k < Math.floor(p.w / 6); k++) platser.push([p.x + k * 6, p.y, i * 40 + k]); });
      const valda = vald(platser.length, Math.round(platser.length * fyll));
      platser.forEach(([x, y, sd], i) => { if(valda.has(i)) tg.drawImage(en(sd + 9000), x, y - 8); });
      g.drawImage(t, sx, sy);
    } else if(folk > 0){
      const n = Math.min(26, folk >> 3);
      for(let i = 0; i < n; i++){ const x = MA.x + 110 + i * (140 / Math.max(1, n)) + r() * 4, y = MA.y - 30 + r() * 6;
        g.drawImage(PFA.skugga(6), Math.round(x), Math.round(y) + 6); g.drawImage(en(i * 17 + 3000), Math.round(x), Math.round(y) - 2); }
    }
    const skyltar = (y) => { for(let x = MA.x - 40, i = (y & 3); x < MA.x + 360 + 40; x += 50, i++){
      g.fillStyle = 'rgba(30,26,20,0.24)'; g.fillRect(x + 1, y + 8, 48, 2); g.drawImage(PFA.reklam(i, 48), x, y); } };
    skyltar(MA.y - 16); skyltar(MA.y + 560 + 4);
    // storbildsskärmen (s6) vid vänstra hörnet av kortsidestribunen bakom det övre målet (syns även i 390 bredd)
    if(sk > 0){ const m = PFA.byggnad('skarm', sk); g.drawImage(m, MA.x + 105 - 24, MA.y - 18 - m.height); }
    // ---- strålkastarna i hörnen ----
    if(lj > 0){ const m = PFA.byggnad('ljus', lj); for(const [x, y] of [[MA.x - 26, MA.y - 56], [MA.x + 360 + 14, MA.y - 56], [MA.x - 26, MA.y + 540], [MA.x + 360 + 14, MA.y + 540]]) g.drawImage(m, x, y); }
    return c; } };
const ARENOR = new Map();

// ---------- mark och stig ----------
// mjukt värdebrus (0–1) i valfri skala: grunden för tonfläckarna i gräset, så att de blir stora och sammanhängande
function vagor(x, y, sk, s){ const gx = Math.floor(x / sk), gy = Math.floor(y / sk), u = x / sk - gx, v = y / sk - gy, U1 = u * u * (3 - 2 * u), V1 = v * v * (3 - 2 * v);
  const a = hash(gx, gy, s), b = hash(gx + 1, gy, s), c = hash(gx, gy + 1, s), d = hash(gx + 1, gy + 1, s); return (a + (b - a) * U1) * (1 - V1) + (c + (d - c) * U1) * V1; }
PFA._.vagor = vagor;
const GT = [mix(G0, PAL.gras[0], 0.38), G0, mix(G0, PAL.gras[2], 0.34), mix(G0, PAL.gras[2], 0.66)];
// marktonen i en punkt: ljus glänta, bas eller skuggig sänka (tre platta toner med organiska kanter)
const markton = (x, y) => { const v = vagor(x, y * 1.5, 26, 3) * 0.7 + vagor(x, y * 1.4, 9, 4) * 0.3; return v > 0.64 ? 0 : v > 0.36 ? 1 : 2; };
const BLOM = [[0xfff4a4, 0xe09c32], [CREAM, 0xfad24a], [0xffb0b8, 0xe8604c], [0xd8c0ff, 0x7848ac]];
// x, y i världen. d = ger en gles ut- eller inzoomning av växtligheten (0 = bar, 1 = ängen)
function grasPx(x, y, d = 1){
  const m = markton(x, y); let c = GT[m];
  // grässtrån i små knippen: tre strån i solfjäder med mörk fot, tätare i sänkorna
  for(let gy = Math.floor(y / 7) - 0; gy <= Math.floor(y / 7) + 1; gy++) for(let gx = Math.floor(x / 9) - 1; gx <= Math.floor(x / 9) + 1; gx++){
    const h = hash(gx, gy, 41); if(h > (m === 2 ? 0.56 : m === 0 ? 0.24 : 0.38) * d) continue;
    const tx = gx * 9 + 2 + ((hash(gx, gy, 42) * 6) | 0), ty = gy * 7 + 1 + ((hash(gx, gy, 43) * 5) | 0), ux = x - tx, uy = y - ty, stor = hash(gx, gy, 44) < 0.35;
    if(uy === 0 && ux >= -1 && ux <= 1) return mix(c, PAL.gras[3], ux === 1 ? 0.75 : 0.5);
    if(uy === -1 && (ux === -1 || ux === 1)) return ux < 0 ? PAL.gras[0] : mix(c, PAL.gras[2], 0.7); if(uy === -1 && ux === 0) return GT[0];
    if(uy === -2 && ux === (stor ? 0 : -1)) return PAL.gras[0]; if(stor && uy === -2 && ux === 2) return mix(PAL.gras[0], G0, 0.4); if(stor && uy === -3 && ux === 0) return mix(PAL.gras[0], CREAM, 0.2); }
  // blommor i små grupper där ängen är ljus
  if(vagor(x, y, 19, 7) > 0.6){ const bx = Math.floor(x / 5), by = Math.floor(y / 5), h = hash(bx, by, 51); if(h < 0.34 * d){ const fx = bx * 5 + 1 + ((hash(bx, by, 52) * 3) | 0), fy = by * 5 + 1 + ((hash(bx, by, 53) * 3) | 0), F = BLOM[(hash(x >> 5, y >> 5, 54) * 4) | 0], ux = x - fx, uy = y - fy;
    if(ux === 0 && uy === 0) return h < 0.14 * d ? F[1] : F[0]; if(h < 0.14 * d && Math.abs(ux) + Math.abs(uy) === 1) return uy === 1 ? mix(F[0], PAL.gras[3], 0.4) : F[0]; if(h >= 0.14 * d && ux === 0 && uy === 1) return PAL.gras[3]; } }
  return c;
}
PFA._.grasPx = grasPx;
PFA.mark = (w = 64, h = 64, seed = 0) => memo('mark|' + w + '|' + h + '|' + seed, () => { const P = A.Pix(w, h), ox = (seed & 1) * 64, oy = ((seed >> 1) & 1) * 64; for(let y = 0; y < h; y++) for(let x = 0; x < w; x++) P.px(x, y, grasPx(x + ox, y + oy)); return P.canvas(); });
// klubbens hela område i ett stycke (utan rutmönster): gräset och stigarna mellan husen. (x0, y0) = bildens hörn i världen,
// stigar = [{x0, y0, x1, y1, r}] i världens bildpunkter, niva 0–1 upptrampad jord, 2–3 grusgång med kantsten, 4–5 stenlagd gång
PFA.omrade = (x0, y0, w, h, stigar = [], niva = 0) => memo('omr|' + [x0, y0, w, h, niva, stigar.length].join('|'), () => {
  const P = A.Pix(w, h), n = niva | 0, S = PAL.sand, J = PAL.jord, ST = PAL.sten;
  for(let y = 0; y < h; y++) for(let x = 0; x < w; x++) P.px(x, y, grasPx(x + x0, y + y0));
  const avst = (x, y) => { let m = 9; for(const s of stigar){ const dx = s.x1 - s.x0, dy = s.y1 - s.y0, L = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((x - s.x0) * dx + (y - s.y0) * dy) / L)), d = Math.hypot(x - s.x0 - dx * t, y - s.y0 - dy * t) / s.r; if(d < m) m = d; } return m; };
  for(let y = 0; y < h; y++) for(let x = 0; x < w; x++){ const X = x + x0, Y = y + y0, d = avst(X, Y); if(d > 1.6) continue; const ruff = (vagor(X, Y, 5, 61) - 0.5) * (n < 2 ? 0.7 : 0.16), e = d + ruff; if(e > 1.12) continue;
    let c; const over = avst(X, Y - 1) + ruff > 1;
    if(n < 2){ const t = hash(X >> 1, Y >> 1, 62); c = e > 0.86 ? mix(J[1], G0, 0.5) : t < 0.1 ? J[1] : t > 0.9 ? S[0] : e > 0.6 ? mix(J[0], J[1], 0.35) : mix(S[1], J[0], 0.55); }
    else if(n < 4){ const t = hash(X >> 1, Y, 63); c = e > 0.98 ? (over ? ST[2] : ST[1]) : e > 0.82 ? (over ? mix(S[2], J[2], 0.45) : (X + Y) % 4 === 0 ? ST[2] : ST[0]) : t < 0.1 ? S[2] : t > 0.88 ? S[0] : mix(S[1], S[0], 0.25); }
    else { // gatsten i förband
      const rad = Math.floor(Y / 4), kol = Math.floor((X + (rad & 1) * 3) / 6), i = ((X + (rad & 1) * 3) % 6 + 6) % 6, j = ((Y % 4) + 4) % 4, t = hash(kol, rad, 64), b = t < 0.3 ? ST[1] : t > 0.75 ? mix(ST[0], CREAM, 0.3) : mix(ST[0], ST[1], 0.45);
      c = e > 0.98 ? ST[2] : i === 5 || j === 3 ? mix(ST[2], ST[1], 0.25) : j === 0 ? mix(b, CREAM, 0.35) : b; }
    P.px(x, y, c); }
  return P.canvas(); });
PFA.stig = (w = 64, h = 16) => memo('stig|' + w + '|' + h, () => { const P = A.Pix(w, h), S = PAL.sand, J = PAL.jord, lig = w >= h;
  for(let y = 0; y < h; y++) for(let x = 0; x < w; x++){ const e = lig ? Math.min(y, h - 1 - y) : Math.min(x, w - 1 - x), t = hash(x >> 1, y >> 1, 41), k = hash((lig ? x : y) >> 1, lig ? (y > h / 2 ? 1 : 0) : (x > w / 2 ? 1 : 0), 44);
    P.px(x, y, e === 0 ? (k < 0.4 ? mix(J[1], G0, 0.6) : J[1]) : e === 1 && k > 0.6 ? J[1] : t < 0.1 ? J[1] : t > 0.9 ? S[0] : mix(S[1], J[0], 0.55)); }
  return P.canvas(); });

// ---------- natur ----------
const LOV = [[0xd4ee7c, 0xa0d65a, 0x6cb84c, 0x46964a, 0x2e7248, 0x22503e], [0xc2e46c, 0x8ac84c, 0x5ea646, 0x3e8644, 0x2c6444, 0x20463a], [0xf2f088, 0xcadc58, 0x98be48, 0x669e44, 0x427c42, 0x2c5a3c], [0xffe4ec, 0xfcb8cc, 0xec8cac, 0xc4628e, 0x924672, 0x643254]];
// kronan byggs av bollar av löv: varje boll har mörk undersida, bas, ljus ovansida och en solfläck uppe till vänster,
// och bladkanterna är hackiga (två bildpunkter i taget) så att lövverket syns
function krona(P, mitt, bak, klumpar, L, seed){
  const [mx, my, mrx, mry] = bak, bul = (x, y, s) => (hash(x >> 1, y >> 1, seed + s) - 0.5);
  for(let y = my - mry - 1; y <= my + mry + 1; y++) for(let x = mx - mrx - 1; x <= mx + mrx + 1; x++){ const nx = (x - mx) / mrx, ny = (y - my) / mry; if(nx * nx + ny * ny <= 0.94 + bul(x, y, 0) * 0.4) P.px(x, y, ny > 0.35 ? L[5] : L[4]); }
  for(const [cx, cy, r] of [...klumpar].sort((a, b) => b[1] - a[1])){
    const hojd = (cy - mitt[1]) / mry, sida = (cx - mitt[0]) / mrx, mk = hojd * 0.45 + sida * 0.3;
    for(let y = cy - r - 1; y <= cy + r + 1; y++) for(let x = cx - r - 1; x <= cx + r + 1; x++){ const nx = (x - cx) / r, ny = (y - cy) / r, d = nx * nx + ny * ny; if(d > 1.02 + bul(x, y, 1) * 0.5) continue;
      const l = nx * 0.55 + ny * 0.8 + mk + bul(x, y, 2) * 0.42;
      P.px(x, y, L[l < -0.78 ? 0 : l < -0.3 ? 1 : l < 0.22 ? 2 : l < 0.62 ? 3 : 4]); }
    // några enstaka blad som fångar ljuset
    for(let k = 0; k < r; k++){ const a = hash(cx + k, cy, seed + 5) * 6.28, q = r * 0.55, x = Math.round(cx + Math.cos(a) * q), y = Math.round(cy + Math.sin(a) * q * 0.8), v = P.get(x, y), ix = L.indexOf(v); if(ix > 0 && ix < 4){ P.px(x, y, L[ix - 1]); P.px(x + 1, y, L[ix - 1]); P.px(x + 1, y + 1, L[ix + 1]); } }
  }
}
// gran: grenvarv med hackig underkant, ljus på vänstersidan
function gran(O){ const L = LOV[1].slice(1); O.rect(14, 33, 4, 5, PAL.tra[3]); O.rect(14, 33, 1, 5, PAL.tra[2]);
  for(const [y0, y1, w1] of [[24, 34, 13], [16, 27, 11], [9, 19, 8], [2, 11, 5]]) for(let y = y0; y <= y1; y++){ const u = (y - y0) / (y1 - y0), hw = 1 + u * w1; for(let x = Math.ceil(16 - hw); x <= 15 + hw; x++){ const k = (x + y0) % 4, bot = y1 - (k === 0 ? 2 : k === 2 ? 0 : 1); if(y > bot) continue; const v = (x - 16) / hw;
    O.px(x, y, y >= bot - 0 ? L[4] : y >= y1 - 3 ? L[v < 0.1 ? 3 : 4] : v < -0.45 ? (hash(x, y >> 1, 3) < 0.4 ? L[0] : L[1]) : v < 0.2 ? L[(x + y) % 5 === 0 ? 1 : 2] : L[3]); } }
  O.px(15, 1, L[0]); O.px(16, 1, L[1]); }
function stam(P, cx, y0, y1, hw){ const T = PAL.tra;
  for(let y = y0; y <= y1; y++){ let l = cx - hw, r = cx + hw - 1; if(y >= y1 - 1){ l--; r++; }
    for(let x = l; x <= r; x++){ const u = (x - l) / Math.max(1, r - l); let c = u < 0.18 ? T[1] : u < 0.45 ? T[0] : u < 0.72 ? T[2] : T[3]; if(u > 0.2 && (y * 2 + x * 3) % 7 === 0) c = T[3]; if(y < y0 + 3) c = mul(c, 0.72); P.px(x, y, c); } } }
function ko(G, O, seed){ const sv = seed % 2 === 1, B = sv ? [0xfff8ec, 0xf0e4cc, 0xd0c0a8] : [0xe8b070, 0xc88a4c, 0xa06a38], F = sv ? [0x5a4e5c, 0x3c3242, 0x2a2230] : [0xfff8ec, 0xf0e4cc, 0xd8c8ac], ROSA = [0xffc0c0, 0xf09aa0, 0xc87880];
  G.skugga(13, 19, 11, 1, 0.26);
  // kropp
  O.rect(3, 5, 18, 9, B[1]); O.rect(4, 4, 16, 1, B[0]); O.rect(3, 5, 18, 1, B[0]); O.rect(3, 6, 1, 6, B[0]); O.rect(4, 13, 16, 1, B[2]); O.rect(20, 7, 1, 7, B[2]); O.rect(5, 14, 14, 1, B[2]);
  for(const [x, y, w, h] of [[6, 5, 5, 4], [7, 9, 3, 2], [14, 8, 4, 4], [15, 12, 2, 2], [17, 4, 3, 2]]){ O.rect(x, y, w, h, F[1]); O.px(x, y, F[0]); }
  // ben
  for(const x of [4, 8, 15, 18]){ const bak = x === 8 || x === 15; O.rect(x, 14, 2, 5, bak ? B[2] : B[1]); if(!bak) O.px(x, 14, B[0]); O.rect(x, 18, 2, 1, 0x4a3a38); }
  O.rect(10, 14, 3, 2, ROSA[1]); O.px(10, 14, ROSA[0]); O.px(11, 16, ROSA[2]);            // juver
  O.rect(2, 5, 1, 6, B[2]); O.px(1, 10, B[2]); O.rect(1, 11, 1, 3, sv ? F[1] : 0x8e5e36);  // svans
  // hals och huvud nere i gräset
  O.rect(20, 7, 3, 5, B[1]); O.rect(21, 10, 4, 4, B[1]); O.rect(20, 7, 3, 1, B[0]);
  O.rect(22, 12, 5, 6, B[1]); O.rect(22, 12, 5, 1, B[0]); O.rect(26, 13, 1, 5, B[2]); O.rect(23, 16, 4, 3, ROSA[1]); O.px(23, 16, ROSA[0]); O.px(26, 18, ROSA[2]); O.px(24, 17, ROSA[2]);
  O.px(24, 14, 0x2a1a26); O.px(21, 11, sv ? F[1] : B[2]); O.px(21, 12, sv ? F[1] : B[2]); O.px(26, 11, PAL.vitt[1]); O.px(22, 11, PAL.vitt[1]);
  if(sv){ O.rect(22, 12, 2, 2, F[1]); }
  // grästuva i munnen
  O.px(27, 19, PAL.gras[0]); O.px(25, 19, PAL.gras[2]);
}
PFA.natur = (typ = 'trad', seed = 0) => { seed = seed | 0; return memo('nat|' + typ + '|' + seed, () => {
  if(typ === 'buske'){ const G = A.Pix(16, 14), O = A.Pix(16, 14), L = LOV[seed % 3]; G.skugga(8, 12, 6, 1, 0.26);
    krona(O, [8, 7], [8, 7, 6, 4], [[5, 7, 3], [10, 6, 3], [8, 8, 3]], L, seed + 3);
    const bl = [0xff7a8a, 0xffd24f, CREAM, 0xe8604c][seed % 4]; for(const [x, y] of [[4, 6], [9, 4], [11, 8], [7, 9]]) if(O.get(x, y) >= 0) O.px(x, y, bl);
    O.kontur(); return lager(16, 14, G.canvas(), O.canvas()); }
  if(typ === 'staket'){ const G = A.Pix(16, 12), O = A.Pix(16, 12), T = PAL.tra; for(let x = 0; x < 16; x++) G.px(x, 11, SK, 0.2);
    for(const y of [4, 7]){ O.rect(0, y, 16, 2, T[1]); O.rect(0, y, 16, 1, T[0]); if((seed + y) % 3 === 0) O.px(11, y + 1, T[3]); }
    O.rect(6, 2, 3, 9, T[1]); O.rect(6, 2, 1, 9, T[0]); O.rect(8, 2, 1, 9, T[3]); O.rect(6, 1, 3, 1, T[0]); O.px(7, 5, T[3]); O.px(7, 8, T[3]);
    O.kontur(); return lager(16, 12, G.canvas(), O.canvas()); }
  if(typ === 'ko'){ const G = A.Pix(29, 21), O = A.Pix(29, 21); ko(G, O, seed); O.kontur(); return lager(29, 21, G.canvas(), O.canvas()); }
  const G = A.Pix(32, 40), O = A.Pix(32, 40), L = seed === 9 ? LOV[3] : LOV[seed % 3]; G.skugga(17, 38, 12, 1, 0.28);
  if(seed === 4 || seed === 5){ gran(O); O.kontur(); return lager(32, 40, G.canvas(), O.canvas()); }
  stam(O, 16, 24, 37, 2 + (seed % 2));
  krona(O, [16, 14], [16, 14, 13, 12], [[16, 7, 6], [10, 10, 5], [22, 10, 5], [7, 16, 4], [25, 16, 4], [13, 15, 5], [19, 16, 5], [10, 21, 4], [22, 21, 4], [16, 22, 4]], L, seed * 13 + 1);
  O.linje(14, 29, 11, 26, PAL.tra[3]); O.linje(17, 29, 20, 26, PAL.tra[4]);
  if(seed === 0 || seed === 1) for(const [x, y] of [[8, 12], [14, 8], [21, 13], [12, 18], [25, 17], [18, 21]]){ if(seed) continue; O.rect(x, y, 2, 2, PAL.rod[1]); O.px(x, y, PAL.rod[0]); O.px(x + 1, y + 1, PAL.rod[2]); }   // äpplen
  O.kontur(); return lager(32, 40, G.canvas(), O.canvas()); }); };

// ---------- planen på startskärmen: 150 × 96, liggande ----------
PFA.kartplan = (niva = 0) => { niva = Math.max(0, Math.min(4, niva | 0)); return memo('kartplan|' + niva, () => {
  const n = niva, W = 150, H = 96, G = A.Pix(W, H), O = A.Pix(W, H), x0 = 5, x1 = 144, y0 = 4, y1 = 91, in2 = (x, y) => x >= x0 && x <= x1 && y >= y0 && y <= y1;
  for(let y = 0; y < H; y++) for(let x = 0; x < W; x++){ const horn = (x < 2 || x > W - 3) && (y < 2 || y > H - 3) && (Math.min(x, W - 1 - x) + Math.min(y, H - 1 - y) < 2); if(horn) continue;
    let c; if(!in2(x, y)) c = n < 2 ? grasPx(x + 32, y + 170, 0.8) : mix(G0, PAL.gras[2], n === 4 ? 0.6 : 0.42);
    else if(n < 2) c = mix(grasPx(x + 32, y + 170, 0.5), G0, n ? 0.4 : 0.15);
    else { const band = Math.floor((x - x0) / 8.75) & 1, kol = Math.floor((y - y0) / 11) & 1, m = n === 3 ? band ^ kol : band; c = m ? MK : LJ; if(n === 4 && kol) c = mix(c, PAL.gras[2], 0.16);
      if(hash(x, (y + (x % 3) * 2) >> 2, 93) < 0.1) c = mix(c, m ? PAL.gras[3] : PAL.gras[0], m ? 0.14 : 0.28); }
    G.px(x, y, c); }
  if(n === 0){ const fl = (cx, cy, rx, ry, s) => { for(let y = -ry; y <= ry; y++) for(let x = -rx; x <= rx; x++){ const d = (x * x) / (rx * rx) + (y * y) / (ry * ry) + (hash((cx + x) >> 1, (cy + y) >> 1, s) - 0.5) * 0.7; if(d < 1) G.px(cx + x, cy + y, d < 0.5 ? mix(PAL.jord[1], PAL.jord[0], 0.3) : y < 0 ? mix(PAL.jord[2], G0, 0.3) : mix(PAL.jord[1], G0, 0.4)); } };
    fl(12, 47, 6, 10, 1); fl(137, 47, 6, 10, 2); fl(75, 47, 5, 4, 3); fl(40, 22, 4, 2, 4); fl(100, 70, 5, 3, 5); fl(58, 76, 3, 2, 6); fl(112, 26, 3, 2, 7);
  }
  const L = (x, y) => { const h = hash(x, y, 71); if(n === 0){ const q = vagor(x, y, 9, 72); if(q < 0.18) return; G.px(x, y, mix(CREAM, G.get(x, y), q < 0.36 ? 0.5 : h < 0.3 ? 0.28 : 0.12)); } else if(n === 1){ if(h < 0.05) return; G.px(x, y, mix(CREAM, G.get(x, y), 0.08)); } else G.px(x, y, CREAM); };
  const hl = (a, b, y) => { for(let x = a; x <= b; x++) L(x, y); }, vl = (x, a, b) => { for(let y = a; y <= b; y++) L(x, y); };
  hl(x0, x1, y0); hl(x0, x1, y1); vl(x0, y0, y1); vl(x1, y0, y1); vl(74, y0, y1); if(n >= 2) vl(75, y0, y1);
  const set = new Set(); for(let a = 0; a < 360; a += 1){ const x = Math.round(74.5 + 12 * Math.cos(a * Math.PI / 180)), y = Math.round(47.5 + 12 * Math.sin(a * Math.PI / 180)), k = x + ',' + y; if(!set.has(k)){ set.add(k); L(x, y); } }
  for(const v of [true, false]){ const s = v ? 1 : -1, gx = v ? x0 : x1;
    hl(Math.min(gx, gx + s * 22), Math.max(gx, gx + s * 22), 21); hl(Math.min(gx, gx + s * 22), Math.max(gx, gx + s * 22), 74); vl(gx + s * 22, 21, 74);
    hl(Math.min(gx, gx + s * 7), Math.max(gx, gx + s * 7), 36); hl(Math.min(gx, gx + s * 7), Math.max(gx, gx + s * 7), 59); vl(gx + s * 7, 36, 59);
    L(gx + s * 15, 47); L(gx + s * 15, 48);
    for(let a = -52; a <= 52; a += 2){ const x = Math.round(gx + s * 15 + s * 12 * Math.cos(a * Math.PI / 180)), y = Math.round(47.5 + 12 * Math.sin(a * Math.PI / 180)); if(s * (x - gx) > 22) L(x, y); }
    // målet: stolpar, ribba och nät bakom linjen
    const S = n === 0 ? [PAL.tra[0], PAL.tra[1], PAL.tra[3]] : [CREAM, PAL.vitt[1], PAL.vitt[2]], mx = v ? x0 - 4 : x1 + 1;
    for(let y = 42; y <= 53; y++) for(let x = 0; x < 4; x++) O.px(mx + x, y, (x + y) % 2 ? mix(S[1], G0, 0.25) : mix(S[2], PAL.gras[3], 0.45));
    O.rect(mx, 41, 4, 1, S[0]); O.rect(mx, 54, 4, 1, S[1]); O.rect(v ? mx : mx + 3, 41, 1, 14, S[1]); O.rect(v ? mx + 3 : mx, 41, 1, 14, S[0]);
    G.skugga(mx + 2, 56, 3, 1, 0.22); }
  for(const [cx, cy] of [[x0, y0], [x1, y0], [x0, y1], [x1, y1]]){ const dx = cx === x0 ? 1 : -1, dy = cy === y0 ? 1 : -1; L(cx + dx * 2, cy + dy); L(cx + dx, cy + dy * 2); }
  O.kontur(); return lager(W, H, G.canvas(), O.canvas()); }); };
})();
