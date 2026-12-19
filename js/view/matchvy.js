// MATCHVYN: ritar matchen ur matchmotorn (js/game/match.js) på canvasen. Planen är 360 × 560 bildpunkter (5 per meter,
// spelytan börjar i 10, 17), kameran följer bollen, och allt ritas ×k (k = 2 × enhetens pixeltäthet, heltal).
// Vyn ändrar aldrig matchen – den kör bara step() i takt med klockan, så resultatet är detsamma som playAll().
import { art } from '../ui/gfx.js';
import { step, DT, W as PW, L as PL } from '../game/match.js';

const OX = 10, OY = 17, PPM = 5;                 // planens origo och bildpunkter per meter
const bx = (x) => OX + x * PPM, by = (y) => OY + y * PPM;
const sprCache = new Map();
function spr(key, fn) { let c = sprCache.get(key); if (!c) { c = fn(); sprCache.set(key, c); if (sprCache.size > 900) sprCache.delete(sprCache.keys().next().value); } return c; }

const FR = { idle: [2, 2], run: [4, 10], kick: [3, 12], cheer: [4, 8], sad: [2, 2], dive: [3, 8], fall: [2, 4] };
function frameOf(s) { const [n, fps] = FR[s.anim] || FR.idle; return s.anim === 'kick' || s.anim === 'dive' ? Math.min(n - 1, Math.floor(s.at * fps)) : Math.floor(s.at * fps) % n; }

// två dräkter som liknar varandra: bortalaget byter till sin andrafärg
function colorDist(a, b) { const d = (s) => [(a >> s) & 255, (b >> s) & 255]; let t = 0; for (const s of [16, 8, 0]) { const [x, y] = d(s); t += (x - y) ** 2; } return Math.sqrt(t); }
export function awayKit(home, away) {
  if (colorDist(home.shirt, away.shirt) > 110) return away;
  const alt = { ...away, shirt: away.shirt2, shirt2: away.shirt, shorts: away.shirt, socks: away.shirt2 };
  return colorDist(home.shirt, alt.shirt) > 110 ? alt : { shirt: 0xfff8ec, shirt2: away.shirt, shorts: away.shirt, socks: 0xfff8ec, pattern: 'sash' };
}

