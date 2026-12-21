// Bestämd matematik för matchmotorn. Kompisligan spelas på servern (V8 i Cloudflare) och spelas upp på telefonen
// (JavaScriptCore i iOS), och då måste varje steg bli bit för bit detsamma. +, −, ×, ÷ och Math.sqrt avrundas exakt
// enligt IEEE 754 i alla motorer, men Math.sin, Math.pow och Math.hypot får skilja i sista biten mellan motorer och
// versioner (provat 21 dec: Node mot Edge 22/30 lika matcher, Node mot WebKit 23/30). Här räknas de därför bara med
// de fyra räknesätten och sqrt. Noggrannheten är ~1e-15, mer än matchen behöver.
//   tools/motor-motorer.mjs kör samma matcher i Node, Edge och WebKit och jämför.
const PI = 3.141592653589793, HALV = PI / 2;
const PI2_HI = 6.283185307179586, PI2_LO = 2.4492935982947064e-16;
const LN2_HI = 0.6931471803691238, LN2_LO = 1.9082149292705877e-10;
const SQRT2 = 1.4142135623730951;

export const hypot = (x, y) => Math.sqrt(x * x + y * y);

export function sin(x) {
  if (!Number.isFinite(x)) return NaN;
  const k = Math.round(x / PI2_HI);
  let r = (x - k * PI2_HI) - k * PI2_LO;           // [-π, π]
  if (r > HALV) r = PI - r; else if (r < -HALV) r = -PI - r;   // [-π/2, π/2]
  const r2 = r * r;
  let term = r, sum = r;
  for (let n = 1; n <= 11; n++) { term *= -r2 / ((2 * n) * (2 * n + 1)); sum += term; }
  return sum;
}

// ln x för x > 0: x = m · 2^e med m i [√½, √2), sedan atanh-serien
export function log(x) {
  if (!(x > 0)) return x === 0 ? -Infinity : NaN;
  if (x === Infinity) return Infinity;
  let m = x, e = 0;
  while (m >= SQRT2) { m *= 0.5; e++; }
  while (m < SQRT2 / 2) { m *= 2; e--; }
  const s = (m - 1) / (m + 1), s2 = s * s;
  let term = s, sum = s;
  for (let n = 3; n <= 41; n += 2) { term *= s2; sum += term / n; }
  return e * LN2_HI + (e * LN2_LO + 2 * sum);
}

export function exp(z) {
  if (Number.isNaN(z)) return NaN;
  if (z > 709) return Infinity;
  if (z < -745) return 0;
  const k = Math.round(z / (LN2_HI + LN2_LO));
  const r = (z - k * LN2_HI) - k * LN2_LO;          // |r| ≤ ~0,35
  let term = 1, sum = 1;
  for (let n = 1; n <= 22; n++) { term *= r / n; sum += term; }
  let f = sum;
  if (k > 0) for (let i = 0; i < k; i++) f *= 2; else for (let i = 0; i < -k; i++) f *= 0.5;
  return f;
}

// x^y för x ≥ 0 (det enda motorn behöver)
export function pow(x, y) {
  if (y === 0) return 1;
  if (x === 0) return y > 0 ? 0 : Infinity;
  if (x < 0) return NaN;
  return exp(y * log(x));
}
