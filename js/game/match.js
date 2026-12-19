// MATCHMOTORN. 22 spelare simuleras på en plan i meter (68 × 105) med fast tidssteg. Samma seed + samma lag ger exakt
// samma match, oavsett om den spelas upp på skärmen (matchvy.js), i ×4 eller räknas fram direkt (playAll). Det som syns
// på planen är alltså samma händelser som ger resultatet.
//
// Lag 0 = hemmalaget? Nej: lag 0 är alltid «vårt» lag i vyn och anfaller UPPÅT (mot y = 0). Lag 1 anfaller nedåt.
// Matchen är DUR sekunder lång i normalfart (90 matchminuter), med halvtid efter halva tiden.
import { rng, clamp } from './rng.js';
import { slots, posFit } from './data.js';

export const W = 68, L = 105;
export const DT = 0.05;                 // 20 steg per matchsekund
export const DUR = 140;                 // sekunder i normalfart
const GOAL_HALF = 3.66;                 // halva målbredden (7,32 m)
const BOX_Y = 16.5, BOX_HALF = 20.16;

const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);
// fy = andel från eget mål (0–1), fx = andel från vänster sett i lagets anfallsriktning
const toWorld = (team, fx, fy) => (team === 0 ? { x: W * fx, y: L * (1 - fy) } : { x: W * (1 - fx), y: L * fy });
const goalY = (team) => (team === 0 ? 0 : L);           // målet laget anfaller mot
const ownGoalY = (team) => (team === 0 ? L : 0);
const progress = (team, y) => (team === 0 ? 1 - y / L : y / L);   // hur långt fram (0 = eget mål, 1 = motståndarnas)

// Ett lag in i matchen: { name, kit, keeperKit, players: [11 spelare i formationens ordning], bench: [...], formation, tactic }
// spelarobjekten är sparfilens spelare (att, def, pas, spd, gk, fit, form, id, pos, look)
export function createMatch(teamA, teamB, seed) {
  const r = rng(seed);
  const M = {
    seed, r, t: 0, half: 1, state: 'kickoff', stateT: 0, score: [0, 0], teams: [teamA, teamB],
    ball: { x: W / 2, y: L / 2, z: 0, vx: 0, vy: 0, vz: 0, owner: null, last: 0, lastP: null, kickCd: 0, pass: null, shot: null, spin: 0 },
    pl: [], events: [], stats: [{ shots: 0, onT: 0, poss: 0, corners: 0 }, { shots: 0, onT: 0, poss: 0, corners: 0 }],
    restart: null, kickTeam: 1, done: false, celebrate: null, subsLeft: [3, 3], lastScorer: null,
  };
  for (let ti = 0; ti < 2; ti++) setupTeam(M, ti);
  kickoffReset(M, 1, true);
  return M;
}

function effSkill(p, k) {
  const fitF = 0.7 + 0.3 * clamp(p.fit ?? 1, 0, 1);
  return clamp((p[k] + (p.form || 0) * 2.5) * fitF, 3, 99);
}
// förmågan för spelaren på sin plats i laget: fel plats (en mittfältare som back) drar ner allt (data.js posFit).
// Målvaktsförmågan räknas bara för keepern, och en utespelare i mål har sitt låga gk-värde ändå.
const sk = (s, k) => effSkill(s.p, k) * (k === 'gk' ? 1 : (s.fam ?? 1));
function setupTeam(M, ti) {
  const T = M.teams[ti], sl = slots(T.formation);
  T.tactic = T.tactic || 'bal';
  T.players.slice(0, 11).forEach((p, i) => {
    const s = sl[i], w = toWorld(ti, s.x, s.y);
    M.pl.push(mkSim(ti, i, p, s, w));
  });
}
function mkSim(ti, i, p, s, w) {
  return { team: ti, i, p, slot: s, fam: posFit(p.pos, s.pos), keeper: i === 0, x: w.x, y: w.y, vx: 0, vy: 0, dir: ti === 0 ? 1 : 0, anim: 'idle', at: 0,
    tackleCd: 0, decide: 0, beaten: 0, run: 0, rating: 6, goals: 0, assists: 0, tackles: 0, saves: 0, touches: 0 };
}
// spelarens toppfart (m/s)
const topSpeed = (s) => (3.9 + sk(s, 'spd') / 100 * 4.8) * (0.78 + 0.22 * clamp(s.p.fit ?? 1, 0, 1));

