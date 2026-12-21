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
