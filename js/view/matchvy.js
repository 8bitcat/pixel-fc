// MATCHVYN: ritar matchen ur matchmotorn (js/game/match.js) på canvasen. Planen är 360 × 560 bildpunkter (5 per meter,
// spelytan börjar i 10, 17), kameran följer bollen, och allt ritas ×k (k = 2 × enhetens pixeltäthet, heltal).
// Vyn ändrar aldrig matchen – den kör bara step() i takt med klockan, så resultatet är detsamma som playAll().
import { art } from '../ui/gfx.js';
import { step, afterStep, awayKit, DT, W as PW, L as PL } from '../game/match.js';
import { bollBild, temaBild, kvallSlojja, partiklar } from './kosmetikart.js';   // p9: bollen och arenatemat (bara utseende)

const OX = 10, OY = 17, PPM = 5;                 // planens origo och bildpunkter per meter
const bx = (x) => OX + x * PPM, by = (y) => OY + y * PPM;
const sprCache = new Map();
function spr(key, fn) { let c = sprCache.get(key); if (!c) { c = fn(); sprCache.set(key, c); if (sprCache.size > 900) sprCache.delete(sprCache.keys().next().value); } return c; }

const FR = { idle: [2, 2], run: [4, 10], kick: [3, 12], cheer: [4, 8], sad: [2, 2], dive: [3, 8], fall: [2, 4], hold: [1, 1], throw: [2, 1], flyg: [4, 10], sitt: [2, 1.5], slide: [2, 6], kort: [1, 1], shout: [2, 3], klapp: [2, 5] };
const ONCE = new Set(['kick', 'dive', 'slide']);   // spelas en gång och stannar på sista rutan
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
function frameOf(s) {
  if (s.anim === 'throw') return s.throwF | 0;
  const [n, fps] = FR[s.anim] || FR.idle; return ONCE.has(s.anim) ? Math.min(n - 1, Math.floor(s.at * fps)) : Math.floor(s.at * fps) % n;
}
export { awayKit };   // dräktvalet ligger i matchmotorn (M.kits), så att rapporten vet vilken dräkt bortalaget bar

