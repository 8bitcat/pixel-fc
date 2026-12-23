// GRAFIKEN TILL KLUBBPASSET OCH UTSEENDET (p8, p9), ritad i kod i Drömgården-stilen: 1 bildpunkt = 2 × 2 skärmpixlar,
// ljus uppifrån vänster, platta toner (3–5 per material), sel-out-kontur mot #2a1c1e, varma färger.
//  - bollBild(f, typ): bollen i matchen och på träningen (7 × 7, fyra rutor), guld, läder eller regnbåge
//  - marke(man): månadens märke i klubbpasset (16 × 16, en medalj i månadens färger med månadens nummer)
//  - temaBild(canvas, tema, slag, skydd): marken, träden och arenan i vinter- eller höstfärger (tonerna byts, formen
//    är densamma), tema kvall: kvallSlojja (multiply över allt utom planen), partiklar(): snö och löv som faller
//  - ikoner: 'pass' (klubbpasset) i PFA.ikon
import { manadFarg } from '../utseende.js';

const A = () => window.ARK;
const U = () => window.PFA?._;
const CACHE = new Map();
const memo = (k, f) => { let v = CACHE.get(k); if (!v) { v = f(); CACHE.set(k, v); } return v; };

// ---------- bollarna ----------
// samma form och samma vandrande lappar som spelets boll (js/art/spelare.js PFA.boll), andra toner
const BOLL = {
  guld: { kropp: [0xfff0a0, 0xf6d050, 0xd8a030], lapp: [0xa87020, 0x7c4a2a] },
  lader: { kropp: [0xd8a868, 0xb98450, 0x96643c], lapp: [0xfff8ec, 0xf0e4cc] },
  regnbage: { kropp: [0xfff8ec, 0xf0e4cc, 0xd8c8ac], lapp: null },
};
const REGN = [0xe8604c, 0x5a90dc, 0xf6d050, 0x74b848];
export function bollBild(frame = 0, typ = 'std') {
  frame = ((frame | 0) % 4 + 4) % 4;
  if (!BOLL[typ]) return window.PFA?.boll?.(frame) || null;
  return memo('boll|' + typ + '|' + frame, () => {
    const P = A().Pix(7, 7), B = BOLL[typ], V = B.kropp;
    const form = ['.###.', '#####', '#####', '#####', '.###.'];
    form.forEach((r, y) => { for (let x = 0; x < 5; x++) if (r[x] === '#') P.px(1 + x, 1 + y, (x + y >= 6) ? V[2] : (x + y >= 5 || x === 4 || y === 4) ? V[1] : V[0]); });
    const lappar = [[[2, 2], [0, 3], [4, 1], [3, 4]], [[3, 2], [1, 4], [1, 0], [4, 3]], [[2, 3], [4, 2], [0, 1], [2, 0]], [[1, 2], [3, 0], [3, 4], [0, 3]]][frame];
    lappar.forEach(([x, y], i) => {
      if (!(form[y] && form[y][x] === '#')) return;
      const c = B.lapp ? (i === 0 ? B.lapp[0] : (x + y >= 5 ? B.lapp[1] : B.lapp[0])) : REGN[(i + frame) % 4];
      P.px(1 + x, 1 + y, c);
    });
    // läderbollen: en söm tvärs över (ljusare tråd), guldbollen: ett blänk uppe till vänster
    if (typ === 'lader') P.px(3, 3, 0xfff8ec);
    if (typ === 'guld') P.px(2, 2, 0xfffbe0);
    P.kontur(); return P.canvas();
  });
}
// en större förhandsvisning (för butiken och valet): bollen på en liten markskugga, 11 × 10
export function bollForhand(typ) {
  return memo('bollfh|' + typ, () => {
    const c = Object.assign(document.createElement('canvas'), { width: 11, height: 10 }), g = c.getContext('2d');
    g.fillStyle = 'rgba(30,26,20,0.26)'; g.fillRect(3, 8, 5, 1); g.fillRect(2, 9, 7, 1);
    const b = bollBild(0, typ); if (b) g.drawImage(b, 2, 1);
    return c;
  });
}