// ---------- händelser ----------
function ev(M, type, team, s, extra = {}) {
  const e = { t: M.t, min: minute(M), type, team, pid: s?.p?.id ?? null, name: s ? `${s.p.fn[0]}. ${s.p.ln}` : '', ...extra };
  M.events.push(e);
  return e;
}
export const minute = (M) => Math.min(90, Math.floor((M.t / DUR) * 90) + 1);

// ---------- avspark ----------
function kickoffReset(M, team, instant) {
  M.state = 'kickoff'; M.stateT = instant ? 0.6 : 2.2; M.kickTeam = team;
  const b = M.ball; b.x = W / 2; b.y = L / 2; b.z = 0; b.vx = b.vy = b.vz = 0; b.owner = null; b.pass = null; b.shot = null;
  for (const s of M.pl) {
    const sy = Math.min(s.slot.y * 0.85, 0.46);
    const w = toWorld(s.team, s.slot.x, sy);
    s.home = w;
    if (instant) { s.x = w.x; s.y = w.y; }
  }
  // avsparkaren: lagets främsta spelare till mittpunkten
  const fw = M.pl.filter((s) => s.team === team).sort((a, b) => b.slot.y - a.slot.y)[0];
  M.kicker = fw;
  if (instant) { fw.x = W / 2; fw.y = L / 2 + (team === 0 ? 0.8 : -0.8); }
}

// ---------- huvudsteget ----------
export function step(M) {
  if (M.done) return;
  const b = M.ball;
  M.stateT -= DT;
  if (M.state === 'kickoff') {
    // alla går till sina platser, avsparkaren till bollen
    for (const s of M.pl) {
      if (s === M.kicker) moveTo(s, W / 2, L / 2 + (s.team === 0 ? 0.8 : -0.8), 1);
      else moveTo(s, s.home.x, s.home.y, 0.9);
      anim(s);
    }
    if (M.stateT <= 0 && dist(M.kicker.x, M.kicker.y, W / 2, L / 2) < 2.5) { M.state = 'play'; give(M, M.kicker); M.kicker.decide = 0.15; }
    return;
  }
  if (M.state === 'goal') {
    for (const s of M.pl) { s.vx *= 0.8; s.vy *= 0.8; s.x += s.vx * DT; s.y += s.vy * DT;
      s.anim = s.team === M.celebrate ? 'cheer' : 'sad'; s.at += DT; }
    rollBall(M);
    if (M.stateT <= 0) kickoffReset(M, 1 - M.celebrate, false);
    return;
  }
  if (M.state === 'half') {
    // vyn visar halvtidsrutan och släpper pauseHalf när spelaren trycker «Andra halvlek»
    if (!M.pauseHalf) { M.half = 2; kickoffReset(M, 0, true); }
    return;
  }

  M.t += DT;
  // halvtid och slut
  if (M.half === 1 && M.t >= DUR / 2) { M.state = 'half'; M.stateT = 0.01; M.pauseHalf = true; ev(M, 'half', -1, null); return; }
  if (M.t >= DUR) { M.done = true; ev(M, 'end', -1, null); finish(M); return; }

  // trötthet
  for (const s of M.pl) {
    const sp = Math.hypot(s.vx, s.vy);
    s.p.fit = clamp((s.p.fit ?? 1) - DT * (0.0006 + sp * 0.00022), 0.15, 1);
    if (s.tackleCd > 0) s.tackleCd -= DT;
    if (s.beaten > 0) s.beaten -= DT;
  }
  if (b.kickCd > 0) b.kickCd -= DT;
  if (b.owner) M.stats[b.owner.team].poss += DT;

  if (M.state === 'restart') restartStep(M);
  else playStep(M);

  for (const s of M.pl) anim(s);
}

// spela till slut (för matcher man inte tittar på, och resten av en match man hoppar över)
export function playAll(M, opts = {}) {
  let guard = 0;
  while (!M.done && guard++ < 200000) {
    if (M.state === 'half' && M.pauseHalf) { M.pauseHalf = false; if (opts.onHalf) opts.onHalf(M); }
    step(M);
  }
  return M;
}

