// KLUBBSKÄRMENS RÖRELSER – grafiken (rapporten a11): byggställningen, dammet, det lilla bollmyntet som flyger till
// kassan och markskuggan. Ritas i kod med ARK (js/art/kit.js) i Drömgården-stilen: 1 bildpunkt = 1 canvaspixel,
// ljus uppifrån vänster, sel-out-kontur mot #2a1c1e, varma toner. Byggnaderna själva ritas i js/art/arena.js.
const A = () => window.ARK;
const CACHE = new Map();
const memo = (k, f) => { let v = CACHE.get(k); if (!v) { v = f(); CACHE.set(k, v); } return v; };

// byggställning w × h: stolpar av trä var ~18:e bildpunkt, plankgångar var 12:e, ett stag i vartannat fack och en hink
// murbruk på nedersta plankan. Glest, så att byggnaden syns växa fram bakom.
export const stallning = (w, h) => memo(`st|${w}|${h}`, () => {
  const { Pix, PAL } = A(), T = PAL.tra, O = Pix(w, h);
  const n = Math.max(1, Math.round((w - 2) / 18)), xs = [];
  for (let i = 0; i <= n; i++) xs.push(Math.round(i * (w - 2) / n));
  const ys = []; for (let y = h - 3; y > 3; y -= 12) ys.push(y);
  // stag (bakom stolparna och plankorna)
  ys.forEach((y, j) => { if (j === ys.length - 1 && y < 8) return; for (let i = 0; i < n; i++) if ((i + j) % 2 === 0) {
    const a = xs[i] + 2, b = xs[i + 1] - 1, y1 = Math.max(1, y - 11); if ((i >> 1) % 2) O.linje(a, y, b, y1, T[3]); else O.linje(a, y1, b, y, T[3]); } });
  // stolparna: ljus vänsterkant, mörk högerkant
  for (const x of xs) { O.rect(x, 0, 2, h, T[1]); O.rect(x, 0, 1, h, T[0]); O.rect(x + 1, 0, 1, h, T[2]); }
  // plankgångarna: ljus överkant, mörk underkant, några fogar
  for (const y of ys) { O.rect(0, y, w, 1, T[0]); O.rect(0, y + 1, w, 1, T[2]); for (let x = 7 + (y % 5) * 2; x < w - 1; x += 13) O.px(x, y, T[1]); }
  // en hink murbruk på nedersta plankan
  const hx = Math.min(w - 6, (xs[1] ?? w) - 6); if (hx > 2) { O.rect(hx, h - 6, 4, 3, PAL.sten[2]); O.rect(hx, h - 6, 4, 1, PAL.sten[1]); O.px(hx + 1, h - 7, PAL.sten[3]); }
  O.kontur();
  return O.canvas();
});

// dammoln, r = 1..4 bildpunkter: gräddvitt med ljus överkant och en sandfärgad skugga nertill till höger, utan kontur
export const damm = (r) => memo('dm|' + r, () => {
  const { Pix, PAL } = A(), s = r * 2 + 1, P = Pix(s, s);
  for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) {
    const d = (x * x + y * y) / (r * r + 0.6); if (d > 1) continue;
    const l = x * 0.45 + y * 0.8;
    P.px(r + x, r + y, l < -r * 0.35 ? PAL.vitt[0] : l < r * 0.35 ? PAL.vitt[1] : PAL.sand[1]);
  }
  return P.canvas();
});

// bollmyntet i liten storlek (8 bp) som snurrar: 4 rutor (helt, smalare, kanten, smalare)
export const mynt = (f) => memo('my|' + (f & 3), () => {
  const { Pix, PAL } = A(), G = PAL.gul, P = Pix(10, 10), b = [4, 3, 1, 3][f & 3];
  for (let y = -4; y <= 4; y++) for (let x = -b; x <= b; x++) {
    if ((x * x) / (b * b + 0.5) + (y * y) / 16.5 > 1) continue;
    const l = (b > 1 ? x / b : 0) * 0.6 + (y / 4) * 0.8;
    P.px(5 + x, 5 + y, l < -0.45 ? G[0] : l < 0.35 ? G[1] : G[2]);
  }
  if (b >= 3) { P.px(5, 4, PAL.vitt[0]); P.px(5, 5, PAL.jord[3]); P.px(4, 5, PAL.vitt[0]); P.px(6, 5, PAL.vitt[0]); P.px(5, 6, PAL.vitt[1]); } // fotbollen i mitten
  else P.rect(5, 2, 1, 6, G[3]);
  P.px(4 - (b > 2 ? 2 : 0), 2, G[0]);
  P.kontur();
  return P.canvas();
});

// platt markskugga, w bp bred
export const skugga = (w) => memo('sk|' + w, () => {
  const { Pix } = A(), h = Math.max(2, Math.round(w / 4)), P = Pix(w, h);
  P.skugga((w - 1) / 2, (h - 1) / 2, (w - 1) / 2, (h - 1) / 2, 0.26);
  return P.canvas();
});

