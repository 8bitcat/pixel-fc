// KLUBBENS ÄNG (startskärmen): planen i mitten och byggnaderna runt den, ritade ur js/art/ i Drömgården-stilen.
// Världen är WW × WH bildpunkter. Kameran går att dra i sidled och höjdled. Ett tryck på en byggnad öppnar Bygg
// för just den, ett tryck på planen öppnar Laget, och mynten ovanför kiosken/klubbhuset tas emot med ett tryck.
import { art } from '../ui/gfx.js';

export const WW = 214, WH = 400;
// platserna (övre vänstra hörnet i bildpunkter, rutans storlek ur grafikkontraktet). Världen är bara lite bredare än
// en telefon (195 bildpunkter), så att planen och båda kortsidorna syns direkt.
export const SLOTS = {
  plan: { x: 32, y: 170, w: 150, h: 96 },
  lang: { x: 32, y: 128, w: 150, h: 40 },
  kortV: { x: 0, y: 170, w: 32, h: 96 },
  kortH: { x: 182, y: 170, w: 32, h: 96, flip: true },
  traning: { x: 8, y: 62, w: 64, h: 48 },
  parkering: { x: 78, y: 72, w: 64, h: 40 },
  akademi: { x: 158, y: 60, w: 48, h: 48 },
  kiosk: { x: 10, y: 282, w: 40, h: 40 },
  klubbhus: { x: 75, y: 276, w: 64, h: 56 },
  butik: { x: 164, y: 282, w: 40, h: 40 },
};
const LJUS = [[26, 150], [188, 150], [26, 246], [188, 246]];
const NATUR = [['trad', 0, -6, 330], ['trad', 1, 184, 334], ['buske', 2, 52, 342], ['buske', 3, 148, 346], ['trad', 4, -10, 110], ['trad', 5, 194, 112],
  ['buske', 6, 60, 118], ['buske', 7, 146, 50], ['trad', 8, 104, 16], ['trad', 9, 30, 12], ['buske', 10, 186, 24], ['staket', 11, 84, 362], ['staket', 12, 100, 362], ['staket', 13, 116, 362]];

const cache = new Map();
const c = (key, fn) => { let v = cache.get(key); if (!v) { v = fn(); cache.set(key, v); } return v; };
export const clearCache = () => cache.clear();