// ---------- spelet ----------
function playStep(M) {
  const b = M.ball;
  const own = b.owner;
  const attTeam = own ? own.team : (b.pass ? b.pass.team : b.last);
  for (const ti of [0, 1]) shape(M, ti, attTeam);

  if (own) ownerStep(M, own);
  // försvararna: närmaste pressar, näst närmaste täcker
  for (const ti of [0, 1]) {
    const mates = M.pl.filter((s) => s.team === ti && !s.keeper);
    if (own && own.team !== ti) {
      const sorted = mates.slice().sort((a, c) => dist(a.x, a.y, own.x, own.y) - dist(c.x, c.y, own.x, own.y));
      const pr = sorted[0];
      if (pr && pr.beaten <= 0) { pr.chase = true; moveTo(pr, own.x + own.vx * 0.25, own.y + own.vy * 0.25, 0.93); tryTackle(M, pr, own); }
      if (sorted[1]) { const gy = ownGoalY(ti); sorted[1].chase = true; moveTo(sorted[1], (own.x * 2 + W / 2) / 3, own.y + (gy - own.y) * 0.25, 0.85); }
    } else if (!own) {
      // lös boll: närmaste i varje lag springer dit (mottagaren av en passning går mot bollens bana)
      const target = predictBall(b, 0.35);
      const near = mates.slice().sort((a, c) => dist(a.x, a.y, target.x, target.y) - dist(c.x, c.y, target.x, target.y));
      const pass = b.pass;
      if (pass && pass.to && pass.to.team === ti) {
        // närmaste punkt på bollens bana framför bollen
        const sp = Math.hypot(b.vx, b.vy) || 1, ux = b.vx / sp, uy = b.vy / sp;
        const t = clamp((pass.to.x - b.x) * ux + (pass.to.y - b.y) * uy, 0.5, 30);
        pass.to.chase = true; moveTo(pass.to, b.x + ux * t, b.y + uy * t, 1);
        if (near[0] && near[0] !== pass.to) { near[0].chase = true; moveTo(near[0], target.x, target.y, 1); }
      }
      else if (near[0]) { near[0].chase = true; moveTo(near[0], target.x, target.y, 1); }
    }
  }
  // keepern
  for (const k of M.pl.filter((s) => s.keeper)) keeperStep(M, k);
  // alla som inte jagar går mot sin plats i laget
  for (const s of M.pl) {
    if (s === own || s.keeper) { s.chase = false; continue; }
    if (!s.chase) moveTo(s, s.tx, s.ty, s.team === attTeam ? 0.8 : 0.75);
    s.chase = false;
  }
  rollBall(M);
  if (!b.owner) tryControl(M);
  checkOut(M);
}

// lagets form: följer bollen i sidled och längs planen, högre upp när laget har bollen
function shape(M, ti, attTeam) {
  const b = M.ball, T = M.teams[ti];
  const prog = progress(ti, b.y);
  const tac = T.tactic === 'att' ? 0.07 : T.tactic === 'def' ? -0.07 : 0;
  const attacking = attTeam === ti;
  const bfx = ti === 0 ? b.x / W : 1 - b.x / W;
  for (const s of M.pl) {
    if (s.team !== ti || s.keeper) continue;
    const sl = s.slot;
    let fy = sl.y * 0.78 + prog * 0.4 - 0.08 + tac + (attacking ? 0.1 : -0.03);
    if (attacking && sl.pos === 'FW') fy += 0.06;
    fy = clamp(fy, 0.06, 0.93);
    // ingen springer förbi bollen bakåt i onödan: försvararna håller sig bakom bollen när laget försvarar
    if (!attacking && sl.pos === 'DF') fy = Math.min(fy, prog - 0.03);
    let fx = sl.x * 0.72 + bfx * 0.28;
    fx += Math.sin((M.t + s.i * 1.7) * 0.9) * 0.02;   // lite liv
    const w = toWorld(ti, clamp(fx, 0.04, 0.96), clamp(fy, 0.04, 0.95));
    s.tx = w.x; s.ty = w.y;
  }
}