// var i bilden något är ritat (för att ställningen ska täcka just byggnaden och inte hela rutan)
export const bbox = (key, c) => memo('bb|' + key, () => {
  const g = c.getContext('2d'), { data } = g.getImageData(0, 0, c.width, c.height);
  let x0 = c.width, y0 = c.height, x1 = -1, y1 = -1;
  for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (data[(y * c.width + x) * 4 + 3] > 120) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  return x1 < 0 ? { x: 0, y: c.height - 1, w: c.width, h: 1 } : { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
});

// s6: en liten pokal (7 × 8 med kontur) till museets vitriner: guld för seriesegern, guld med rött band för cupen,
// silver för uppflyttningen
export const minipokal = (typ) => memo('mp|' + typ, () => {
  const { Pix, PAL } = A(), P = Pix(7, 8), M = typ === 'upp' ? [0xe8ecf4, 0xb4bccc, 0x7c8698] : [PAL.gul[0], PAL.gul[1], PAL.gul[2]];
  P.rect(2, 1, 3, 2, M[1]); P.px(2, 1, M[0]); P.px(4, 2, M[2]); P.px(1, 1, M[1]); P.px(5, 1, M[2]);
  P.px(3, 3, M[1]); P.rect(2, 4, 3, 1, M[2]); P.rect(2, 5, 3, 1, PAL.tra[3]);
  if (typ === 'cup') P.px(3, 2, PAL.rod[2]);
  P.kontur();
  return P.canvas();
});

// s6: ikonerna till de nya byggnaderna i Bygg (16 × 16, samma Mat som spelets ikoner: ljus uppe till vänster, sel-out)
const IK6 = {
  // VIP-logen: en glasruta med guldkant och en röd matta
  vip(M) { const PAL = A().PAL, g = M.mat(PAL.gul), v = M.mat([0xfff8ec, 0xf0e4cc, 0xd8c8ac, 0xb8a488]), gl = M.mat([0xd8f4ff, 0x9cd8f0, 0x5ca8d8, 0x3878b0]), r = M.mat(PAL.rod);
    M.rect(2, 3, 12, 2, g); M.rect(3, 5, 10, 8, v); M.rect(4, 6, 3, 5, gl); M.rect(9, 6, 3, 5, gl); M.rect(7, 8, 2, 5, g, 2); M.rect(6, 13, 4, 2, r); M.px(7, 4, v, 0); M.px(8, 4, v, 0); },
  // storbildsskärmen: en grön skärm i järnram på två ben
  skarm(M) { const j = M.mat([0xc8ccd8, 0x8c94a8, 0x5c6478, 0x3c4254]), gr = M.mat([0xa8d65a, 0x86c04a, 0x67a63e, 0x4c8a36]), c = M.mat(0xfff8ec);
    M.rect(1, 2, 14, 9, j); M.rect(2, 3, 12, 7, gr); M.rect(7, 3, 1, 7, gr, 2); M.rect(9, 6, 2, 2, c); M.rect(4, 11, 2, 4, j); M.rect(10, 11, 2, 4, j); },
  // museet: pelare under en gavel
  museum(M) { const s = M.mat([0xe8dcc4, 0xcdbb9e, 0xae9a80, 0x857464]), v = M.mat([0xfff8ec, 0xf0e4cc, 0xd8c8ac, 0xb8a488]), g = M.mat(A().PAL.gul);
    M.spann(0, 0, [[1, 7, 8], [2, 6, 9], [3, 4, 11], [4, 2, 13]], s); M.rect(1, 5, 14, 2, s); for (const x of [3, 7, 11]) M.rect(x, 7, 2, 6, v); M.rect(1, 13, 14, 2, s); M.px(7, 3, g); M.px(8, 3, g, 2); },
  // hotellet: ett högt hus med upplysta fönster och tre stjärnor
  hotell(M) { const PAL = A().PAL, p = M.mat([0xfff4dc, 0xf6e6c0, 0xe6cfa0, 0xcaa878]), l = M.mat([0xfff4b0, 0xffd868, 0xf0a840, 0xc87830]), g = M.mat(PAL.gul), t = M.mat([0x8cb0c0, 0x6a8ea4, 0x4e6e86, 0x364e68]);
    M.rect(4, 1, 8, 2, t); M.rect(3, 3, 10, 12, p); for (let y = 5; y < 12; y += 3) for (const x of [5, 9]) M.rect(x, y, 2, 2, l); M.rect(7, 12, 2, 3, t, 2); M.px(5, 1, g); M.px(8, 0, g); M.px(10, 1, g); },
};
let ik6 = false;
export function arenaIkoner() {
  const PFA = window.PFA; if (ik6 || !PFA?.ikon || !PFA._) return;
  ik6 = true;
  const orig = PFA.ikon;
  PFA.ikon = (namn) => (IK6[namn] ? memo('ik6|' + namn, () => { const M = PFA._.Mat(16, 16); IK6[namn](M); return M.canvas(); }) : orig(namn));
}
