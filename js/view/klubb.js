// KLUBBENS ÄNG (startskärmen): planen i mitten och byggnaderna runt den, ritade ur js/art/ i Drömgården-stilen.
// Världen är WW × WH bildpunkter. Kameran går att dra i sidled och höjdled. Ett tryck på en byggnad öppnar Bygg
// för just den, ett tryck på planen öppnar Laget, och mynten ovanför kiosken/klubbhuset tas emot med ett tryck.
// Ängen lever (rapporten a11): en ny nivå växer fram bakom en byggställning med damm när Bygg-rutan har stängts,
// bollmynten flyger från byggnaden till kassan, kon betar och går omkring, och laget tränar på träningsplanen
// (eller på stora planen innan det finns en träningsplan) så länge träningen pågår.
import { art } from '../ui/gfx.js';
import { play } from '../sound.js';
import { stallning, damm, mynt, skugga, bbox, minipokal, arenaIkoner } from './klubbart.js';
import * as HUD from './klubbhud.js';
import '../art/djur.js';             // Drömgårdens ko (kopierad oförändrad, bara klubbskärmen använder den)
import { skap, SKAP } from './pokalart.js';
import { pokaler } from '../game/historia.js';
import { valtTema, valdBoll } from '../utseende.js';
import { temaBild, kvallSlojja, partiklar, bollBild } from './kosmetikart.js';   // p9: arenatemat och bollen på ängen

arenaIkoner();   // s6: ikonerna till de nya byggnaderna i PFA.ikon

export const WW = 214, WH = 400;
// platserna (övre vänstra hörnet i bildpunkter, rutans storlek ur grafikkontraktet). Världen är bara lite bredare än
// en telefon (195 bildpunkter), så att planen och båda kortsidorna syns direkt. Träningsplanen står i mitten av den
// bakre raden, så att knapparna i kanterna inte skymmer den (rapporten a11); parkeringen står till vänster.
export const SLOTS = {
  plan: { x: 32, y: 170, w: 150, h: 96 },
  lang: { x: 32, y: 128, w: 150, h: 40 },
  kortV: { x: 0, y: 170, w: 32, h: 96 },
  kortH: { x: 182, y: 170, w: 32, h: 96, flip: true },
  traning: { x: 76, y: 62, w: 64, h: 48 },
  parkering: { x: 6, y: 70, w: 64, h: 40 },
  akademi: { x: 158, y: 60, w: 48, h: 48 },
  kiosk: { x: 10, y: 282, w: 40, h: 40 },
  klubbhus: { x: 75, y: 276, w: 64, h: 56 },
  butik: { x: 164, y: 282, w: 40, h: 40 },
  // pokalskåpet (s3) mellan kiosken och klubbhuset; fylls på med seriesegrar, uppflyttningar och cupvinster
  pokal: { x: 51, y: 294, w: SKAP.w, h: SKAP.h },
  // s6: de nya byggnaderna i de högsta serierna står i en egen rad längst bak, där träden står innan klubben når Riksettan
  // (rutorna överlappar lite i kanterna; byggnaderna själva är smalare än rutan och står mellan knapparna i HUD:en)
  vip: { x: 35, y: 16, w: 36, h: 42 },
  museum: { x: 69, y: 12, w: 40, h: 46 },
  skarm: { x: 110, y: 6, w: 32, h: 52 },
  hotell: { x: 141, y: 4, w: 40, h: 54 },
};
const NYA = ['vip', 'museum', 'skarm', 'hotell'];
// raden med de nya byggnaderna syns när klubben spelar i Riksettan eller högre, eller när något redan är byggt
const visaNy = (S, k) => !!S && ((S.buildings[k] | 0) > 0 || (S.div | 0) <= 2);
// gångarna mellan husen: från klubbhuset ner till vägen, längs den främre raden och bakom läktaren till den bakre
const STIGAR = [{ x0: 107, y0: 332, x1: 107, y1: 460, r: 9 }, { x0: 30, y0: 330, x1: 184, y1: 330, r: 6 }, { x0: 30, y0: 322, x1: 30, y1: 330, r: 5 }, { x0: 184, y0: 322, x1: 184, y1: 330, r: 5 },
  { x0: 20, y0: 116, x1: 194, y1: 116, r: 5 }, { x0: 16, y0: 116, x1: 8, y1: 172, r: 4 }, { x0: 198, y0: 116, x1: 206, y1: 172, r: 4 }, { x0: 8, y0: 262, x1: 30, y1: 326, r: 4 }, { x0: 206, y0: 262, x1: 184, y1: 326, r: 4 }];