function ownerStep(M, s) {
  const b = M.ball, T = M.teams[s.team];
  s.decide -= DT;
  const gy = goalY(s.team);
  // dribbla mot mål, lite mot mitten
  const tx = W / 2 + (s.x - W / 2) * 0.6 + Math.sin(M.t * 1.3 + s.i) * 4;
  moveTo(s, tx, gy, 0.9);
  s.x = clamp(s.x, 0.8, W - 0.8);
  b.x = clamp(s.x + (s.vx * 0.12), 0.4, W - 0.4); b.y = s.y + (s.vy * 0.12) + (s.team === 0 ? -0.5 : 0.5); b.z = 0; b.vx = s.vx; b.vy = s.vy;
  b.spin += Math.hypot(s.vx, s.vy) * DT;
  const opp = nearestOpp(M, s);
  const press = opp ? dist(opp.x, opp.y, s.x, s.y) : 99;
  const d = dist(s.x, s.y, W / 2, gy);
  // nära mål: skjut direkt i stället för att vänta på nästa beslut
  const close = !s.keeper && d < 17 && Math.abs(s.x - W / 2) < 16;
  if (s.decide > 0 && press > 1.6 && !(close && M.r() < 0.09)) return;
  const angle = Math.abs(s.x - W / 2) / Math.max(1, Math.abs(s.y - gy));
  const att = sk(s, 'att'), pas = sk(s, 'pas');
  const tacMul = T.tactic === 'att' ? 1.25 : T.tactic === 'def' ? 0.8 : 1;
  let pShoot = 0;
  if (!s.keeper && angle < 1.8) pShoot = (d < 14 ? 0.9 : d < 22 ? 0.62 : d < 30 ? 0.3 : d < 36 ? 0.08 : 0) * tacMul * (0.7 + att / 220);
  if (press < 2.2) pShoot *= 1.2;
  if (M.r() < pShoot) { shoot(M, s, d, press); return; }
  let pPass = s.keeper ? 1 : clamp(0.32 + pas / 300 + (press < 2.5 ? 0.3 : 0) - (d < 22 ? 0.15 : 0), 0.15, 0.95);
  if (!s.keeper && press > 6) pPass *= 0.45;   // fri yta framför: dribbla
  if (M.r() < pPass) { const ok = pass(M, s); if (ok) return; }
  s.decide = 0.18 + M.r() * 0.35;
}

function nearestOpp(M, s) {
  let best = null, bd = 1e9;
  for (const o of M.pl) if (o.team !== s.team) { const d = dist(o.x, o.y, s.x, s.y); if (d < bd) { bd = d; best = o; } }
  return best;
}
function openness(M, ti, x, y) {
  let bd = 99;
  for (const o of M.pl) if (o.team !== ti) bd = Math.min(bd, dist(o.x, o.y, x, y));
  return bd;
}

function pass(M, s) {
  const b = M.ball;
  const cands = M.pl.filter((o) => o.team === s.team && o !== s);
  let best = null, bs = -1e9;
  const sp = progress(s.team, s.y);
  for (const o of cands) {
    const d = dist(o.x, o.y, s.x, s.y);
    if (d < 4 || d > 38) continue;
    const fwd = progress(s.team, o.y) - sp;
    const open = Math.min(8, openness(M, s.team, o.x, o.y));
    // hur nära passningslinjen står motståndarna
    let lane = 9;
    for (const q of M.pl) if (q.team !== s.team) lane = Math.min(lane, segDist(q.x, q.y, s.x, s.y, o.x, o.y));
    const score = fwd * 80 + (fwd < 0 ? -12 : 0) + open * 2.4 + Math.min(lane, 6) * 3 - Math.abs(d - 14) * 0.4 + (o.keeper ? -30 : 0) + M.r() * 8;
    if (score > bs) { bs = score; best = o; }
  }
  if (!best) return false;
  const pas = sk(s, 'pas');
  const d = dist(best.x, best.y, s.x, s.y);
  const speed = clamp(8 + d * 0.42, 9, 21);
  const tt = d / speed;
  let tx = best.x + best.vx * tt * 0.8, ty = best.y + best.vy * tt * 0.8;
  const err = Math.pow((100 - pas) / 100, 1.4) * (1.6 + d * 0.11);
  tx += M.r.norm() * err; ty += M.r.norm() * err;
  kick(M, s, tx, ty, speed, d > 28 || (lane0(M, s, best) < 1.5 && d > 16) ? 2.5 + d * 0.06 : 0);
  b.pass = { from: s, to: best, team: s.team, t: M.t };
  s.decide = 0.4;
  return true;
}
function lane0(M, s, o) { let l = 9; for (const q of M.pl) if (q.team !== s.team) l = Math.min(l, segDist(q.x, q.y, s.x, s.y, o.x, o.y)); return l; }
function segDist(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy || 1;
  const t = clamp(((px - ax) * dx + (py - ay) * dy) / l2, 0, 1);
  return dist(px, py, ax + t * dx, ay + t * dy);
}