// ---------- månadens märke ----------
// en medalj med band: bandet i månadens andra färg, medaljen i den första med guldkant och månadens nummer i gräddvitt
const SIFFROR = { 0: ['###', '#.#', '#.#', '#.#', '###'], 1: ['.#', '##', '.#', '.#', '.#'], 2: ['###', '..#', '###', '#..', '###'], 3: ['###', '..#', '.##', '..#', '###'],
  4: ['#.#', '#.#', '###', '..#', '..#'], 5: ['###', '#..', '###', '..#', '###'], 6: ['###', '#..', '###', '#.#', '###'], 7: ['###', '..#', '.#.', '.#.', '.#.'],
  8: ['###', '#.#', '###', '#.#', '###'], 9: ['###', '#.#', '###', '..#', '###'] };
export function marke(man) {
  return memo('marke|' + man, () => {
    const { Mat, ramp } = U(), M = Mat(16, 16), [f1, f2] = manadFarg(man), PAL = A().PAL;
    const band = M.mat(ramp(f2)), med = M.mat(ramp(f1)), kant = M.mat(PAL.gul), vit = M.mat(0xfff8ec);
    // bandet: två remsor som möts bakom medaljen
    for (let y = 0; y < 6; y++) { const d = y >> 1; M.rect(2 + d, y, 3, 1, band); M.rect(11 - d, y, 3, 1, band); }
    M.ellips(8, 10, 5, 5, kant);
    M.ellips(8, 10, 4, 4, med);
    const n = String(+String(man).slice(5) || 1);
    const bredd = [...n].reduce((s, d) => s + SIFFROR[d][0].length + 1, -1);
    let x0 = 8 - Math.floor(bredd / 2);
    for (const d of n) { SIFFROR[d].forEach((r, y) => { for (let x = 0; x < r.length; x++) if (r[x] === '#') M.px(x0 + x, 8 + y, vit, 1); }); x0 += SIFFROR[d][0].length + 1; }
    return M.canvas();
  });
}

// ---------- ikonerna ----------
const IK = {
  // klubbpasset: ett biljettkort med en stjärna och ett band nertill
  pass(M) {
    const PAL = A().PAL, p = M.mat([PAL.papper[0], PAL.papper[1], PAL.papper[3], PAL.papper[4]]), r = M.mat(PAL.rod), g = M.mat(PAL.gul);
    M.rect(3, 1, 10, 14, p); M.rect(3, 11, 10, 2, r);
    M.spann(0, 0, [[3, 7, 8], [4, 6, 9], [5, 4, 11], [6, 5, 10], [7, 5, 10], [8, 4, 6], [8, 9, 11]], g);
    M.px(3, 6, 0); M.px(12, 6, 0);   // hålet i biljetten på sidorna
  },
};
let lagd = false;
export function ikoner() {
  const PFA = window.PFA; if (lagd || !PFA?.ikon || !U()) return;
  lagd = true;
  const orig = PFA.ikon;
  PFA.ikon = (namn) => (IK[namn] ? memo('ik|' + namn, () => { const M = U().Mat(16, 16); IK[namn](M); return M.canvas(); }) : orig(namn));
  PFA.IKONER = [...(PFA.IKONER || []), ...Object.keys(IK)];
}