const krockar = (x, y, w, h, s) => x < s.x + s.w && x + w > s.x && y < s.y + s.h && y + h > s.y;
const NATUR_MATT = { trad: [32, 40], buske: [16, 14], staket: [16, 12] };
const LJUS = [[26, 150], [188, 150], [26, 246], [188, 246]];
const NATUR = [['trad', 0, -6, 330], ['trad', 1, 184, 334], ['buske', 2, 52, 342], ['buske', 3, 148, 346], ['trad', 4, -10, 110], ['trad', 5, 194, 112],
  ['buske', 6, 60, 118], ['buske', 7, 146, 50], ['trad', 8, 104, 16], ['trad', 9, 30, 12], ['buske', 10, 186, 24], ['staket', 11, 84, 362], ['staket', 12, 100, 362], ['staket', 13, 116, 362]];
const TYPER = ['lang', 'kort', 'kiosk', 'klubbhus', 'traning', 'akademi', 'ljus', 'parkering', 'butik', 'vip', 'skarm', 'museum', 'hotell'];
const SLOTS_AV = { kort: 'kortV kortH'.split(' ') };
const INKOMST = ['kiosk', 'klubbhus', 'butik', 'museum', 'hotell'];
const BYGG_T = 2.2;        // sekunder: ställningen reser sig (0–0,35), byggnaden växer fram (0,35–1,65), ställningen tas ner

const cache = new Map();
const c = (key, fn) => { let v = cache.get(key); if (!v) { v = fn(); cache.set(key, v); } return v; };
export const clearCache = () => cache.clear();
const ease = (x) => x * x * (3 - 2 * x);