// skottet: utfallet bestäms när det skjuts (mål, räddning, utanför), och bollen och keepern spelar upp det
function shoot(M, s, d, press) {
  const gy = goalY(s.team), ti = s.team;
  const keeper = M.pl.find((k) => k.keeper && k.team !== ti);
  const att = sk(s, 'att'), gk = sk(keeper, 'gk');
  const angle = Math.abs(s.x - W / 2) / Math.max(1, Math.abs(s.y - gy));
  let q = clamp(1.36 - d / 30, 0.08, 0.95) * (0.3 + att / 110) * (press < 1.6 ? 0.72 : 1) * (1 - Math.min(0.5, angle * 0.25));
  // taktiken: Försvar täpper till (sämre skott emot), Anfall bjuder på mer åt båda hållen
  const myTac = M.teams[ti].tactic, thTac = M.teams[1 - ti].tactic;
  q *= (myTac === 'att' ? 1.08 : myTac === 'def' ? 0.92 : 1) * (thTac === 'def' ? 0.8 : thTac === 'att' ? 1.15 : 1);
  const onTarget = clamp(0.34 + q * 0.6, 0.25, 0.9);
  const isOn = M.r() < onTarget;
  let outcome;
  if (!isOn) outcome = 'miss';
  else {
    const pGoal = clamp(q * (1.9 - gk / 80), 0.06, 0.9);
    outcome = M.r() < pGoal ? 'goal' : 'save';
  }
  M.stats[ti].shots++; if (isOn) M.stats[ti].onT++;
  // var bollen ska: in i målet, mot keepern, eller utanför stolpen
  let tx;
  if (outcome === 'goal') tx = W / 2 + (M.r() < 0.5 ? -1 : 1) * (GOAL_HALF - 0.5 - M.r() * 1.6);
  else if (outcome === 'save') tx = W / 2 + M.r.norm() * 2.6;
  else tx = W / 2 + (M.r() < 0.5 ? -1 : 1) * (GOAL_HALF + 0.8 + M.r() * 5);
  const ty = gy + (ti === 0 ? -1.2 : 1.2);
  const lift = outcome === 'miss' && M.r() < 0.4 ? 3.2 : 1 + M.r() * 1.6;
  kick(M, s, tx, ty, 24 + att / 12, lift);
  M.ball.shot = { from: s, outcome, keeper, team: ti, saveAt: null, corner: outcome === 'save' && M.r() < 0.35 };
  ev(M, 'shot', ti, s, { outcome, q: Math.round(q * 100) / 100 });
  s.decide = 1;
}

function kick(M, s, tx, ty, speed, lift) {
  const b = M.ball, d = Math.max(0.1, dist(b.x, b.y, tx, ty));
  b.owner = null; b.vx = (tx - b.x) / d * speed; b.vy = (ty - b.y) / d * speed;
  b.vz = lift ? lift * 1.6 : 0; b.z = 0;
  b.last = s.team; b.lastP = s; b.kickCd = 0.22; b.kicker = s;
  s.anim = 'kick'; s.at = 0; s.kickT = 0.25;
  s.touches++;
}
function give(M, s) {
  const b = M.ball;
  if (b.pass && b.pass.to === s && b.pass.team === s.team) s.assistFrom = b.pass.from; else s.assistFrom = null;
  b.owner = s; b.pass = null; b.shot = null; b.last = s.team; b.lastP = s; b.vz = 0; b.z = 0;
  s.decide = 0.2 + M.r() * 0.4; s.touches++;
}

function predictBall(b, tt) { return { x: b.x + b.vx * tt, y: b.y + b.vy * tt }; }

function rollBall(M) {
  const b = M.ball;
  if (b.owner) return;
  b.px = b.x; b.py = b.y;
  b.x += b.vx * DT; b.y += b.vy * DT;
  if (b.z > 0 || b.vz > 0) { b.vz -= 9.8 * DT * 1.4; b.z += b.vz * DT; if (b.z <= 0) { b.z = 0; b.vz = Math.abs(b.vz) > 2 ? -b.vz * 0.35 : 0; } }
  // ett skott på väg bromsas inte (utfallet är redan bestämt), annars rullar bollen ut
  const fr = b.shot && !b.shot.done ? 1 : b.z > 0 ? 0.995 : 0.975;
  b.vx *= fr; b.vy *= fr;
  b.spin += Math.hypot(b.vx, b.vy) * DT;
  // skott: keepern räddar när bollen når honom
  const sh = b.shot;
  if (sh && sh.outcome === 'save' && !sh.done) {
    const k = sh.keeper;
    if (dist(b.x, b.y, k.x, k.y) < 1.6 || Math.abs(b.y - goalY(sh.team)) < 1.4) {
      sh.done = true; k.saves++; k.rating += 0.35; M.stats[sh.team].saveAt = M.t;
      ev(M, 'save', k.team, k);
      if (sh.corner) {
        // tippad till hörna
        b.vx = (b.x < W / 2 ? -1 : 1) * 8; b.vy = (sh.team === 0 ? -1 : 1) * 3; b.vz = 3; b.last = k.team; b.lastP = k;
        b.shot = null;
      } else { give(M, k); k.decide = 0.9; }
    }
  }
}