// opt: pitchLvl (planens nivå), onEvent, arena { lang, kort, ljus, fyll, folk, kit, home } (läktarna och publiken runt planen),
// intro (false = ingen kameraåkning vid avsparken), boll ('std', 'guld', 'lader', 'regnbage') och tema ('std', 'vinter',
// 'kvall', 'host') från Bollpaketet och Arenateman (p9). Utseendet ritas bara – matchen är densamma.
export function makeMatchView(M, opt = {}) {
  const kits = M.kits || [M.teams[0].kit, awayKit(M.teams[0].kit, M.teams[1].kit)];
  const gkKits = [M.teams[0].keeperKit, M.teams[1].keeperKit];
  const pitchLvl = opt.pitchLvl ?? 0;
  const AR = opt.arena || { lang: 0, kort: 0, ljus: 0, fyll: 0.5, folk: 60, kit: null, home: 0 };
  const MA = window.PFA?.MATCHARENA || { x: 0, y: 0, w: 360, h: 560 };
  const BOLL = opt.boll || 'std', TEMA = opt.tema || 'std';
  const V = {
    M, speed: 1, acc: 0, cam: { x: PW / 2, y: PL / 2 }, confetti: [], shake: 0, lastEv: 0, flash: null,
    onEvent: opt.onEvent || (() => {}), t: 0, bulge: null,
    // kameraåkningen in i matchen: från läktaren bakom det övre målet ner till mittcirkeln (matchen står still under tiden)
    intro: opt.intro === false || M.t > 0 ? 0 : 2.2,
    // tränaren vid vår sidlinje (bara synen)
    coach: { x: -2.4, y: PL / 2, anim: 'idle', at: 0, shoutT: 0 },
  };
  if (V.intro) V.cam.y = -11;
  function coachStep(dt) {
    const C = V.coach, b = M.ball;
    C.at += dt;
    const ty = Math.max(PL / 2 - 13, Math.min(PL / 2 + 13, b.y)), d = ty - C.y;
    let moving = false;
    if (Math.abs(d) > 1.5 && M.state === 'play') { C.y += Math.sign(d) * Math.min(Math.abs(d), 2.2 * dt); moving = true; }
    let a = moving ? 'run' : 'idle';
    if (M.done) a = M.score[0] > M.score[1] ? 'cheer' : 'klapp';
    else if (M.state === 'goal') a = M.celebrate === 0 ? 'cheer' : 'shout';
    else if (C.shoutT > 0) { C.shoutT -= dt; a = 'shout'; }
    else if (M.state === 'play' && b.owner && b.owner.team === 1 && b.y > PL * 0.62 && Math.floor(V.t * 0.7) % 3 === 0) { C.shoutT = 1.2; a = 'shout'; }
    if (a !== C.anim) { C.anim = a; C.at = 0; }
  }
  V.update = (dt) => {
    V.t += dt;
    if (V.intro > 0) V.intro = Math.max(0, V.intro - dt * Math.max(1, V.speed));
    else if (!M.done && !M.pauseHalf) {
      // efter ett avgörande ögonblick går skottet i slow motion en stund (s4)
      const nMo = M.moments?.length || 0;
      if (nMo > (V.nMo || 0)) { V.nMo = nMo; if (M.moments[nMo - 1].pick) V.slow = 1.3; }
      const slow = V.slow > 0 ? 0.35 : 1;
      if (V.slow > 0) V.slow -= dt;
      V.acc += dt * V.speed * slow;
      let n = 0;
      while (V.acc >= DT && n++ < 40) {
        V.acc -= DT;
        step(M);
        // matchen står still medan spelaren väljer i ett avgörande ögonblick
        if (M.pauseHalf || M.done || (M.state === 'moment' && !M.moment?.ready)) { V.acc = 0; break; }
      }
    } else if (M.done) afterStep(M, Math.min(0.1, dt));
    // nya händelser
    while (V.lastEv < M.events.length) {
      const e = M.events[V.lastEv++]; V.onEvent(e);
      if (e.type === 'goal') { V.goalFx(e.team); V.bulge = { x: M.ball.x, top: e.team === 0, t: 0 }; }
    }
    if (V.bulge && (V.bulge.t += dt) > 0.6) V.bulge = null;
    coachStep(Math.min(0.1, dt * (V.speed || 1)));
    // kameran: bollen (lite framför i anfallsriktningen). Vid skott och mål hela målet; vid hörna målet och straffområdet;
    // vid frispark i skottläge bollen, muren och målet; vid avspark mittcirkeln.
    const b = M.ball, lead = b.owner ? (b.owner.team === 0 ? -6 : 6) : 0, R = M.state === 'restart' ? M.restart : null;
    const sh = b.shot && !b.shot.done ? b.shot : null;
    let tx = b.x, ty = b.y + lead, fast = 2.6;
    if (V.intro > 0) { tx = PW / 2; ty = V.intro > 1.4 ? -11 : PL / 2; fast = 1.6; }
    else if (M.state === 'moment' && M.moment) { const gy = M.moment.mo.team === 0 ? 0 : PL; tx = PW / 2; ty = (b.y + gy * 2) / 3; fast = 3.5; }
    else if (sh || M.state === 'goal') { tx = PW / 2; ty = sh ? (sh.team === 0 ? 0 : PL) : (M.celebrate === 0 ? 0 : PL); fast = 4.5; }
    else if (R && R.kind === 'corner') { const gy = R.team === 0 ? 0 : PL; tx = PW / 2 + (R.x - PW / 2) * 0.5; ty = gy + (R.team === 0 ? 8 : -8); fast = 3.5; }
    else if (b.pass?.cross) { tx = PW / 2; ty = b.pass.team === 0 ? 8 : PL - 8; fast = 3.5; }
    else if (R && R.kind === 'freekick' && R.danger) { const gy = R.team === 0 ? 0 : PL; tx = (R.x + PW / 2) / 2; ty = (R.y + gy) / 2; fast = 3.2; }
    else if (R && R.kind === 'penalty') { tx = PW / 2; ty = R.team === 0 ? 5 : PL - 5; fast = 3.5; }
    else if (M.state === 'kickoff') { tx = PW / 2; ty = PL / 2; }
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
  // publiken jublar när hemmalaget gör mål och när det har vunnit
  const homeTeam = AR.home ?? 0;
  const cheering = () => (M.state === 'goal' && M.celebrate === homeTeam) || (M.done && M.score[homeTeam] > M.score[1 - homeTeam]);
  // ritar matchen i canvasen (k = canvaspixlar per bildpunkt)
  // topPad/botPad: hur mycket av skärmen (i bildpunkter) som täcks upptill och nedtill (klockan, knapparna)
  V.draw = (ctx, cw, ch, k, topPad = 0, botPad = 0) => {
    ctx.imageSmoothingEnabled = false;
    const vw = cw / k, vh = ch / k;
    const fr = cheering() ? Math.floor(V.t * 5) % 2 : 0;
    // arenan med läktare och publik (cachas i arena.js; inte här, eftersom publiken skiljer sig mellan matcherna)
    const world = art('matcharena', { niva: pitchLvl, lang: AR.lang, kort: AR.kort, ljus: AR.ljus, skarm: AR.skarm | 0, fyll: AR.fyll, folk: AR.folk, kit: AR.kit, frame: fr });
    // vinter och höst: marken runt planen får temats toner (planen själv är snöröjd och grön)
    const varld = TEMA === 'vinter' || TEMA === 'host' ? temaBild(world, TEMA, 'arena', { x: MA.x, y: MA.y, w: 360, h: 560 }) : world;
    // kameran i bildpunkter, inom arenan (planens origo är 0,0; arenan går MA.x/MA.y utanför)
    // kameran mitt i den fria ytan mellan klockan och knapparna
    const x0 = -MA.x, y0 = -MA.y, x1 = MA.w - MA.x, y1 = MA.h - MA.y;
    let cx = bx(V.cam.x) - vw / 2, cy = by(V.cam.y) - topPad - (vh - topPad - botPad) / 2;
    cx = vw >= MA.w ? x0 + (MA.w - vw) / 2 : Math.max(x0, Math.min(x1 - vw, cx));
    cy = vh - topPad - botPad >= MA.h ? y0 + (MA.h - vh + botPad - topPad) / 2 : Math.max(y0 - topPad, Math.min(y1 - vh + botPad, cy));
    if (V.shake > 0) { cx += (Math.random() - 0.5) * 3; cy += (Math.random() - 0.5) * 3; }
    cx = Math.round(cx); cy = Math.round(cy);
    ctx.fillStyle = '#4c8a36'; ctx.fillRect(0, 0, cw, ch);
    ctx.setTransform(k, 0, 0, k, -cx * k, -cy * k);
    ctx.drawImage(varld, x0, y0);
    // kvällsmatch: mörkt runt planen, planen i strålkastarljus (spelarna ritas ovanpå och syns tydligt)
    if (TEMA === 'kvall') kvallSlojja(ctx, cx - 2, cy - 2, vw + 4, vh + 4, { x: 0, y: 0, w: 360, h: 560 });
    // nätet buktar ut där bollen gick in (två steg, sedan tillbaka)
    if (V.bulge) {
      // bakväggen trycks ut i en båge: ruta 1 djupast, sedan tillbaka (nätets maskor i ytan, hel kant ytterst)
      const B = V.bulge, n = B.t < 0.18 ? 4 : B.t < 0.38 ? 3 : 2, X = Math.round(bx(B.x)), Y0 = B.top ? 3 : 554, sg = B.top ? -1 : 1;
      for (let i = -8; i <= 8; i++) {
        const h = Math.round(n * (1 - (i / 9) ** 2));
        for (let j = 0; j <= h; j++) {
          const kant = j === h, mask = (i & 1) === 0 || (j & 1) === 0;
          if (!kant && !mask) continue;
          ctx.fillStyle = kant ? '#fff8ec' : 'rgba(255,248,236,0.55)';
          ctx.fillRect(X + i, Y0 + sg * j, 1, 1);
        }
        if (h > 0) { ctx.fillStyle = 'rgba(30,26,20,0.18)'; ctx.fillRect(X + i + 1, Y0 + sg * (h + 1), 1, 1); }
      }
    }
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
      const x0l = a.x - nx * 1.2 + ux * 1.7, y0l = a.y - ny * 1.2 + uy * 1.7, len = el + 2.4;
      ctx.fillStyle = '#fff8ec';
      for (let q = 0; q <= len * PPM; q += 1) if (q % 3 !== 2) ctx.fillRect(Math.round(bx(x0l + nx * q / PPM)), Math.round(by(y0l + ny * q / PPM)), 1, 1);
    }
    const lying = (s) => s.anim === 'fall' || s.anim === 'dive' || s.anim === 'slide';
    const R = M.ref, C = V.coach;
    const ents = [...M.pl.map((s) => ({ s, y: s.y })), { ref: R, y: R.y }, ...M.walkers.map((w) => ({ w, y: w.y })), { coach: C, y: C.y },
      { frame: true, top: true, y: 0 }, { frame: true, top: false, y: PL }].sort((a, b) => a.y - b.y);
    // markskuggor: en liggande spelare får en lång skugga åt det håll kroppen ligger
    for (const e of ents) {
      if (e.frame) continue;
      const o = e.s || e.ref || e.w || e.coach, X = Math.round(bx(o.x)), Y = Math.round(by(o.y));
      if (e.s && lying(e.s)) { const dir = e.s.anim === 'dive' ? (e.s.diveDir ?? 3) : (e.s.dir === 2 ? 2 : 3); ctx.drawImage(wide, X - 9 + (dir === 2 ? -3 : 3), Y - 2); }
      else ctx.drawImage(shadow, X - 5, Y - 2);
    }
    // dribblingsringen under den som just gått förbi en motståndare
    const rf = Math.floor(V.t * 8) % 2;
    for (const s of M.pl) if (s.dribT > 0) ctx.drawImage(ringSprite(rf), Math.round(bx(s.x)) - 13, Math.round(by(s.y)) - 5);
    const b = M.ball;
    // bollens läge på skärmen: keepern håller den mot bröstet, inkastaren över huvudet
    const ow = b.owner, holdK = ow && ow.keeper && ow.anim === 'hold';
    const ballX = holdK ? ow.x : b.x, ballY = holdK ? ow.y + 0.02 : b.y, ballZ = holdK ? 1.5 : b.z;
    const bs = spr('sk6', () => art('skugga', 6));
    if (!holdK) ctx.drawImage(bs, Math.round(bx(b.x)) - 3, Math.round(by(b.y)) - 1);
    let ballDrawn = false;
    const drawBall = () => {
      const f = Math.floor((b.spin || 0) * 1.2) % 4;
      const bi = BOLL === 'std' ? spr('boll' + f, () => art('boll', f)) : bollBild(f, BOLL);
      ctx.drawImage(bi, Math.round(bx(ballX)) - 3, Math.round(by(ballY) - ballZ * PPM * 0.9) - 6);
    };
    const over = [];   // kort och kors ritas sist, ovanpå allt
    const MAL = window.PFA.MAL;
    for (const e of ents) {
      if (!ballDrawn && e.y > ballY) { drawBall(); ballDrawn = true; }
      if (e.frame) {
        // målramen: det övre målet ligger bakom spelarna framför det, det nedre framför spelarna bakom det
        // (samma plats som ramarna i planbilden, PFA.MAL, annars syns två ribbor)
        const im = spr(e.top ? 'mr1' : 'mr0', () => art('malram', e.top));
        ctx.drawImage(im, e.top ? MAL.upp.x : MAL.ner.x, e.top ? MAL.upp.y : MAL.ner.y);
        continue;
      }
      if (e.ref) {
        const fn = R.anim === 'kort' ? 0 : Math.floor(R.at * FR[R.anim][1]) % FR[R.anim][0];
        const X = Math.round(bx(R.x)), Y = Math.round(by(R.y));
        ctx.drawImage(spr(`dom:${R.anim}:${R.dir}:${fn}`, () => art('domare', R.anim, R.dir, fn)), X - 8, Y - 20);
        // kortet i den uppsträckta handen
        if (R.card && R.anim === 'kort') over.push([cardSprite(R.card), X + 2, Y - 29]);
        continue;
      }
      if (e.coach) {
        const [n, fps] = FR[C.anim] || FR.idle, fn = Math.floor(C.at * fps) % n;
        const X = Math.round(bx(C.x)), Y = Math.round(by(C.y));
        if (C.anim === 'run') ctx.drawImage(spr(`trs:${fn}`, () => art('tranare', 'idle', fn % 2)), X - 8, Y - 20 - (fn & 1));
        else ctx.drawImage(spr(`tr:${C.anim}:${fn}`, () => art('tranare', C.anim, fn)), X - 8, Y - 20);
        continue;
      }
      if (e.w) {
        // går (eller haltar) av planen; står still medan domaren visar kortet
        const w = e.w, kit = w.keeper ? gkKits[w.team] : kits[w.team];
        const an = w.moving ? 'run' : w.sad ? 'sad' : 'idle', f = w.moving ? Math.floor(w.at * (w.hurt ? 6 : 8)) % 4 : Math.floor(w.at * 2) % 2;
        const dir = w.moving ? (w.tx < w.x ? 2 : 3) : 0;
        const X = Math.round(bx(w.x)), Y = Math.round(by(w.y)) + (w.hurt && w.moving && (f & 1) ? 1 : 0);
        ctx.drawImage(spr(`${w.team}:${w.keeper ? 1 : 0}:${w.p.id}:${an}:${dir}:${f}`, () => art('spelare', kit, w.p.look, an, dir, f, w.keeper)), X - 8, Y - 20);
        if (w.card && w.at < 3) over.push([cardSprite(w.card), X - 3, Y - 31]);
        else if (w.hurt) over.push([crossSprite(), X - 3, Y - 30]);
        continue;
      }
      const s = e.s;
      const f = frameOf(s), dir = s.anim === 'dive' ? (s.diveDir ?? 3) : s.dir;
      const kit = s.keeper ? gkKits[s.team] : kits[s.team];
      const key = `${s.team}:${s.keeper ? 1 : 0}:${s.p.id}:${s.anim}:${dir}:${f}`;
      const img = spr(key, () => art('spelare', kit, s.p.look, s.anim, dir, f, s.keeper));
      const X = Math.round(bx(s.x)), Y = Math.round(by(s.y));
      ctx.drawImage(img, X - 8, Y - 20);
      // bollhållaren i vårt lag får en liten gul pil
      if (b.owner === s && s.team === 0) { ctx.fillStyle = '#f6d050'; const px = X, py = Y - 25 - (s.throwHold ? 6 : 0); ctx.fillRect(px - 2, py, 5, 1); ctx.fillRect(px - 1, py + 1, 3, 1); ctx.fillRect(px, py + 2, 1, 1); }
      if (s.cardT > 0) over.push([cardSprite(s.card), X - 3, Y - 31]);
      else if (s.injT > 0) over.push([crossSprite(), X - 3, Y - 30]);
    }
    if (!ballDrawn) drawBall();
    for (const [im, x, y] of over) ctx.drawImage(im, x, y);
    // konfetti (i skärmens bildpunkter, inte planens)
    ctx.setTransform(k, 0, 0, k, 0, 0);
    partiklar(ctx, TEMA, V.t, vw, vh);   // snö eller löv (arenatemat)
    for (const c of V.confetti) { const im = spr('kf' + c.f, () => art('konfetti', c.f)); ctx.drawImage(im, Math.round(c.x * vw / 220), Math.round(c.y)); }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  };
  return V;
}