export function makeClubView() {
  const V = { cam: { x: (WW - 195) / 2, y: 40 }, t: 0, coins: [], dust: [], bygg: [], shown: null, tap: null, k: 2, dpr: 1 };
  // kon: betar, står och idisslar, eller går en bit (Drömgårdens ko, djur.js)
  V.ko = { x: SLOTS.plan.x + 112, dir: 2, anim: 'eat', t: 0, dur: 4, vx: 0 };

  V.update = (dt, S) => {
    V.t += dt;
    // mynten: först en liten studs upp från byggnaden, sedan en båge till kassan
    const mal = V.malKassa();
    for (const f of V.coins) {
      f.t += dt;
      if (f.t < 0 || f.landat) continue;
      if (f.t < 0.28) { const u = f.t / 0.28; f.x = f.x0 + f.sx * u; f.y = f.y0 - 12 * Math.sin(u * Math.PI * 0.5) * (1 + f.sx * 0.02); }
      else {
        if (!f.ax) { f.ax = f.x; f.ay = f.y; }
        const u = Math.min(1, (f.t - 0.28) / 0.55), e = u * u;
        const tx = mal ? mal.x : f.ax, ty = mal ? mal.y : f.ay - 60;
        const mx = (f.ax + tx) / 2 + f.sx * 2, my = Math.min(f.ay, ty) - 18;
        f.x = (1 - e) * (1 - e) * f.ax + 2 * (1 - e) * e * mx + e * e * tx;
        f.y = (1 - e) * (1 - e) * f.ay + 2 * (1 - e) * e * my + e * e * ty;
        if (u >= 1) { f.landat = true; HUD.myntLandat(f.belopp, f.sista); if (f.sista) play('coin'); if (f.forsta && f.text) HUD.lapp(f.text); }
      }
    }
    V.coins = V.coins.filter((f) => !f.landat && f.t < 3);
    for (const d of V.dust) { d.t += dt; d.x += d.vx * dt; d.y += d.vy * dt; d.vy += 10 * dt; d.vx *= 1 - dt * 2; }
    V.dust = V.dust.filter((d) => d.t < d.liv);
    if (S) { byggKoll(S); koUpdate(dt, S); }
  };

  // ---------- bygget: en ny nivå växer fram när rutan är stängd ----------
  function byggKoll(S) {
    const b = S.buildings;
    if (!V.shown) { V.shown = { ...b }; return; }
    const rutaOppen = !!document.querySelector('#ark.oppen');
    for (const typ of TYPER) {
      const nu = b[typ] | 0, var_ = V.shown[typ] | 0;
      if (nu === var_ || V.bygg.some((x) => x.typ === typ)) continue;
      if (nu < var_) { V.shown[typ] = nu; continue; }             // ny klubb eller börja om: inget bygge
      if (rutaOppen) continue;                                    // väntar tills Bygg-rutan är stängd
      V.bygg.push({ typ, fran: var_, till: nu, t0: V.t, dammT: 0, klar: false });
      V.shown[typ] = nu;
      play('build');
    }
    for (const x of V.bygg) {
      const p = (V.t - x.t0) / BYGG_T;
      for (const r of byggRutor(x.typ, x.till, x.fran)) {
        // damm vid foten medan ställningen reser sig och tas ner, och där väggarna växer
        if (p < 0.2 && V.t - x.dammT > 0.06) puffa(r.x + Math.random() * r.w, r.y + r.h - 1, 1, 0.7);
        if (p > 0.16 && p < 0.75 && V.t - x.dammT > 0.1) { const rad = r.y + r.h - Math.round(r.h * ease(Math.min(1, (p - 0.16) / 0.59))); puffa(r.x + 2 + Math.random() * (r.w - 4), rad, 1, 0.5); }
        if (p >= 0.75 && !x.klar) { for (let i = 0; i < Math.max(6, r.w / 5); i++) puffa(r.x + Math.random() * r.w, r.y + r.h - 1, 1, 1); }
      }
      if (V.t - x.dammT > 0.06) x.dammT = V.t;
      if (p >= 0.75 && !x.klar) { x.klar = true; play('place'); }
    }
    V.bygg = V.bygg.filter((x) => V.t - x.t0 < BYGG_T);
  }
  // byggnadens synliga rutor i världen (kortsidan finns två gånger, strålkastarna fyra)
  function byggRutor(typ, lvl, fran) {
    if (typ === 'ljus') return LJUS.map(([x, y]) => ({ x: x - 6, y: y - 42, w: 12, h: 48 }));
    const out = [];
    for (const k of SLOTS_AV[typ] || [typ]) {
      const s = SLOTS[k], a = bbox(`${typ}:${lvl}`, art('byggnad', typ, lvl)), o = bbox(`${typ}:${fran}`, art('byggnad', typ, fran));
      const x0 = Math.min(a.x, o.x), x1 = Math.max(a.x + a.w, o.x + o.w), y0 = Math.min(a.y, o.y), y1 = Math.max(a.y + a.h, o.y + o.h);
      out.push({ x: s.flip ? s.x + s.w - x1 : s.x + x0, y: s.y + y0, w: x1 - x0, h: y1 - y0 });
    }
    return out;
  }
  function puffa(x, y, n, styrka) {
    for (let i = 0; i < n; i++) V.dust.push({ x, y, vx: (Math.random() - 0.5) * 30 * styrka, vy: -6 - Math.random() * 10 * styrka, t: 0, liv: 0.5 + Math.random() * 0.5, r: 1 + Math.round(Math.random() * 2 * styrka) });
  }

  // ---------- kon ----------
  function koUpdate(dt, S) {
    const K = V.ko; K.t += dt;
    if (K.anim === 'walk') { K.x += K.vx * dt; if (K.x < SLOTS.plan.x + 70 || K.x > SLOTS.plan.x + 134) { K.x = Math.max(SLOTS.plan.x + 70, Math.min(SLOTS.plan.x + 134, K.x)); K.t = K.dur; } }
    if (K.t < K.dur) return;
    // nästa sak att göra: mest beta, ibland stå och idissla, ibland gå en bit
    const r = Math.random(); K.t = 0;
    if (r < 0.55) { K.anim = 'eat'; K.dur = 2 * (1 + Math.floor(Math.random() * 2)); }
    else if (r < 0.75) { K.anim = 'idle'; K.dur = 3; }
    else {
      K.anim = 'walk'; K.dur = 1.5 + Math.random() * 2;
      const mitt = SLOTS.plan.x + 102; K.dir = K.x > mitt + 20 ? 2 : K.x < mitt - 20 ? 3 : (Math.random() < 0.5 ? 2 : 3);
      K.vx = K.dir === 3 ? 6 : -6;
    }
  }

  // ---------- mynten ----------
  // kassans mitt i världens bildpunkter (kassan är HTML ovanpå canvasen)
  V.malKassa = () => { const r = HUD.kassaRect(); if (!r) return null; return { x: V.cam.x + (r.left + r.width / 2) * V.dpr / V.k, y: V.cam.y + (r.top + r.height / 2) * V.dpr / V.k }; };
  // skarmar.js anropar puff(x, y, belopp, text) när kassaskåpet töms. Mynten flyger från byggnaden spelaren tryckte på,
  // eller från alla byggnader som tjänar pengar (kassaskåpsknappen). Kassan räknar upp när de landar.
  V.puff = (x, y, n, text) => {
    const S = V.S, nu = V.t;
    let fran = V.tap && nu - V.tap.t < 1 && INKOMST.includes(V.tap.hit) ? [V.tap.hit] : INKOMST.filter((k) => S?.buildings[k] > 0);
    if (!fran.length) fran = ['klubbhus'];
    const antal = Math.max(3, Math.min(14, Math.round(Math.log2(n + 1) * 1.3)));
    const kassa = S ? S.cash : 0;
    HUD.rakna(kassa - n, kassa);
    let kvar = n;
    for (let i = 0; i < antal; i++) {
      const k = fran[i % fran.length], s = SLOTS[k], a = bbox(`${k}:${S?.buildings[k] | 0}`, art('byggnad', k, S?.buildings[k] | 0));
      const belopp = i === antal - 1 ? kvar : Math.floor(n / antal); kvar -= belopp;
      V.coins.push({ x0: s.x + a.x + a.w / 2 + (Math.random() - 0.5) * 8, y0: s.y + a.y + 4, x: 0, y: 0, sx: (Math.random() - 0.5) * 14, t: -i * 0.06, belopp, sista: i === antal - 1, forsta: i === 0, text, f: i });
    }
    if (!HUD.kassaRect()) HUD.lapp(text);
  };
  // main.js: spelaren tryckte på något på ängen (mynten vet då vilken byggnad de ska komma från)
  V.tapped = (hit) => { V.tap = { hit, t: V.t }; HUD.trycktPa(hit); };
  // main.js: efter UI.refresh varje bildruta (kassans uppräkning och tipset om byggnaderna)
  V.hud = () => HUD.hud(V.skarmY(SLOTS.kiosk.y + 4));
  V.skarmY = (wy) => (wy - V.cam.y) * V.k / V.dpr;

  // vy i bildpunkter: vw × vh. Kameran hålls inom världen.
  V.clamp = (vw, vh) => {
    V.cam.x = vw >= WW ? (WW - vw) / 2 : Math.max(0, Math.min(WW - vw, V.cam.x));
    V.cam.y = vh >= WH ? (WH - vh) / 2 : Math.max(0, Math.min(WH - vh, V.cam.y));
  };
  V.center = (vw, vh, topPad, botPad) => { V.cam.x = (WW - vw) / 2; V.cam.y = SLOTS.plan.y + SLOTS.plan.h / 2 - (vh - botPad + topPad) / 2 - 10; V.clamp(vw, vh); };
  V.draw = (ctx, cw, ch, k, S) => {
    V.S = S; V.k = k; V.dpr = cw / Math.max(1, window.innerWidth);
    const vw = cw / k, vh = ch / k;
    V.clamp(vw, vh);
    const cx = Math.round(V.cam.x), cy = Math.round(V.cam.y);
    ctx.imageSmoothingEnabled = false;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#67a63e'; ctx.fillRect(0, 0, cw, ch);
    ctx.setTransform(k, 0, 0, k, -cx * k, -cy * k);
    // gräset i rutor om 64 (arenatemat p9: snö eller höstgräs; samma rutor med andra toner)
    const tema = valtTema();
    const b0 = V.shown || S.buildings, gang = Math.min(5, b0.klubbhus | 0);
    ctx.drawImage(temaBild(c('omr' + gang, () => art('omrade', -72, -40, WW + 144, WH + 80, STIGAR, gang)), tema, 'mark'), -72, -40);
    const b = V.shown || S.buildings;
    const draw = (key, slot, lvl, typ) => {
      const B = V.bygg.find((x) => x.typ === typ);
      if (B) { ritaBygge(ctx, slot, typ, B); return; }
      const im = c(`${typ}:${lvl}`, () => art('byggnad', typ, lvl));
      bild(ctx, im, slot);
    };
    // raden längst bak (s6): VIP-loge, museum med pokalerna i vitrinerna, storbildsskärm och spelarhotell
    for (const k of NYA) if (visaNy(S, k) || V.bygg.some((x) => x.typ === k)) {
      draw(k, SLOTS[k], b[k] | 0, k);
      if (k === 'museum' && (b.museum | 0) > 0 && !V.bygg.some((x) => x.typ === 'museum')) ritaVitriner(ctx, S, b.museum | 0);
    }
    // bakre raden
    draw('traning', SLOTS.traning, b.traning, 'traning');
    draw('parkering', SLOTS.parkering, b.parkering, 'parkering');
    draw('akademi', SLOTS.akademi, b.akademi, 'akademi');
    const tr = traningsPlats(S, b);
    if (tr && tr.var === 'traning') ritaTraning(ctx, S, tr);
    // läktare och plan
    draw('lang', SLOTS.lang, b.lang, 'lang');
    ctx.drawImage(c('kartplan' + pitchLvl(S), () => art('kartplan', pitchLvl(S))), SLOTS.plan.x, SLOTS.plan.y);
    draw('kortV', SLOTS.kortV, b.kort, 'kort');
    draw('kortH', SLOTS.kortH, b.kort, 'kort');
    // kon betar på ängen innan det finns någon läktare
    if (b.lang === 0 && b.kort === 0) ritaKo(ctx);
    if (tr && tr.var === 'plan') ritaTraning(ctx, S, tr);
    // strålkastarna
    const LB = V.bygg.find((x) => x.typ === 'ljus');
    if (b.ljus > 0 || LB) for (const [x, y] of LJUS) {
      const slot = { x: x - 6, y: y - 42, w: 12, h: 48 };
      if (LB) ritaBygge(ctx, slot, 'ljus', LB); else bild(ctx, c('ljus' + b.ljus, () => art('byggnad', 'ljus', b.ljus)), slot);
    }
    // främre raden
    draw('kiosk', SLOTS.kiosk, b.kiosk, 'kiosk');
    draw('klubbhus', SLOTS.klubbhus, b.klubbhus, 'klubbhus');
    draw('butik', SLOTS.butik, b.butik, 'butik');
    // pokalskåpet med markskugga
    const pk = SLOTS.pokal, typer = pokaler(S).map((x) => x.typ[0]);
    ctx.drawImage(skugga(26), pk.x - 1, pk.y + pk.h - 5);
    ctx.drawImage(skap(typer), pk.x, pk.y);
    // naturen (träden där de nya byggnaderna står, och busken bakom en hög långsidestribun, tas bort)
    for (const [typ, seed, x, y] of NATUR) {
      const [nw, nh] = NATUR_MATT[typ] || [16, 16];
      if (NYA.some((k) => visaNy(S, k) && krockar(x, y, nw, nh, SLOTS[k]))) continue;
      if ((b.lang | 0) >= 6 && krockar(x, y, nw, nh, { x: SLOTS.lang.x, y: SLOTS.lang.y - 16, w: SLOTS.lang.w, h: 16 })) continue;
      const im = c(`n:${typ}:${seed}`, () => art('natur', typ, seed)); ctx.drawImage(typ === 'staket' ? im : temaBild(im, tema, 'lov'), x, y);
    }
    // dammet från byggena
    for (const d of V.dust) { const r = Math.max(1, Math.round(d.r * (1 - d.t / d.liv) + 0.4)); ctx.drawImage(damm(r), Math.round(d.x) - r, Math.round(d.y) - r); }
    // mynt i luften
    // kvällsmatch: hela ängen i kvällsljus (mynten ovanpå), sedan snö eller löv över skärmen
    if (tema === 'kvall') { const kp = c('kartplan' + pitchLvl(S), () => art('kartplan', pitchLvl(S))); kvallSlojja(ctx, cx - 2, cy - 2, vw + 4, vh + 4, { x: SLOTS.plan.x + 1, y: SLOTS.plan.y + 1, w: kp.width - 2, h: kp.height - 2 }); }
    for (const f of V.coins) { if (f.t < 0) continue; ctx.drawImage(mynt(Math.floor(V.t * 12 + f.f)), Math.round(f.x) - 5, Math.round(f.y) - 5); }
    ctx.setTransform(k, 0, 0, k, 0, 0);
    partiklar(ctx, tema, V.t, vw, vh);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  };

  // en byggnad i sin ruta; bara raderna fran..till (byggnaden växer fram nerifrån), dy = studs
  function bild(ctx, im, slot, fran = 0, till = im.height, dy = 0) {
    const x = slot.x + Math.round((slot.w - im.width) / 2), y = slot.y + slot.h - im.height + dy;
    const sy = Math.max(0, Math.min(im.height, fran | 0)), h = Math.min(im.height, till | 0) - sy;
    if (h <= 0) return;
    if (slot.flip) { ctx.save(); ctx.translate(x + im.width, y); ctx.scale(-1, 1); ctx.drawImage(im, 0, sy, im.width, h, 0, sy, im.width, h); ctx.restore(); }
    else ctx.drawImage(im, 0, sy, im.width, h, x, y + sy, im.width, h);
  }
  // en byggnad under bygget: gamla nivån ovanför linjen, nya nivån växer upp nerifrån bakom ställningen
  function ritaBygge(ctx, slot, typ, B) {
    const p = (V.t - B.t0) / BYGG_T;
    const ny = c(`${typ}:${B.till}`, () => art('byggnad', typ, B.till)), gammal = c(`${typ}:${B.fran}`, () => art('byggnad', typ, B.fran));
    const a = bbox(`${typ}:${B.till}`, ny), o = bbox(`${typ}:${B.fran}`, gammal);
    const y0 = Math.min(a.y, o.y), y1 = Math.max(a.y + a.h, o.y + o.h), h = y1 - y0;
    const linje = y1 - (p < 0.16 ? 0 : Math.round(h * ease(Math.min(1, (p - 0.16) / 0.59))));   // rad i bilden
    if (B.fran > 0 || typ !== 'ljus') bild(ctx, gammal, slot, 0, linje);
    bild(ctx, ny, slot, linje, ny.height, p >= 0.75 && p < 0.8 ? -1 : 0);
    if (typ === 'ljus') return;                                  // strålkastarna växer utan ställning
    // ställningen: reser sig (0–0,16), står (till 0,75), tas ner uppifrån (0,75–1)
    const x0 = Math.min(a.x, o.x), x1 = Math.max(a.x + a.w, o.x + o.w);
    const sw = x1 - x0 + 4, sh = h + 2, st = stallning(sw, sh);
    const syns = p < 0.16 ? Math.round(sh * ease(p / 0.16)) : p < 0.75 ? sh : Math.round(sh * (1 - ease((p - 0.75) / 0.25)));
    if (syns <= 0) return;
    const sx = slot.flip ? slot.x + slot.w - x1 - 2 : slot.x + x0 - 2, sy = slot.y + y0 - 1;
    ctx.drawImage(st, 0, sh - syns, sw, syns, sx, sy + sh - syns, sw, syns);
  }

  // ---------- museets vitriner (s6): de senaste pokalerna ur pokalskåpet ----------
  function ritaVitriner(ctx, S, lvl) {
    const im = c(`museum:${lvl}`, () => art('byggnad', 'museum', lvl)), s = SLOTS.museum;
    const x0 = s.x + Math.round((s.w - im.width) / 2), y0 = s.y + s.h - im.height;
    const pk = pokaler(S).slice(-12).reverse(), vit = window.PFA?.vitriner?.(lvl) || [];
    vit.forEach((v, i) => { const p = pk[i]; if (!p) return; const m = minipokal(p.typ); ctx.drawImage(m, x0 + v.x + Math.floor((v.w - m.width) / 2), y0 + v.y + v.h - m.height + 1); });
  }

  // ---------- träningen ----------
  // var laget tränar: på träningsplanen (nivå 1–4) eller på stora planen (ingen träningsplan, eller hallen på nivå 5)
  function traningsPlats(S, b) {
    if (!S?.training) return null;
    const klar = Date.now() >= S.training.until;
    if (b.traning >= 1 && b.traning <= 4) {
      const s = SLOTS.traning;
      return { var: 'traning', k: S.training.k, klar, x0: s.x + 10, x1: s.x + 54, y0: s.y + 30, y1: s.y + 46, mal: { x: s.x + 32, y: s.y + 18, ax: 0, ay: 1 } };
    }
    const p = SLOTS.plan;
    return { var: 'plan', k: S.training.k, klar, x0: p.x + 22, x1: p.x + 66, y0: p.y + 24, y1: p.y + 80, mal: { x: p.x + 7, y: p.y + 50, ax: 1, ay: 0 } };
  }
  const riktning = (dx, dy) => (Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 3 : 2) : (dy > 0 ? 0 : 1));
  function ritaTraning(ctx, S, T) {
    const elva = (S.lineup || []).map((id) => S.squad.find((p) => p.id === id)).filter(Boolean);
    const ute = elva.filter((p) => p.pos !== 'GK'), gk = elva.find((p) => p.pos === 'GK') || ute[0];
    const kit = S.club.kit, gkKit = S.club.keeperKit || kit, t = V.t;
    const fig = [], bollar = [];
    const spelare = (p, x, y, anim, dir, f, keeper = false) => fig.push({ p, x, y, anim, dir, f, keeper });
    const W = T.x1 - T.x0, H = T.y1 - T.y0, mx = (T.x0 + T.x1) / 2, my = (T.y0 + T.y1) / 2;
    const stor = T.var === 'plan', par2 = stor ? 2 : 1;      // träningsplanen är liten: färre spelare där
    if (T.klar) {
      // träningen är klar: laget står på rad och jublar (hämta resultatet i Träning)
      const n = stor ? 4 : 3; ute.slice(0, n).forEach((p, i) => spelare(p, T.x0 + 4 + i * (W - 8) / (n - 1), T.y1 - 2, 'cheer', 0, Math.floor(t * 8 + i)));
    } else if (T.k === 'kondition') {
      // fyra springer varv runt planen
      const per = 2 * (W + H), v = 16, n = stor ? 4 : 3;
      ute.slice(0, n).forEach((p, i) => {
        const d = ((t * v + i * per / n) % per + per) % per;
        let x, y, dx = 0, dy = 0;
        if (d < W) { x = T.x0 + d; y = T.y1; dx = 1; } else if (d < W + H) { x = T.x1; y = T.y1 - (d - W); dy = -1; }
        else if (d < 2 * W + H) { x = T.x1 - (d - W - H); y = T.y0; dx = -1; } else { x = T.x0; y = T.y0 + (d - 2 * W - H); dy = 1; }
        spelare(p, x, y, 'run', riktning(dx, dy), Math.floor(t * 10 + i));
      });
    } else if (T.k === 'teknik') {
      // ett par (två på stora planen) passar fram och tillbaka
      for (let par = 0; par < par2; par++) {
        const y = par2 === 1 ? my + 4 : par ? T.y1 - 1 : T.y0 + Math.min(6, H / 3), a = ute[par * 2], bb = ute[par * 2 + 1]; if (!a || !bb) continue;
        const xa = T.x0 + 3, xb = T.x1 - 3, cyk = 1.4, u = ((t + par * 0.7) % cyk) / cyk, vem = Math.floor((t + par * 0.7) / cyk) % 2;
        const fran = vem ? xb : xa, till = vem ? xa : xb, rull = Math.min(1, u / 0.7);
        spelare(a, xa, y, vem === 0 && u < 0.2 ? 'kick' : 'idle', 3, vem === 0 && u < 0.2 ? Math.floor(u / 0.2 * 3) : Math.floor(t * 3));
        spelare(bb, xb, y, vem === 1 && u < 0.2 ? 'kick' : 'idle', 2, vem === 1 && u < 0.2 ? Math.floor(u / 0.2 * 3) : Math.floor(t * 3 + 1));
        bollar.push({ x: fran + (till - fran) * rull + (vem ? -5 : 5) * (1 - rull), y: y - 1, h: 0, f: Math.floor(t * 12) });
      }
    } else if (T.k === 'avslut' || T.k === 'malvakt') {
      // skytten springer fram och skjuter mot målet; vid målvaktsträning kastar sig keepern
      const M = T.mal, cyk = 2.2, n = Math.floor(t / cyk), u = (t % cyk) / cyk;
      const vem = ute[n % Math.min(3, ute.length)], ax = M.ax, ay = M.ay, side = (n % 2 ? 1 : -1);
      const start = { x: M.x + ax * 30 + ay * side * 8, y: M.y + ay * 30 + ax * side * 8 }, skott = { x: M.x + ax * 16, y: M.y + ay * 16 };
      if (T.var === 'traning') start.y = Math.min(start.y, T.y1);
      const kx = M.x + ax * 3, ky = M.y + ay * 6;
      if (u < 0.45) { const e = u / 0.45; spelare(vem, start.x + (skott.x - start.x) * e, start.y + (skott.y - start.y) * e, 'run', riktning(-ax, -ay), Math.floor(t * 10)); bollar.push({ x: start.x + (skott.x - start.x) * e - ax * 4, y: start.y + (skott.y - start.y) * e - ay * 4, h: 0, f: Math.floor(t * 12) }); }
      else {
        spelare(vem, skott.x, skott.y, u < 0.6 ? 'kick' : 'idle', riktning(-ax, -ay), u < 0.6 ? Math.floor((u - 0.45) / 0.15 * 3) : 0);
        const e = Math.min(1, (u - 0.5) / 0.25);
        if (u >= 0.5) { const sidX = T.k === 'malvakt' ? ay * side * 9 : ay * side * 5, sidY = ax * side * 6; bollar.push({ x: skott.x - ax * 4 + (M.x + sidX - skott.x + ax * 4) * e, y: skott.y - ay * 4 + (M.y + sidY - skott.y + ay * 4) * e, h: Math.round(Math.sin(e * Math.PI) * 5), f: Math.floor(t * 16) }); }
        else bollar.push({ x: skott.x - ax * 4, y: skott.y - ay * 4, h: 0, f: 0 });
      }
      // keepern i målet (vid avslut bara på stora planen och på träningsplanen med mål)
      if (gk && (T.k === 'malvakt' || T.var === 'plan' || (S.buildings.traning | 0) >= 2)) {
        const dyk = T.k === 'malvakt' && u > 0.55 && u < 0.85;
        spelare(gk, kx + (dyk ? ay * side * 4 : 0), ky + (dyk ? ax * side * 3 : 0), dyk ? 'dive' : 'idle', dyk ? (side > 0 ? 3 : 2) : riktning(ax, ay), dyk ? Math.min(2, Math.floor((u - 0.55) / 0.1)) : Math.floor(t * 3), true);
      }
      // nästa skytt väntar vid sidan om
      const nasta = ute[(n + 1) % Math.min(3, ute.length)];
      if (nasta && nasta !== vem) spelare(nasta, ay ? T.x0 + (side > 0 ? 1 : W - 1) : start.x + 8, ay ? T.y1 : (side > 0 ? T.y0 : T.y1), 'idle', riktning(-ax, -ay), Math.floor(t * 3));
    } else {
      // försvar: anfallaren dribblar i sidled, försvararen följer och glidtacklar ibland
      for (let par = 0; par < par2; par++) {
        const a = ute[par * 2], d = ute[par * 2 + 1]; if (!a || !d) continue;
        const y = par2 === 1 ? my + 4 : par ? T.y1 - 1 : T.y0 + Math.min(5, H / 3), cyk = 3, u = ((t + par * 1.3) % cyk) / cyk;
        const xa = mx + Math.sin((t + par) * 1.6) * (W / 2 - 6), riktA = Math.cos((t + par) * 1.6) > 0 ? 3 : 2;
        const tack = u > 0.75;
        spelare(a, xa, y, 'run', riktA, Math.floor(t * 10 + par));
        spelare(d, xa + (riktA === 3 ? -9 : 9) * (tack ? 0.4 : 1), y + 1, tack ? 'fall' : 'run', riktA, tack ? 0 : Math.floor(t * 10 + 2));
        bollar.push({ x: xa + (riktA === 3 ? 5 : -5) + (tack ? (riktA === 3 ? 6 : -6) * (u - 0.75) * 4 : 0), y: y - 1, h: 0, f: Math.floor(t * 12) });
      }
    }
    // skuggor, bollar och spelare i djupordning (fötterna längst ner ritas sist)
    const sk = skugga(10), bs = skugga(6);
    for (const F of fig) ctx.drawImage(sk, Math.round(F.x) - 5, Math.round(F.y) - 2);
    for (const B of bollar) ctx.drawImage(bs, Math.round(B.x) - 3, Math.round(B.y) - 1);
    const lista = [...fig.map((F) => ({ y: F.y, F })), ...bollar.map((B) => ({ y: B.y + 0.5, B }))].sort((p, q) => p.y - q.y);
    for (const o of lista) {
      if (o.F) { const F = o.F, im = art('spelare', F.keeper ? gkKit : kit, F.p.look, F.anim, F.dir, F.f, F.keeper); ctx.drawImage(im, Math.round(F.x) - 8, Math.round(F.y) - 20); }
      else { const B = o.B, bt = valdBoll(), im = bt === 'std' ? art('boll', B.f) : bollBild(B.f, bt); ctx.drawImage(im, Math.round(B.x) - 3, Math.round(B.y) - 5 - B.h); }
    }
  }

  function ritaKo(ctx) {
    const K = V.ko, D = window.DJUR; if (!D) return;
    const A = D.ANIM.ko[K.anim], f = Math.floor(K.t * A.fps) % A.frames;
    const bi = D.liten('ko', 'brun', K.anim, K.dir, f); if (!bi) return;
    const x = Math.round(K.x), y = SLOTS.plan.y + 80;
    ctx.drawImage(skugga(26), x - 13, y - 4);
    ctx.drawImage(bi.c, x - bi.ax, y - bi.ay);
  }

  // vad finns under punkten (världens bildpunkter)?
  V.hit = (wx, wy) => {
    const order = ['pokal', 'klubbhus', 'kiosk', 'butik', 'akademi', 'parkering', 'traning', 'lang', 'kortV', 'kortH', 'plan', ...NYA.filter((k) => visaNy(V.S, k))];
    for (const k of order) { const s = SLOTS[k]; if (wx >= s.x && wx < s.x + s.w && wy >= s.y && wy < s.y + s.h) return k === 'kortV' || k === 'kortH' ? 'kort' : k; }
    // den höga långsidestribunen (nivå 6–10) går att trycka på ända upp
    if ((V.S?.buildings.lang | 0) >= 6) { const s = SLOTS.lang; if (wx >= s.x && wx < s.x + s.w && wy >= s.y - 16 && wy < s.y) return 'lang'; }
    for (const [x, y] of LJUS) if (Math.abs(wx - x) < 8 && wy > y - 44 && wy < y + 6) return 'ljus';
    return null;
  };
  return V;
}
// planens nivå följer långsidestribunen och träningsplanen (ängen blir arena)
export const pitchLvl = (S) => Math.min(4, Math.floor((S.buildings.lang + S.buildings.traning) / 2));