function tryControl(M) {
  const b = M.ball;
  if (b.kickCd > 0 || b.z > 1.6) return;
  const sp = Math.hypot(b.vx, b.vy);
  const sh = b.shot;
  if (sh && (sh.outcome === 'goal' || sh.outcome === 'miss') && !sh.done) return;   // skottet går där det ska
  // bollens väg under steget (en passning i 20 m/s flyttar en meter per steg)
  let best = null, bd = 1.15;
  const px = b.px ?? b.x, py = b.py ?? b.y;
  for (const s of M.pl) {
    const d = segDist(s.x, s.y, px, py, b.x, b.y);
    if (d < bd) { bd = d; best = s; }
  }
  if (!best) return;
  const intended = b.pass && b.pass.to === best;
  const mate = b.pass && b.pass.team === best.team;
  let p = intended ? 0.92 : mate ? 0.75 : clamp(0.1 + sk(best, 'def') / 380 - sp / 90, 0.04, 0.45);
  if (best.keeper && progress(best.team, b.y) < 0.18) p = 0.95;
  if (M.r() < p) {
    if (b.pass && b.pass.team !== best.team) { best.rating += 0.15; best.tackles++; ev(M, 'intercept', best.team, best); }
    give(M, best);
  }
}

function tryTackle(M, pr, own) {
  if (pr.tackleCd > 0) return;
  const d = dist(pr.x, pr.y, own.x, own.y);
  if (d > 1.35) return;
  pr.tackleCd = 0.6;
  const df = sk(pr, 'def'), at = (sk(own, 'att') + sk(own, 'spd')) / 2;
  const p = clamp(0.22 + (df - at) / 110 + (M.teams[pr.team].tactic === 'def' ? 0.05 : 0), 0.08, 0.6);
  if (M.r() < p) {
    pr.tackles++; pr.rating += 0.12;
    if (M.r() < 0.6) give(M, pr);
    else { const b = M.ball; b.owner = null; b.vx = (M.r() - 0.5) * 8; b.vy = (M.r() - 0.5) * 8; b.last = pr.team; b.lastP = pr; b.kickCd = 0.15; b.kicker = pr; pr.anim = 'fall'; pr.at = 0; pr.fallT = 0.5; }
    ev(M, 'tackle', pr.team, pr);
  } else { pr.beaten = 0.9; pr.tackleCd = 1.0; }
}

function keeperStep(M, k) {
  const b = M.ball, gy = ownGoalY(k.team);
  if (b.owner === k) { ownerStepKeeper(M, k); return; }
  const sh = b.shot;
  if (sh && sh.keeper === k && !sh.done) {
    // dyker mot bollens väg på mållinjen
    const tt = Math.abs((gy - b.y) / (b.vy || 1));
    const ex = clamp(b.x + b.vx * tt, W / 2 - GOAL_HALF - 1, W / 2 + GOAL_HALF + 1);
    const reach = sh.outcome === 'save' ? ex : k.x + (ex - k.x) * 0.55;
    moveTo(k, reach, gy + (k.team === 0 ? -1 : 1), 1.4);
    if (Math.abs(ex - k.x) > 1.2 && tt < 0.5) { k.anim = 'dive'; k.diveDir = ex < k.x ? 2 : 3; }
    return;
  }
  // står på linjen och följer bollen, går ut lite när bollen kommer nära
  const prog = progress(k.team, b.y);
  const out = prog < 0.25 ? 4 + (0.25 - prog) * 14 : 1.6;
  const tx = W / 2 + clamp((b.x - W / 2) * 0.22, -GOAL_HALF + 0.4, GOAL_HALF - 0.4);
  const ty = gy + (k.team === 0 ? -out : out);
  moveTo(k, tx, ty, 0.7);
  // lös boll nära målet: keepern tar den
  if (!b.owner && prog < 0.12 && Math.abs(b.x - W / 2) < BOX_HALF * 0.6) moveTo(k, b.x, b.y, 1);
}
function ownerStepKeeper(M, k) {
  const b = M.ball;
  k.vx *= 0.7; k.vy *= 0.7;
  b.x = k.x; b.y = k.y + (k.team === 0 ? -0.6 : 0.6);
  k.decide -= DT;
  if (k.decide > 0) return;
  pass(M, k) || (k.decide = 0.3);
}