export function makeMatchView(M, opt = {}) {
  const kits = [M.teams[0].kit, awayKit(M.teams[0].kit, M.teams[1].kit)];
  const gkKits = [M.teams[0].keeperKit, M.teams[1].keeperKit];
  const pitchLvl = opt.pitchLvl ?? 0;
  const V = {
    M, speed: 1, acc: 0, cam: { x: PW / 2, y: PL / 2 }, confetti: [], shake: 0, lastEv: 0, flash: null,
    onEvent: opt.onEvent || (() => {}), t: 0,
  };
  V.update = (dt) => {
    V.t += dt;
    if (!M.done && !M.pauseHalf) {
      V.acc += dt * V.speed;
      let n = 0;
      while (V.acc >= DT && n++ < 40) {
        V.acc -= DT;
        step(M);
        if (M.pauseHalf || M.done) { V.acc = 0; break; }
      }
    }
    // nya händelser
    while (V.lastEv < M.events.length) { const e = M.events[V.lastEv++]; V.onEvent(e); if (e.type === 'goal') { V.goalFx(e.team); } }
    // kameran mot bollen (lite framför i anfallsriktningen), mjukt
    const b = M.ball, lead = b.owner ? (b.owner.team === 0 ? -6 : 6) : 0;
    V.cam.x += (b.x - V.cam.x) * Math.min(1, dt * 3);
    V.cam.y += (b.y + lead - V.cam.y) * Math.min(1, dt * 2.6);
    for (const c of V.confetti) { c.vy += 60 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.life -= dt; }
    V.confetti = V.confetti.filter((c) => c.life > 0);
    if (V.shake > 0) V.shake -= dt;
  };
  V.goalFx = (team) => {
    if (team === 0) for (let i = 0; i < 60; i++) V.confetti.push({ x: Math.random() * 220, y: -10 - Math.random() * 40, vx: (Math.random() - 0.5) * 40, vy: 10 + Math.random() * 30, life: 2.5 + Math.random(), f: i % 6 });
    V.shake = 0.35;
  };
  // ritar matchen i canvasen (k = canvaspixlar per bildpunkt)
  V.draw = (ctx, cw, ch, k, topPad = 0) => {
    ctx.imageSmoothingEnabled = false;
    const vw = cw / k, vh = ch / k;
    const plan = spr('plan:' + pitchLvl, () => art('plan', pitchLvl));
    // kameran i bildpunkter, inom planen
    let cx = bx(V.cam.x) - vw / 2, cy = by(V.cam.y) - vh / 2 - topPad / 2;
    cx = vw >= plan.width ? (plan.width - vw) / 2 : Math.max(0, Math.min(plan.width - vw, cx));
    cy = vh >= plan.height ? (plan.height - vh) / 2 : Math.max(-topPad, Math.min(plan.height - vh + 30, cy));
    if (V.shake > 0) { cx += (Math.random() - 0.5) * 3; cy += (Math.random() - 0.5) * 3; }
    cx = Math.round(cx); cy = Math.round(cy);
    ctx.fillStyle = '#4c8a36'; ctx.fillRect(0, 0, cw, ch);
    ctx.setTransform(k, 0, 0, k, -cx * k, -cy * k);
    ctx.drawImage(plan, 0, 0);
    // hörnflaggorna
    const fl = Math.floor(V.t * 3) % 2;
    const flag = spr('hf' + fl, () => art('hornflagga', fl));
    for (const [x, y] of [[OX, OY], [OX + PW * PPM, OY], [OX, OY + PL * PPM], [OX + PW * PPM, OY + PL * PPM]]) ctx.drawImage(flag, Math.round(x), Math.round(y) - 11);
    // skuggor, sedan spelarna efter y (de längre ner ritas ovanpå)
    const shadow = spr('sk10', () => art('skugga', 10));
    const list = M.pl.slice().sort((a, b) => a.y - b.y);
    for (const s of list) ctx.drawImage(shadow, Math.round(bx(s.x)) - 5, Math.round(by(s.y)) - 2);
    const b = M.ball;
    const bs = spr('sk6', () => art('skugga', 6));
    ctx.drawImage(bs, Math.round(bx(b.x)) - 3, Math.round(by(b.y)) - 1);
    let ballDrawn = false;
    const drawBall = () => {
      const f = Math.floor((b.spin || 0) * 1.2) % 4;
      const bi = spr('boll' + f, () => art('boll', f));
      ctx.drawImage(bi, Math.round(bx(b.x)) - 3, Math.round(by(b.y) - b.z * PPM * 0.9) - 6);
    };
    for (const s of list) {
      if (!ballDrawn && s.y > b.y) { drawBall(); ballDrawn = true; }
      const f = frameOf(s), dir = s.anim === 'dive' ? (s.diveDir ?? 3) : s.dir;
      const kit = s.keeper ? gkKits[s.team] : kits[s.team];
      const key = `${s.team}:${s.keeper ? 1 : 0}:${s.p.id}:${s.anim}:${dir}:${f}`;
      const img = spr(key, () => art('spelare', kit, s.p.look, s.anim, dir, f, s.keeper));
      ctx.drawImage(img, Math.round(bx(s.x)) - 8, Math.round(by(s.y)) - 20);
      // bollhållaren i vårt lag får en liten gul pil
      if (b.owner === s && s.team === 0) { ctx.fillStyle = '#f6d050'; const px = Math.round(bx(s.x)), py = Math.round(by(s.y)) - 25; ctx.fillRect(px - 2, py, 5, 1); ctx.fillRect(px - 1, py + 1, 3, 1); ctx.fillRect(px, py + 2, 1, 1); }
    }
    if (!ballDrawn) drawBall();
    // målramarna ovanpå
    const top = spr('mr1', () => art('malram', true)), bot = spr('mr0', () => art('malram', false));
    ctx.drawImage(top, Math.round(bx(PW / 2) - top.width / 2), OY - top.height + 2);
    ctx.drawImage(bot, Math.round(bx(PW / 2) - bot.width / 2), OY + PL * PPM - 2);
    // konfetti (i skärmens bildpunkter, inte planens)
    ctx.setTransform(k, 0, 0, k, 0, 0);
    for (const c of V.confetti) { const im = spr('kf' + c.f, () => art('konfetti', c.f)); ctx.drawImage(im, Math.round(c.x * vw / 220), Math.round(c.y)); }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  };
  return V;
}