// ---------- arenateman ----------
// tonerna byts efter ljusheten, så att formen och ljuset uppifrån vänster finns kvar
const SNO = [0xfff8ec, 0xf2ece2, 0xe0ddd8, 0xc8cad0, 0xa8aebc];
const HOST_MARK = [0xe8d27a, 0xccb45a, 0xa89444, 0x847436, 0x62562a];
const HOST_LOV = [0xffb85c, 0xe8822e, 0xc85a28, 0x96402a, 0x6c2c24];
const tonIx = (lum, mark) => (mark ? (lum >= 169 ? 0 : lum >= 155 ? 1 : lum >= 138 ? 2 : lum >= 115 ? 3 : 4) : lum >= 150 ? 0 : lum >= 125 ? 1 : lum >= 105 ? 2 : lum >= 85 ? 3 : 4);
// slag: 'mark' (marken: all mark i vintern, gräset på hösten), 'lov' (träd och buskar), 'arena' (gräset runt planen)
function karta(tema, slag) {
  if (tema === 'vinter') return { ramp: SNO, alla: slag === 'mark' };
  if (tema === 'host') return { ramp: slag === 'lov' ? HOST_LOV : HOST_MARK, alla: false };
  return null;
}
const BILDER = new WeakMap();
// en ny canvas med temats toner (cachad per källa och tema); skydd = rutan som behåller sina färger (planen i matchen)
export function temaBild(src, tema, slag = 'mark', skydd = null) {
  const K = karta(tema, slag);
  if (!K || !src) return src;
  let m = BILDER.get(src); if (!m) { m = new Map(); BILDER.set(src, m); }
  const key = tema + '|' + slag;
  if (m.has(key)) return m.get(key);
  const w = src.width, h = src.height, c = Object.assign(document.createElement('canvas'), { width: w, height: h }), g = c.getContext('2d');
  g.drawImage(src, 0, 0);
  const im = g.getImageData(0, 0, w, h), d = im.data;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (skydd && x >= skydd.x && x < skydd.x + skydd.w && y >= skydd.y && y < skydd.y + skydd.h) continue;
    const i = (y * w + x) * 4; if (!d[i + 3]) continue;
    const r = d[i], gg = d[i + 1], b = d[i + 2];
    if (!K.alla && !(gg > r + 6 && gg >= b)) continue;              // bara det gröna
    const gron = gg > r + 6 && gg >= b;
    let c2 = K.ramp[tonIx((r * 3 + gg * 6 + b) / 10, slag === 'mark')];
    if (!gron) c2 = A().mix((r << 16) | (gg << 8) | b, K.ramp[0], 0.5);   // stigar och blommor under ett tunt lager snö
    d[i] = (c2 >> 16) & 255; d[i + 1] = (c2 >> 8) & 255; d[i + 2] = c2 & 255;
  }
  g.putImageData(im, 0, 0);
  m.set(key, c);
  return c;
}
// kvällsmatchen: en platt mörkblå ton (multiply) över allt, ljusare över planen där strålkastarna lyser.
// x, y, w, h = det som ska täckas (i samma koordinater som ctx), plan = rutan som är upplyst (eller null)
export function kvallSlojja(ctx, x, y, w, h, plan) {
  ctx.save();
  ctx.globalCompositeOperation = 'multiply';
  ctx.fillStyle = '#7c7eb8';
  if (!plan) ctx.fillRect(x, y, w, h);
  else {
    ctx.fillRect(x, y, w, plan.y - y); ctx.fillRect(x, plan.y + plan.h, w, y + h - plan.y - plan.h);
    ctx.fillRect(x, plan.y, plan.x - x, plan.h); ctx.fillRect(plan.x + plan.w, plan.y, x + w - plan.x - plan.w, plan.h);
    ctx.fillStyle = '#aeb2dc'; ctx.fillRect(plan.x, plan.y, plan.w, plan.h);
  }
  ctx.restore();
}
// snö (vinter) och löv (höst) som faller över skärmen; vw × vh i bildpunkter, t i sekunder. Ingen slump: läget räknas
// fram ur tiden och flingans nummer, så att matchen aldrig påverkas.
const h01 = (n, s) => { let x = Math.imul(n + 1, 374761393) ^ Math.imul(s + 7, 668265263); x = Math.imul(x ^ (x >>> 13), 1274126177); return ((x ^ (x >>> 16)) >>> 0) / 4294967295; };
const LOV = ['#e8822e', '#c85a28', '#f6d050', '#96402a'];
export function partiklar(ctx, tema, t, vw, vh) {
  if (tema !== 'vinter' && tema !== 'host') return;
  const sno = tema === 'vinter', n = Math.round(vw * vh / (sno ? 900 : 2600));
  for (let i = 0; i < n; i++) {
    const fart = sno ? 10 + 14 * h01(i, 2) : 8 + 8 * h01(i, 2);
    const y = (h01(i, 1) * (vh + 20) + t * fart) % (vh + 20) - 10;
    const x = ((h01(i, 0) * vw + Math.round(Math.sin(t * (0.6 + h01(i, 3)) + i) * (sno ? 4 : 9))) % vw + vw) % vw;
    if (sno) {
      ctx.fillStyle = '#fff8ec'; const stor = h01(i, 4) < 0.3;
      ctx.fillRect(Math.round(x), Math.round(y), stor ? 2 : 1, stor ? 2 : 1);
      if (stor) { ctx.fillStyle = '#e0ddd8'; ctx.fillRect(Math.round(x) + 1, Math.round(y) + 1, 1, 1); }
    } else {
      ctx.fillStyle = LOV[i % 4]; const vag = Math.floor(t * 3 + i) % 2;
      ctx.fillRect(Math.round(x), Math.round(y), vag ? 2 : 1, vag ? 1 : 2);
    }
  }
}
// en liten bild av temat till butiken och valet: en bit äng med en buske och ett träd, 32 × 22 (visas ×2)
export function temaForhand(tema) {
  return memo('temafh|' + tema, () => {
    const c = Object.assign(document.createElement('canvas'), { width: 32, height: 22 }), g = c.getContext('2d'); g.imageSmoothingEnabled = false;
    const PFA = window.PFA;
    const mark = PFA?.mark?.(64, 64, 1), trad = PFA?.natur?.('trad', 1), buske = PFA?.natur?.('buske', 2);
    if (mark) g.drawImage(temaBild(mark, tema, 'mark'), 0, 0, 32, 22, 0, 0, 32, 22);
    if (trad) g.drawImage(temaBild(trad, tema, 'lov'), 12, -18);
    if (buske) g.drawImage(temaBild(buske, tema, 'lov'), 0, 9);
    if (tema === 'kvall') { kvallSlojja(g, 0, 0, 32, 22, null); g.fillStyle = '#fff0a0'; g.fillRect(4, 3, 1, 1); g.fillRect(9, 6, 1, 1); g.fillRect(28, 2, 1, 1); }
    if (tema === 'vinter') { g.fillStyle = '#fff8ec'; for (const [x, y] of [[3, 2], [9, 7], [27, 9], [21, 17], [6, 18], [30, 2]]) g.fillRect(x, y, 1, 1); }
    if (tema === 'host') { for (const [x, y, f] of [[4, 4, 0], [10, 14, 1], [27, 7, 2], [22, 18, 3]]) { g.fillStyle = LOV[f]; g.fillRect(x, y, 2, 1); } }
    return c;
  });
}
// de tre temana bredvid varandra (butikens rad): en remsa om 10 bildpunkter ur varje förhandsvisning, 32 × 22
export function temaTrio() {
  return memo('tematrio', () => {
    const c = Object.assign(document.createElement('canvas'), { width: 32, height: 22 }), g = c.getContext('2d'); g.imageSmoothingEnabled = false;
    ['vinter', 'kvall', 'host'].forEach((tm, i) => g.drawImage(temaForhand(tm), 11, 0, 10, 22, i * 11, 0, 10, 22));
    return c;
  });
}
// Dräktpaketets fyra dräkter i rad (butikens rad), lite omlott, 43 × 22
export function kitRad(kits) {
  return memo('kitrad|' + kits.map((k) => k.pattern + k.shirt).join(','), () => {
    const c = Object.assign(document.createElement('canvas'), { width: 16 + 9 * (kits.length - 1), height: 22 }), g = c.getContext('2d'); g.imageSmoothingEnabled = false;
    kits.forEach((k, i) => { const im = window.PFA?.spelare?.(k, { skin: (i * 2) % 5, hair: i, hairCol: i % 4, beard: 0 }, 'idle', 0, 0); if (im) g.drawImage(im, i * 9, 0); });
    return c;
  });
}
// ett litet märke (8 × 8, visas ×2) vid klubbmärket överst på klubbskärmen
export function markeLiten(man) {
  return memo('markeliten|' + man, () => {
    const { Mat, ramp } = U(), M = Mat(8, 8), [f1, f2] = manadFarg(man), PAL = A().PAL;
    const band = M.mat(ramp(f2)), med = M.mat(ramp(f1)), kant = M.mat(PAL.gul);
    M.rect(1, 0, 2, 2, band); M.rect(5, 0, 2, 2, band);
    M.ellips(4, 5, 2.5, 2.5, kant); M.ellips(4, 5, 1.5, 1.5, med);
    return M.canvas();
  });
}