function checkOut(M) {
  const b = M.ball;
  // mål?
  for (const ti of [0, 1]) {
    const gy = goalY(ti);
    const crossed = ti === 0 ? b.y < 0 : b.y > L;
    if (!crossed) continue;
    if (Math.abs(b.x - W / 2) < GOAL_HALF && b.z < 2.44) { goal(M, ti); return; }
    // utanför kortlinjen: hörna eller inspark
    const defender = 1 - ti;
    if (b.last === defender) corner(M, ti, b.x < W / 2 ? 0 : 1);
    else goalKick(M, defender);
    return;
  }
  // ägt bollen över mållinjen utan att skjuta (dribbling) → inspark
  if (b.x < 0 || b.x > W) throwIn(M, 1 - b.last, clamp(b.x, 0, W), clamp(b.y, 2, L - 2));
}

function goal(M, ti) {
  const b = M.ball, sh = b.shot;
  const scorer = sh?.from || b.lastP;
  M.score[ti]++;
  b.vx *= 0.2; b.vy *= 0.2; b.y = ti === 0 ? -1.2 : L + 1.2;
  b.owner = null; b.shot = null; b.pass = null;
  if (scorer && scorer.team === ti) {
    scorer.goals++; scorer.rating += 1;
    if (scorer.assistFrom && scorer.assistFrom.team === ti) { scorer.assistFrom.assists++; scorer.assistFrom.rating += 0.5; }
  }
  M.lastScorer = scorer;
  ev(M, 'goal', ti, scorer?.team === ti ? scorer : null, { score: M.score.slice(), assist: scorer?.assistFrom?.p?.id ?? null, own: scorer && scorer.team !== ti });
  M.state = 'goal'; M.stateT = 3.2; M.celebrate = ti;
}
function setRestart(M, team, x, y, kind) {
  const b = M.ball;
  b.owner = null; b.pass = null; b.shot = null; b.x = x; b.y = y; b.z = 0; b.vx = b.vy = b.vz = 0;
  M.state = 'restart';
  // tagaren: närmaste spelare i laget (keepern tar insparken)
  let taker;
  if (kind === 'goalkick') taker = M.pl.find((s) => s.keeper && s.team === team);
  else taker = M.pl.filter((s) => s.team === team && !s.keeper).sort((a, c) => dist(a.x, a.y, x, y) - dist(c.x, c.y, x, y))[0];
  M.restart = { team, x, y, kind, taker, wait: 0.5 };
}
function throwIn(M, team, x, y) { setRestart(M, team, x < W / 2 ? 0.5 : W - 0.5, y, 'throw'); }
function goalKick(M, team) { setRestart(M, team, W / 2 + (M.r() - 0.5) * 8, ownGoalY(team) + (team === 0 ? -5.5 : 5.5), 'goalkick'); }
function corner(M, team, side) {
  M.stats[team].corners++;
  ev(M, 'corner', team, null);
  setRestart(M, team, side ? W - 0.3 : 0.3, goalY(team) + (team === 0 ? 0.3 : -0.3), 'corner');
}
function restartStep(M) {
  const R = M.restart, b = M.ball;
  for (const ti of [0, 1]) shape(M, ti, R.team);
  // vid hörna: anfallarna går in i straffområdet
  for (const s of M.pl) {
    if (s === R.taker) { moveTo(s, R.x, R.y, 1); continue; }
    if (s.keeper) { keeperStep(M, s); continue; }
    if (R.kind === 'corner' && s.slot.pos !== 'GK') {
      const gy = goalY(R.team), into = s.team === R.team ? 7 + (s.i % 4) * 2.5 : 6 + (s.i % 4) * 2;
      const tx = W / 2 + ((s.i * 7) % 11 - 5) * 2.2;
      moveTo(s, tx, gy + (R.team === 0 ? into : -into), 0.85);
      continue;
    }
    moveTo(s, s.tx, s.ty, 0.8);
  }
  if (dist(R.taker.x, R.taker.y, R.x, R.y) < 1.2) {
    R.wait -= DT;
    if (R.wait <= 0) {
      M.state = 'play'; give(M, R.taker); b.x = R.x; b.y = R.y;
      if (R.kind === 'corner') {
        // inlägg mot en medspelare i straffområdet
        const box = M.pl.filter((s) => s.team === R.team && !s.keeper && Math.abs(s.y - goalY(R.team)) < 16).sort(() => M.r() - 0.5);
        const to = box[0];
        if (to) { kick(M, R.taker, to.x + M.r.norm() * 2, to.y + M.r.norm() * 2, 17, 6); b.pass = { from: R.taker, to, team: R.team, t: M.t, cross: true }; }
      } else R.taker.decide = 0.1;
      M.restart = null;
    }
  }
  rollBall(M);
}

