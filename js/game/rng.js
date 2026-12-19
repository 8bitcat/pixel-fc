// Seedat slumptal (mulberry32). Matchen använder en egen ström, så samma seed ger samma match oavsett
// om den spelas upp på planen, i ×4 eller räknas fram direkt.
export function rng(seed) {
  let s = seed >>> 0;
  const f = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.int = (a, b) => a + Math.floor(f() * (b - a + 1));
  f.pick = (arr) => arr[Math.floor(f() * arr.length)];
  f.chance = (p) => f() < p;
  f.norm = () => (f() + f() + f() - 1.5) / 1.5;   // ungefär normalfördelad i [-1, 1]
  f.seed = () => s >>> 0;
  return f;
}
// ett nytt seed ur tid + räknare (inte till matchen, bara till nya spelare och listor)
let ctr = 0;
export const freshSeed = () => ((Date.now() & 0x7fffffff) ^ (++ctr * 2654435761)) >>> 0;
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
