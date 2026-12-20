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
// små pixelsaker som ritas direkt (1 bildpunkt = en fillRect): dribblingsringen, kort och skadekors
function pixSprite(key, w, h, draw) { return spr(key, () => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); draw((px, py, col) => { x.fillStyle = col; x.fillRect(px, py, 1, 1); }); return c; }); }
// gul ring under den som dribblar (två rutor som blinkar), med mörkare kant nedtill
function ringSprite(f) {
  return pixSprite('ring' + f, 27, 11, (p) => {
    const rx = 12.5, ry = 4.2, cx = 13, cy = 5;
    for (let y = 0; y < 11; y++) for (let x = 0; x < 27; x++) {
      const d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;
      if (d <= 1.05 && d >= 0.42) p(x, y, y > cy + 1 ? '#c89a2a' : (f && (x + y) % 4 === 0 ? '#fff8ec' : '#f6d050'));
    }
    // två gnistor vid sidorna som blinkar
    const g = f ? [[1, 2], [25, 7]] : [[2, 7], [24, 2]];
    for (const [x, y] of g) { p(x, y, '#fff8ec'); p(x - 1, y, '#f6d050'); p(x + 1, y, '#f6d050'); p(x, y - 1, '#f6d050'); p(x, y + 1, '#f6d050'); }
  });
}
function cardSprite(c) {
  const fill = c === 'r' ? ['#e05a48', '#d84a3a', '#9a2a26'] : ['#fbe48a', '#f6d050', '#c89a2a'];
  return pixSprite('kort' + c, 7, 9, (p) => {
    for (let y = 0; y < 9; y++) for (let x = 0; x < 7; x++) {
      if (x === 0 || y === 0 || x === 6 || y === 8) p(x, y, '#2a1c1e');
      else p(x, y, x === 1 || y === 1 ? fill[0] : x === 5 || y === 7 ? fill[2] : fill[1]);
    }
  });
}
function crossSprite() {   // rött kors med gräddvit kant
  return pixSprite('kors', 7, 7, (p) => {
    for (let y = 0; y < 7; y++) for (let x = 0; x < 7; x++) {
      if ((x === 3 && y >= 1 && y <= 5) || (y === 3 && x >= 1 && x <= 5)) p(x, y, '#d84a3a');
      else if ((x >= 2 && x <= 4) || (y >= 2 && y <= 4)) p(x, y, '#fff8ec');
    }
  });
}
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
    // domaren och de utvisade finns bara i vyn: de påverkar inte matchen
    ref: { x: PW / 2 + 8, y: PL / 2 + 5, anim: 'idle', at: 0, dir: 0 }, refCard: null, leaving: [],
  };
  const dirOf = (vx, vy, d) => (Math.hypot(vx, vy) < 0.3 ? d : Math.abs(vx) > Math.abs(vy) * 1.2 ? (vx < 0 ? 2 : 3) : (vy < 0 ? 1 : 0));
  function refStep(dt) {
    const R = V.ref, b = M.ball, rs = M.restart;
    let tx, ty;
    if (V.refCard) { V.refCard.t -= dt; if (V.refCard.t <= 0) V.refCard = null; }
    if (M.state === 'restart' && rs && (rs.kind === 'freekick' || rs.kind === 'penalty')) { tx = rs.x + (rs.x < PW / 2 ? 6 : -6); ty = rs.y - 1.5; }   // vid sidan av bollen, inte framför
    else { tx = b.x + (b.x < PW / 2 ? 9 : -9); ty = b.y + 5; }
    tx = Math.max(1, Math.min(PW - 1, tx)); ty = Math.max(2, Math.min(PL - 2, ty));
    const dx = tx - R.x, dy = ty - R.y, d = Math.hypot(dx, dy), sp = V.refCard ? 0 : Math.min(d * 1.5, 6.5);
    const vx = d > 0.1 ? dx / d * sp : 0, vy = d > 0.1 ? dy / d * sp : 0;
    R.x += vx * dt; R.y += vy * dt; R.at += dt;
    R.anim = sp > 0.6 ? 'run' : 'idle'; R.dir = V.refCard ? 0 : dirOf(vx, vy, R.dir);
    // utvisade går av planen mot närmaste sidlinje
    for (const l of V.leaving) { const side = l.x < PW / 2 ? -3 : PW + 3; l.x += Math.sign(side - l.x) * 3.2 * dt; l.at += dt; l.t -= dt; }
    V.leaving = V.leaving.filter((l) => l.x > -2.5 && l.x < PW + 2.5);
  }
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
    while (V.lastEv < M.events.length) {
      const e = M.events[V.lastEv++]; V.onEvent(e);
      if (e.type === 'goal') V.goalFx(e.team);
      if (e.type === 'yellow' || e.type === 'red') V.refCard = { c: e.type === 'red' ? 'r' : 'y', t: 2.2 };
      if (e.type === 'red') { const s = M.off.find((q) => q.p.id === e.pid); if (s) V.leaving.push({ s, x: s.x, y: s.y, at: 0, t: 2.6 }); }
    }
    refStep(Math.min(0.1, dt * (V.speed || 1)));
    // kameran mot bollen (lite framför i anfallsriktningen), mjukt. Vid skott och mål mot målet, så att hela målet syns.
    const b = M.ball, lead = b.owner ? (b.owner.team === 0 ? -6 : 6) : 0;
    const sh = b.shot && !b.shot.done ? b.shot : null;
    const ty = sh ? (sh.team === 0 ? 0 : PL) : M.state === 'goal' ? (M.celebrate === 0 ? 0 : PL) : b.y + lead;
    const tx = sh || M.state === 'goal' ? PW / 2 : b.x;   // målet mitt i bild, fritt från resultatrutan i hörnet
    const fast = sh || M.state === 'goal' ? 4.5 : 2.6;
    V.cam.x += (tx - V.cam.x) * Math.min(1, dt * 3);
    V.cam.y += (ty - V.cam.y) * Math.min(1, dt * fast);
    for (const c of V.confetti) { c.vy += 60 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.life -= dt; }
    V.confetti = V.confetti.filter((c) => c.life > 0);
    if (V.shake > 0) V.shake -= dt;
  };
  V.goalFx = (team) => {
    if (team === 0) for (let i = 0; i < 60; i++) V.confetti.push({ x: Math.random() * 220, y: -10 - Math.random() * 40, vx: (Math.random() - 0.5) * 40, vy: 10 + Math.random() * 30, life: 2.5 + Math.random(), f: i % 6 });
    V.shake = 0.35;
  };
  // ritar matchen i canvasen (k = canvaspixlar per bildpunkt)
  // topPad/botPad: hur mycket av skärmen (i bildpunkter) som täcks upptill och nedtill (klockan, knapparna)
  V.draw = (ctx, cw, ch, k, topPad = 0, botPad = 0) => {
    ctx.imageSmoothingEnabled = false;
    const vw = cw / k, vh = ch / k;
    const plan = spr('plan:' + pitchLvl, () => art('plan', pitchLvl));
    // kameran i bildpunkter, inom planen
    // kameran mitt i den fria ytan mellan klockan och knapparna; planens kant får gå ända fram till dem
    let cx = bx(V.cam.x) - vw / 2, cy = by(V.cam.y) - topPad - (vh - topPad - botPad) / 2;
    cx = vw >= plan.width ? (plan.width - vw) / 2 : Math.max(0, Math.min(plan.width - vw, cx));
    cy = vh - topPad - botPad >= plan.height ? (plan.height - vh + botPad - topPad) / 2 : Math.max(-topPad, Math.min(plan.height - vh + botPad, cy));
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
    const shadow = spr('sk10', () => art('skugga', 10)), wide = spr('sk18', () => art('skugga', 18));
    // spray-linjen framför muren vid en frispark
    const rs = M.state === 'restart' ? M.restart : null;
    if (rs?.wall?.length) {
      const a = rs.wall[0], z = rs.wall[rs.wall.length - 1], ux = (rs.x - rs.wallPt.x) / 9.15, uy = (rs.y - rs.wallPt.y) / 9.15;
      const ex = (z.x - a.x) || 0.01, ey = (z.y - a.y) || 0.01, el = Math.hypot(ex, ey), nx = ex / el, ny = ey / el;
      const x0 = a.x - nx * 0.9 + ux * 0.7, y0 = a.y - ny * 0.9 + uy * 0.7, len = el + 1.8;
      ctx.fillStyle = 'rgba(255,248,236,0.85)';
      for (let k = 0; k <= len * PPM; k += 2) ctx.fillRect(Math.round(bx(x0 + nx * k / PPM)), Math.round(by(y0 + ny * k / PPM)), 1, 1);
    }
    const lying = (s) => s.anim === 'fall' || s.anim === 'dive';
    const ents = [...M.pl.map((s) => ({ s, y: s.y })), { ref: V.ref, y: V.ref.y }, ...V.leaving.map((l) => ({ l, y: l.y }))].sort((a, b) => a.y - b.y);
    // markskuggor: en liggande spelare får en lång skugga åt det håll kroppen ligger
    for (const e of ents) {
      const o = e.s || e.ref || e.l, X = Math.round(bx(o.x)), Y = Math.round(by(o.y));
      if (e.s && lying(e.s)) { const dir = e.s.anim === 'dive' ? (e.s.diveDir ?? 3) : (e.s.dir === 2 ? 2 : 3); ctx.drawImage(wide, X - 9 + (dir === 2 ? -3 : 3), Y - 2); }
      else ctx.drawImage(shadow, X - 5, Y - 2);
    }
    // dribblingsringen under den som just gått förbi en motståndare
    const rf = Math.floor(V.t * 8) % 2;
    for (const s of M.pl) if (s.dribT > 0) ctx.drawImage(ringSprite(rf), Math.round(bx(s.x)) - 13, Math.round(by(s.y)) - 5);
    const list = M.pl.slice().sort((a, b) => a.y - b.y);
    const b = M.ball;
    const bs = spr('sk6', () => art('skugga', 6));
    ctx.drawImage(bs, Math.round(bx(b.x)) - 3, Math.round(by(b.y)) - 1);
    let ballDrawn = false;
    const drawBall = () => {
      const f = Math.floor((b.spin || 0) * 1.2) % 4;
      const bi = spr('boll' + f, () => art('boll', f));
      ctx.drawImage(bi, Math.round(bx(b.x)) - 3, Math.round(by(b.y) - b.z * PPM * 0.9) - 6);
    };
    const over = [];   // kort och kors ritas sist, ovanpå allt
    for (const e of ents) {
      if (!ballDrawn && e.y > b.y) { drawBall(); ballDrawn = true; }
      if (e.ref) {
        const R = e.ref, f = Math.floor(R.at * FR[R.anim][1]) % FR[R.anim][0];
        ctx.drawImage(spr(`dom:${R.anim}:${R.dir}:${f}`, () => art('domare', R.anim, R.dir, f)), Math.round(bx(R.x)) - 8, Math.round(by(R.y)) - 20);
        if (V.refCard) over.push([cardSprite(V.refCard.c), Math.round(bx(R.x)) + 2, Math.round(by(R.y)) - 30]);
        continue;
      }
      const s = e.s || e.l.s, L = e.l;
      const anim = L ? 'run' : s.anim, f = L ? Math.floor(L.at * 10) % 4 : frameOf(s);
      const dir = L ? (L.x < PW / 2 ? 2 : 3) : s.anim === 'dive' ? (s.diveDir ?? 3) : s.dir;
      const kit = s.keeper ? gkKits[s.team] : kits[s.team];
      const key = `${s.team}:${s.keeper ? 1 : 0}:${s.p.id}:${anim}:${dir}:${f}`;
      const img = spr(key, () => art('spelare', kit, s.p.look, anim, dir, f, s.keeper));
      const X = Math.round(bx(L ? L.x : s.x)), Y = Math.round(by(L ? L.y : s.y));
      ctx.drawImage(img, X - 8, Y - 20);
      // bollhållaren i vårt lag får en liten gul pil
      if (!L && b.owner === s && s.team === 0) { ctx.fillStyle = '#f6d050'; const px = X, py = Y - 25; ctx.fillRect(px - 2, py, 5, 1); ctx.fillRect(px - 1, py + 1, 3, 1); ctx.fillRect(px, py + 2, 1, 1); }
      if (L ? L.t > 0 : s.cardT > 0) over.push([cardSprite(L ? 'r' : s.card), X - 3, Y - 31]);
      else if (!L && s.injT > 0) over.push([crossSprite(), X - 3, Y - 30]);
    }
    if (!ballDrawn) drawBall();
    for (const [im, x, y] of over) ctx.drawImage(im, x, y);
    // målramarna ovanpå
    const top = spr('mr1', () => art('malram', true)), bot = spr('mr0', () => art('malram', false));
    // samma plats som ramarna i planbilden (PFA.MAL), annars syns två ribbor
    const MAL = window.PFA.MAL;
    ctx.drawImage(top, MAL.upp.x, MAL.upp.y);
    ctx.drawImage(bot, MAL.ner.x, MAL.ner.y);
    // konfetti (i skärmens bildpunkter, inte planens)
    ctx.setTransform(k, 0, 0, k, 0, 0);
    for (const c of V.confetti) { const im = spr('kf' + c.f, () => art('konfetti', c.f)); ctx.drawImage(im, Math.round(c.x * vw / 220), Math.round(c.y)); }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  };
  return V;
}