export function makeClubView() {
  const V = { cam: { x: (WW - 195) / 2, y: 40 }, t: 0, coins: [], trainers: [0, 1].map((i) => ({ x: 20 + i * 30, d: i ? -1 : 1 })) };
  V.update = (dt) => {
    V.t += dt;
    for (const p of V.trainers) { p.x += p.d * dt * 14; if (p.x > 58) p.d = -1; if (p.x < 22) p.d = 1; }
    for (const f of V.coins) { f.y -= dt * 18; f.life -= dt; }
    V.coins = V.coins.filter((f) => f.life > 0);
  };
  V.puff = (x, y, n) => V.coins.push({ x, y, n, life: 1.2 });
  // vy i bildpunkter: vw × vh. Kameran hålls inom världen.
  V.clamp = (vw, vh) => {
    V.cam.x = vw >= WW ? (WW - vw) / 2 : Math.max(0, Math.min(WW - vw, V.cam.x));
    V.cam.y = vh >= WH ? (WH - vh) / 2 : Math.max(0, Math.min(WH - vh, V.cam.y));
  };
  V.center = (vw, vh, topPad, botPad) => { V.cam.x = (WW - vw) / 2; V.cam.y = SLOTS.plan.y + SLOTS.plan.h / 2 - (vh - botPad + topPad) / 2 - 10; V.clamp(vw, vh); };
  V.draw = (ctx, cw, ch, k, S) => {
    const vw = cw / k, vh = ch / k;
    V.clamp(vw, vh);
    const cx = Math.round(V.cam.x), cy = Math.round(V.cam.y);
    ctx.imageSmoothingEnabled = false;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#67a63e'; ctx.fillRect(0, 0, cw, ch);
    ctx.setTransform(k, 0, 0, k, -cx * k, -cy * k);
    // gräset i rutor om 64
    for (let y = -64; y < WH + 64; y += 64) for (let x = -64; x < WW + 64; x += 64) ctx.drawImage(c('mark' + ((x / 64 + y / 64) & 3), () => art('mark', 64, 64, (x / 64 + y / 64) & 3)), x, y);
    // stigen från nederkanten till klubbhuset
    ctx.drawImage(c('stig', () => art('stig', 20, 70)), 97, 330);
    const b = S.buildings;
    const draw = (key, slot, lvl, typ) => {
      const im = c(`${typ}:${lvl}`, () => art('byggnad', typ, lvl));
      const x = slot.x + Math.round((slot.w - im.width) / 2), y = slot.y + slot.h - im.height;
      if (slot.flip) { ctx.save(); ctx.translate(x + im.width, y); ctx.scale(-1, 1); ctx.drawImage(im, 0, 0); ctx.restore(); } else ctx.drawImage(im, x, y);
    };
    // bakre raden
    draw('traning', SLOTS.traning, b.traning, 'traning');
    draw('parkering', SLOTS.parkering, b.parkering, 'parkering');
    draw('akademi', SLOTS.akademi, b.akademi, 'akademi');
    // träningsplanens spelare (när den finns)
    if (b.traning > 0) for (const p of V.trainers) {
      const f = Math.floor(V.t * 8) % 4;
      const im = c(`tr${p.d}:${f}`, () => art('spelare', S.club.kit, { skin: p.d > 0 ? 1 : 3, hair: 1, hairCol: 1 }, 'run', p.d > 0 ? 3 : 2, f, false));
      ctx.drawImage(im, Math.round(SLOTS.traning.x + p.x - 8), SLOTS.traning.y + 22);
    }
    // läktare och plan
    draw('lang', SLOTS.lang, b.lang, 'lang');
    ctx.drawImage(c('kartplan' + pitchLvl(S), () => art('kartplan', pitchLvl(S))), SLOTS.plan.x, SLOTS.plan.y);
    draw('kortV', SLOTS.kortV, b.kort, 'kort');
    draw('kortH', SLOTS.kortH, b.kort, 'kort');
    // kon betar på ängen innan det finns någon läktare
    if (b.lang === 0 && b.kort === 0) {
      const ko = c('ko', () => art('natur', 'ko', 0));
      ctx.drawImage(ko, SLOTS.plan.x + 110 + Math.round(Math.sin(V.t * 0.3) * 6), SLOTS.plan.y + 60);
    }
    // strålkastarna
    if (b.ljus > 0) for (const [x, y] of LJUS) { const im = c('ljus' + b.ljus, () => art('byggnad', 'ljus', b.ljus)); ctx.drawImage(im, x - 6, y - im.height + 6); }
    // främre raden
    draw('kiosk', SLOTS.kiosk, b.kiosk, 'kiosk');
    draw('klubbhus', SLOTS.klubbhus, b.klubbhus, 'klubbhus');
    draw('butik', SLOTS.butik, b.butik, 'butik');
    // naturen
    for (const [typ, seed, x, y] of NATUR) { const im = c(`n:${typ}:${seed}`, () => art('natur', typ, seed)); ctx.drawImage(im, x, y); }
    // mynt i luften
    for (const f of V.coins) { const im = c('ikmynt', () => art('ikon', 'mynt')); ctx.globalAlpha = Math.min(1, f.life * 2); ctx.drawImage(im, Math.round(f.x) - 8, Math.round(f.y) - 8); ctx.globalAlpha = 1; }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  };
  // vad finns under punkten (världens bildpunkter)?
  V.hit = (wx, wy) => {
    const order = ['klubbhus', 'kiosk', 'butik', 'akademi', 'parkering', 'traning', 'lang', 'kortV', 'kortH', 'plan'];
    for (const k of order) { const s = SLOTS[k]; if (wx >= s.x && wx < s.x + s.w && wy >= s.y && wy < s.y + s.h) return k === 'kortV' || k === 'kortH' ? 'kort' : k; }
    for (const [x, y] of LJUS) if (Math.abs(wx - x) < 8 && wy > y - 44 && wy < y + 6) return 'ljus';
    return null;
  };
  return V;
}
// planens nivå följer långsidestribunen och träningsplanen (ängen blir arena)
export const pitchLvl = (S) => Math.min(4, Math.floor((S.buildings.lang + S.buildings.traning) / 2));