// ---------- rörelse och animation ----------
function moveTo(s, tx, ty, eff) {
  const dx = tx - s.x, dy = ty - s.y, d = Math.hypot(dx, dy);
  let sp = topSpeed(s) * eff;
  if (d < 3) sp *= d / 3;   // saktar in vid målet
  const vx = d > 0.05 ? dx / d * sp : 0, vy = d > 0.05 ? dy / d * sp : 0;
  // acceleration
  s.vx += (vx - s.vx) * 0.22; s.vy += (vy - s.vy) * 0.22;
  s.x = clamp(s.x + s.vx * DT, -2, W + 2); s.y = clamp(s.y + s.vy * DT, -3, L + 3);
}
function anim(s) {
  s.at += DT;
  if (s.kickT > 0) { s.kickT -= DT; s.anim = 'kick'; return; }
  if (s.fallT > 0) { s.fallT -= DT; s.anim = 'fall'; return; }
  if (s.anim === 'dive' && s.at < 0.6) return;
  const sp = Math.hypot(s.vx, s.vy);
  s.anim = sp > 0.6 ? 'run' : 'idle';
  if (sp > 0.3) s.dir = Math.abs(s.vx) > Math.abs(s.vy) * 1.2 ? (s.vx < 0 ? 2 : 3) : (s.vy < 0 ? 1 : 0);
}

// ---------- slutet ----------
function finish(M) {
  const res = M.score[0] > M.score[1] ? 0 : M.score[0] < M.score[1] ? 1 : -1;
  for (const s of M.pl) {
    if (res === s.team) s.rating += 0.5; else if (res >= 0) s.rating -= 0.4;
    if (s.keeper) s.rating -= M.score[1 - s.team] * 0.3;
    s.rating = clamp(Math.round(s.rating * 10) / 10, 3, 10);
  }
  const tot = M.stats[0].poss + M.stats[1].poss || 1;
  M.stats[0].possPct = Math.round((M.stats[0].poss / tot) * 100);
  M.stats[1].possPct = 100 - M.stats[0].possPct;
}

// byte i halvtid eller mitt i matchen: spelaren på plats i ut, `np` in
export function substitute(M, team, i, np) {
  const s = M.pl.find((q) => q.team === team && q.i === i);
  if (!s || M.subsLeft[team] <= 0) return false;
  M.subsLeft[team]--;
  ev(M, 'sub', team, s, { inName: `${np.fn[0]}. ${np.ln}`, inId: np.id });
  s.p = np; s.fam = posFit(np.pos, s.slot.pos); s.rating = 6; s.goals = 0; s.assists = 0; s.tackles = 0; s.saves = 0;
  return true;
}
export const result = (M) => ({
  score: M.score.slice(), events: M.events, stats: M.stats,
  ratings: M.pl.map((s) => ({ team: s.team, id: s.p.id, rating: s.rating, goals: s.goals, assists: s.assists, fit: s.p.fit })),
});

// snabb uträkning för matcher mellan datorlag (ingen plan): Poisson på lagens styrka
export function quickResult(strA, strB, r) {
  const diff = (strA - strB) / 12;
  const la = clamp(1.35 + diff * 0.55, 0.25, 4), lb = clamp(1.2 - diff * 0.55, 0.2, 4);
  const pois = (l) => { let k = 0, p = Math.exp(-l), s = p; const u = r(); while (u > s && k < 9) { k++; p *= l / k; s += p; } return k; };
  return [pois(la), pois(lb)];
}
