// MATCHMOTORN. 22 spelare simuleras på en plan i meter (68 × 105) med fast tidssteg. Samma seed + samma lag ger exakt
// samma match, oavsett om den spelas upp på skärmen (matchvy.js), i ×4 eller räknas fram direkt (playAll). Det som syns
// på planen är alltså samma händelser som ger resultatet.
//
// Lag 0 = hemmalaget? Nej: lag 0 är alltid «vårt» lag i vyn och anfaller UPPÅT (mot y = 0). Lag 1 anfaller nedåt.
// Matchen är DUR sekunder lång i normalfart (90 matchminuter), med halvtid efter halva tiden.
import { rng, clamp } from './rng.js';
import { slots, posFit, ovrAt } from './data.js';
// hypot, sin och pow ur detmath.js: samma bitar i alla JavaScript-motorer (servern i kompisligan och telefonen)
import { hypot, sin as dsin, pow as dpow } from './detmath.js';

export const W = 68, L = 105;
export const DT = 0.05;                 // 20 steg per matchsekund
export const DUR = 140;                 // sekunder i normalfart
const GOAL_HALF = 3.66;                 // halva målbredden (7,32 m)
const BOX_Y = 16.5, BOX_HALF = 20.16;

const dist = (ax, ay, bx, by) => hypot(ax - bx, ay - by);
// fy = andel från eget mål (0–1), fx = andel från vänster sett i lagets anfallsriktning
const toWorld = (team, fx, fy) => (team === 0 ? { x: W * fx, y: L * (1 - fy) } : { x: W * (1 - fx), y: L * fy });
const goalY = (team) => (team === 0 ? 0 : L);           // målet laget anfaller mot
const ownGoalY = (team) => (team === 0 ? L : 0);
const progress = (team, y) => (team === 0 ? 1 - y / L : y / L);   // hur långt fram (0 = eget mål, 1 = motståndarnas)

// Ett lag in i matchen: { name, kit, keeperKit, players: [11 spelare i formationens ordning], bench: [...], formation, tactic }
// spelarobjekten är sparfilens spelare (att, def, pas, spd, gk, fit, form, id, pos, look)
// opt.choose: val-callbacken för de avgörande ögonblicken (straff, frispark i skottläge, friläge), se «avgörande ögonblick»
// längre ner. Utan den spelas matchen exakt som förut.
export function createMatch(teamA, teamB, seed, opt = {}) {
  const r = rng(seed);
  const M = {
    seed, r, t: 0, half: 1, state: 'kickoff', stateT: 0, score: [0, 0], teams: [teamA, teamB],
    ball: { x: W / 2, y: L / 2, z: 0, vx: 0, vy: 0, vz: 0, owner: null, last: 0, lastP: null, kickCd: 0, pass: null, shot: null, spin: 0 },
    pl: [], off: [], events: [], stats: [0, 1].map(() => ({ shots: 0, onT: 0, poss: 0, corners: 0, fouls: 0, yellows: 0, reds: 0, throws: 0, dribbles: 0, drAtt: 0, fk: 0, passes: 0, passOk: 0, tkl: 0, tklOk: 0 })), an: {},
    cards: {}, injuries: [],
    restart: null, kickTeam: 1, done: false, celebrate: null, subsLeft: [3, 3], lastScorer: null,
    // bara för synen (påverkar aldrig slumpen eller resultatet): domaren, de som går av planen, målfirandet
    ref: { x: W / 2 + 8, y: L / 2 + 5, vx: 0, vy: 0, anim: 'idle', at: 0, dir: 0, card: null, cardT: 0, goCard: null },
    walkers: [], cel: null, post: null,
    choose: opt.choose || null, moment: null, moments: [],
  };
  // dräkterna som faktiskt bärs: bortalaget (lag 1) byter till reservdräkt när dräkterna liknar varandra
  M.kits = [teamA.kit, teamA.kit && teamB.kit ? awayKit(teamA.kit, teamB.kit) : teamB.kit];
  M.kit1 = M.kits[1]; M.kitAlt = M.kits[1] !== teamB.kit;
  for (let ti = 0; ti < 2; ti++) setupTeam(M, ti);
  kickoffReset(M, 1, true);
  return M;
}

// ---------- dräkterna ----------
// upplevd färg på avstånd: tröjans två färger blandade efter mönstret, avstånd med «redmean» (närmare ögat än rak RGB)
const rgb = (c) => [(c >> 16) & 255, (c >> 8) & 255, c & 255];
const SHARE2 = { plain: 0, stripes: 0.5, hoops: 0.5, halves: 0.5, kvartar: 0.5, tunna: 0.33, sash: 0.25, band: 0.2, mittrand: 0.2, v: 0.15, axlar: 0.2 };
function seen(k) { const a = rgb(k.shirt), b = rgb(k.shirt2 ?? k.shirt), w = SHARE2[k.pattern] ?? 0.3; return a.map((v, i) => v * (1 - w) + b[i] * w); }
function cdist(a, b) { const r = (a[0] + b[0]) / 2, d = a.map((v, i) => v - b[i]); return Math.sqrt((2 + r / 256) * d[0] * d[0] + 4 * d[1] * d[1] + (2 + (255 - r) / 256) * d[2] * d[2]); }
export function kitDist(a, b) { return Math.min(cdist(seen(a), seen(b)), cdist(rgb(a.shirt), rgb(b.shirt)) * 1.15); }
// bortalagets dräkt: den egna om den skiljer sig nog, annars den omvända, annars en reservfärg som syns mot hemmalaget
export function awayKit(home, away) {
  const LIM = 190;
  if (kitDist(home, away) > LIM) return away;
  const c2 = away.shirt2 ?? away.shirt;
  const cand = [
    { ...away, shirt: c2, shirt2: away.shirt, shorts: away.shirt, socks: c2 },
    { shirt: 0xfff8ec, shirt2: away.shirt, shorts: away.shirt, socks: 0xfff8ec, pattern: 'sash' },
    { shirt: 0x3d4a7a, shirt2: 0xfff8ec, shorts: 0xfff8ec, socks: 0x3d4a7a, pattern: 'axlar' },
    { shirt: 0xf6d050, shirt2: 0x3c3242, shorts: 0x3c3242, socks: 0xf6d050, pattern: 'band' },
    { shirt: 0xc23e3a, shirt2: 0xfff8ec, shorts: 0xfff8ec, socks: 0xc23e3a, pattern: 'plain' },
  ];
  let best = cand[0], bd = -1;
  for (const k of cand) { const d = kitDist(home, k); if (d > LIM) return k; if (d > bd) { bd = d; best = k; } }
  return best;
}

function effSkill(p, k) {
  const fitF = 0.7 + 0.3 * clamp(p.fit ?? 1, 0, 1);
  return clamp((p[k] + (p.form || 0) * 2.5) * fitF, 3, 99);
}
// förmågan för spelaren på sin plats i laget: fel plats (en mittfältare som back) drar ner allt (data.js posFit).
// Målvaktsförmågan räknas bara för keepern, och en utespelare i mål har sitt låga gk-värde ändå.
const sk = (s, k) => effSkill(s.p, k) * (k === 'gk' ? 1 : (s.fam ?? 1));
// tacklingar: Försiktig ger färre frisparkar och kort men vinner bollen mer sällan, Hård tvärtom.
// Kalibrerat mot riktig statistik (Premier League, Allsvenskan): cirka 3,5–4 gula och 0,1–0,2 röda kort per match.
// Frisparkarna är färre än de 20–25 i en riktig match, eftersom matchen här är 140 sekunder lång (beslut 19 dec).
export const TACKLE = {
  safe: { win: -0.05, foul: 0.45, card: 0.7 },
  norm: { win: 0, foul: 1, card: 1 },
  hard: { win: 0.06, foul: 1.9, card: 1.55 },
};
function setupTeam(M, ti) {
  const T = M.teams[ti], sl = slots(T.formation);
  T.tactic = T.tactic || 'bal';
  T.tackling = TACKLE[T.tackling] ? T.tackling : 'norm';
  T.err = T.err || 1;          // passningsfel: lägre serier slår fler felpass (fler inkast)
  T.used = new Set();          // spelare som bytts ut eller in (kan inte bytas in igen)
  T.players.slice(0, 11).forEach((p, i) => {
    const s = sl[i], w = toWorld(ti, s.x, s.y);
    M.pl.push(mkSim(ti, i, p, s, w));
  });
}
function mkSim(ti, i, p, s, w) {
  return { team: ti, i, p, slot: s, fam: posFit(p.pos, s.pos), keeper: i === 0, x: w.x, y: w.y, vx: 0, vy: 0, dir: ti === 0 ? 1 : 0, anim: 'idle', at: 0,
    tackleCd: 0, decide: 0, beaten: 0, run: 0, dribCd: 0, dribT: 0, burst: 0, cardT: 0, card: null, injT: 0, hurt: false, rating: 6, goals: 0, assists: 0, tackles: 0, saves: 0, touches: 0 };
}
// spelarens toppfart (m/s)
const topSpeed = (s) => (3.9 + sk(s, 'spd') / 100 * 4.8) * (0.78 + 0.22 * clamp(s.p.fit ?? 1, 0, 1)) * (s.burst > 0 ? 1.18 : 1) * (s.hurt ? 0.7 : 1);

// ---------- händelser ----------
// matchanalysen per spelare: passningar (pa/pk), tacklingar (ta/tk), finter (da/dk), skott (sa/so)
function an(M, s) { return M.an[s.p.id] || (M.an[s.p.id] = { team: s.team, pa: 0, pk: 0, ta: 0, tk: 0, da: 0, dk: 0, sa: 0, so: 0 }); }
function ev(M, type, team, s, extra = {}) {
  const e = { t: M.t, min: minute(M), type, team, pid: s?.p?.id ?? null, name: s ? `${s.p.fn[0]}. ${s.p.ln}` : '', ...extra };
  M.events.push(e);
  return e;
}
export const minute = (M) => Math.min(M.half === 1 ? 45 : 90, Math.floor((M.t / DUR) * 90) + 1);

// ---------- avspark ----------
function kickoffReset(M, team, instant) {
  M.state = 'kickoff'; M.stateT = instant ? 0.6 : 2.2; M.kickTeam = team; M.koWait = 0;
  const b = M.ball; b.x = W / 2; b.y = L / 2; b.z = 0; b.vx = b.vy = b.vz = 0; b.owner = null; b.pass = null; b.shot = null;
  M.restart = null;
  for (const s of M.pl) {
    s.throwHold = false; s.throwT = 0; s.slideT = 0; s.diveT = 0; s.holdT = 0; s.lieT = 0;
    // egen planhalva; laget som inte sparkar av står utanför mittcirkeln (9,15 m)
    const sy = Math.min(s.slot.y * 0.85, s.team === team ? 0.46 : 0.4);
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
  // ett avgörande ögonblick väntar på ett val: matchen står still tills answerMoment() har gett valet
  if (M.state === 'moment') { if (!M.moment || !M.moment.ready) return; resolveMoment(M); }
  const b = M.ball;
  M.stateT -= DT;
  if (M.state === 'kickoff') {
    // alla springer hem till sina platser på egen planhalva, avsparkaren till bollen
    M.koWait += DT;
    let ready = dist(M.kicker.x, M.kicker.y, W / 2, L / 2) < 2.5;
    for (const s of M.pl) {
      if (s === M.kicker) moveTo(s, W / 2, L / 2 + (s.team === 0 ? 0.8 : -0.8), 1.15);
      else {
        const far = dist(s.x, s.y, s.home.x, s.home.y);
        moveTo(s, s.home.x, s.home.y, far > 8 ? 1.25 : 0.9);
        // avspark först när alla är på rätt planhalva och nästan framme (efter 5 s räcker rätt planhalva)
        const ownHalf = s.team === 0 ? s.y > L / 2 + 0.3 : s.y < L / 2 - 0.3;
        if (!ownHalf || (far > 3.5 && M.koWait < 5)) ready = false;
      }
      anim(s);
    }
    // nödutgång (fastnat): ställ den som är kvar på fel sida på sin plats
    if (M.koWait > 12) { for (const s of M.pl) if (s !== M.kicker) { s.x = s.home.x; s.y = s.home.y; } ready = true; }
    if (M.stateT <= 0 && ready) { M.state = 'play'; give(M, M.kicker); M.kicker.decide = 0.15; }
    refStep(M); walkersStep(M);
    return;
  }
  if (M.state === 'goal') {
    celebrateStep(M);
    netBall(M);
    refStep(M); walkersStep(M);
    if (M.stateT <= 0) { M.cel = null; kickoffReset(M, 1 - M.celebrate, false); }
    return;
  }
  if (M.state === 'half') {
    // vyn visar halvtidsrutan och släpper pauseHalf när spelaren trycker «Andra halvlek»
    if (!M.pauseHalf) { M.half = 2; kickoffReset(M, 0, true); }
    return;
  }

  // domaren lägger till tid: klockan står still medan en frispark eller straff ställs upp
  const stopped = M.state === 'restart' && M.restart && (M.restart.kind === 'freekick' || M.restart.kind === 'penalty' || M.restart.kind === 'throw');
  if (!stopped) M.t += DT;
  // halvtid och slut: ett anfall eller skott som pågår får bli klart först (högst 7 sekunder till)
  const lim = M.half === 1 ? DUR / 2 : DUR;
  if (M.t >= lim && !(M.t < lim + 7 && busy(M))) {
    if (M.half === 1) { M.state = 'half'; M.stateT = 0.01; M.pauseHalf = true; M.walkers = []; ev(M, 'half', -1, null); return; }
    M.done = true; ev(M, 'end', -1, null); finish(M); return;
  }

  // trötthet
  for (const s of M.pl) {
    const sp = hypot(s.vx, s.vy);
    s.p.fit = clamp((s.p.fit ?? 1) - DT * (0.0006 + sp * 0.00022), 0.15, 1);
    if (s.tackleCd > 0) s.tackleCd -= DT;
    if (s.beaten > 0) s.beaten -= DT;
    if (s.dribCd > 0) s.dribCd -= DT;
    if (s.dribT > 0) s.dribT -= DT;
    if (s.burst > 0) s.burst -= DT;
    if (s.cardT > 0) s.cardT -= DT;
    if (s.injT > 0) s.injT -= DT;
    if (s.subPending && (s.subPending.t -= DT) <= 0) { const np = s.subPending.np; s.subPending = null; substitute(M, s.team, s.i, np, true); }
  }
  if (b.kickCd > 0) b.kickCd -= DT;
  if (b.owner) M.stats[b.owner.team].poss += DT;

  if (M.state === 'restart') restartStep(M);
  else playStep(M);

  for (const s of M.pl) anim(s);
  refStep(M); walkersStep(M);
}
// pågår något farligt just nu? (skott på väg, straff, hörna, farlig frispark, bollen på sista tredjedelen)
function busy(M) {
  const b = M.ball, R = M.restart;
  if (b.shot && !b.shot.done) return true;
  if (M.state === 'restart' && R && (R.kind === 'penalty' || R.kind === 'corner' || (R.kind === 'freekick' && R.danger))) return true;
  if (M.state !== 'play') return false;
  if (b.owner) return progress(b.owner.team, b.owner.y) > 0.7;
  const tm = b.pass ? b.pass.team : b.last;
  return progress(tm, b.y) > 0.72;
}

// spela till slut (för matcher man inte tittar på, och resten av en match man hoppar över)
export function playAll(M, opts = {}) {
  let guard = 0;
  M._all = true;   // ingen kan trycka här: ett WAIT från callbacken räknas som null (datorn, som förut)
  if (M.state === 'moment' && M.moment && !M.moment.ready) answerMoment(M, {});
  while (!M.done && guard++ < 200000) {
    if (M.state === 'half' && M.pauseHalf) { M.pauseHalf = false; if (opts.onHalf) opts.onHalf(M); }
    step(M);
  }
  M._all = false;
  return M;
}

// ---------- spelet ----------
function playStep(M) {
  const b = M.ball;
  let own = b.owner;
  const attTeam = own ? own.team : (b.pass ? b.pass.team : b.last);
  for (const ti of [0, 1]) shape(M, ti, attTeam);

  if (own) ownerStep(M, own);
  if (M.state !== 'play') return;   // domaren blåste (frispark)
  if (b.owner !== own) own = null;  // bollen är passad eller skjuten: ingen att tackla längre
  // försvararna: närmaste pressar, näst närmaste täcker
  for (const ti of [0, 1]) {
    const mates = M.pl.filter((s) => s.team === ti && !s.keeper);
    if (own && own.team !== ti) {
      const sorted = mates.slice().sort((a, c) => dist(a.x, a.y, own.x, own.y) - dist(c.x, c.y, own.x, own.y));
      const pr = sorted[0];
      if (pr && pr.beaten <= 0) { pr.chase = true; moveTo(pr, own.x + own.vx * 0.25, own.y + own.vy * 0.25, 0.93); tryTackle(M, pr, own); }
      if (M.state !== 'play') return;
      if (sorted[1]) { const gy = ownGoalY(ti); sorted[1].chase = true; moveTo(sorted[1], (own.x * 2 + W / 2) / 3, own.y + (gy - own.y) * 0.25, 0.85); }
    } else if (!own) {
      // lös boll: närmaste i varje lag springer dit (mottagaren av en passning går mot bollens bana)
      const target = predictBall(b, 0.35);
      const near = mates.slice().sort((a, c) => dist(a.x, a.y, target.x, target.y) - dist(c.x, c.y, target.x, target.y));
      const pass = b.pass;
      if (pass && pass.to && pass.to.team === ti) {
        // närmaste punkt på bollens bana framför bollen
        const sp = hypot(b.vx, b.vy) || 1, ux = b.vx / sp, uy = b.vy / sp;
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
    fx += dsin((M.t + s.i * 1.7) * 0.9) * 0.02;   // lite liv
    const w = toWorld(ti, clamp(fx, 0.04, 0.96), clamp(fy, 0.04, 0.95));
    s.tx = w.x; s.ty = w.y;
  }
}

function ownerStep(M, s) {
  const b = M.ball, T = M.teams[s.team];
  s.decide -= DT;
  const gy = goalY(s.team);
  // dribbla mot mål, lite mot mitten
  const tx = W / 2 + (s.x - W / 2) * 0.6 + dsin(M.t * 1.3 + s.i) * 4;
  moveTo(s, tx, gy, 0.9);
  s.x = clamp(s.x, 0.8, W - 0.8);
  b.x = clamp(s.x + (s.vx * 0.12), 0.4, W - 0.4); b.y = s.y + (s.vy * 0.12) + (s.team === 0 ? -0.5 : 0.5); b.z = 0; b.vx = s.vx; b.vy = s.vy;
  b.spin += hypot(s.vx, s.vy) * DT;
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
  if (M.r() < pShoot) { takeShot(M, s, d, press, null, oneOnOne(M, s, d) ? 'one' : null); return; }
  // pressad nära eget mål: rensa långt ut mot kanten (oftare i lägre serier, där tekniken är sämre)
  if (!s.keeper && press < 2.2 && progress(s.team, s.y) < 0.34 && M.r() < 0.8 * T.err * (1.35 - sk(s, 'pas') / 100)) { clear(M, s); return; }
  // en motståndare framför: försök dribbla förbi
  if (!s.keeper && opp && press < 3.2 && s.dribCd <= 0 && progress(s.team, s.y) > 0.28) {
    s.dribCd = 0.9;
    const pDrib = clamp(0.52 + (sk(s, 'att') + sk(s, 'spd') - 100) / 250, 0.14, 0.6) * (T.tactic === 'att' ? 1.2 : T.tactic === 'def' ? 0.85 : 1);
    if (M.r() < pDrib && takeOn(M, s, opp)) return;
  }
  let pPass = s.keeper ? 1 : clamp(0.32 + pas / 300 + (press < 2.5 ? 0.3 : 0) - (d < 22 ? 0.15 : 0), 0.15, 0.95);
  if (!s.keeper && press > 6) pPass *= 0.45;   // fri yta framför: dribbla
  if (M.r() < pPass) { const ok = pass(M, s); if (ok) return; }
  s.decide = 0.18 + M.r() * 0.35;
}
// dribblingen: anfallarens teknik och fart mot försvararens. Lyckas den står försvararen kvar och anfallaren rycker iväg.
function takeOn(M, s, opp) {
  if (opp.keeper || opp.beaten > 0) return false;
  const a = (sk(s, 'att') + sk(s, 'spd')) / 2, d = sk(opp, 'def');
  const ok = M.r() < clamp(0.5 + (a - d) / 110, 0.18, 0.82);
  M.stats[s.team].drAtt++; an(M, s).da++;
  if (ok) {
    an(M, s).dk++;
    opp.beaten = 1.2; opp.tackleCd = 1.1; s.burst = 0.7; s.dribT = 0.9; s.rating += 0.12;
    // ett snabbt sidosteg förbi försvararen
    const side = s.x < opp.x ? -1 : 1;
    s.vx += side * 3.2; s.vy += (s.team === 0 ? -1 : 1) * 1.5;
    M.stats[s.team].dribbles++;
    ev(M, 'dribble', s.team, s);
    return true;
  }
  // försvararen tar bollen, eller fäller anfallaren
  M.stats[opp.team].tkl++; an(M, opp).ta++;
  if (M.r() < 0.36 * TACKLE[M.teams[opp.team].tackling].foul) { foul(M, opp, s); return true; }
  M.stats[opp.team].tklOk++; an(M, opp).tk++;
  opp.tackles++; opp.rating += 0.1; give(M, opp); ev(M, 'tackle', opp.team, opp);
  return true;
}

function clear(M, s) {
  const side = s.x < W / 2 ? -1 : 1;
  const tx = W / 2 + side * (W / 2 + 2 + M.r() * 10), ty = s.y + (s.team === 0 ? -1 : 1) * (22 + M.r() * 22);
  kick(M, s, tx, ty, 20 + M.r() * 5, 6.5);
  M.ball.pass = null; s.decide = 0.4;
  ev(M, 'clear', s.team, s);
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

function pass(M, s, opt = {}) {
  const b = M.ball, thr = !!opt.throwIn;
  const cands = M.pl.filter((o) => o.team === s.team && o !== s && (!thr || (Math.abs(o.x - s.x) > 4 && !o.keeper)));
  let best = null, bs = -1e9;
  const sp = progress(s.team, s.y);
  for (const o of cands) {
    const d = dist(o.x, o.y, s.x, s.y);
    if (d < 4 || d > (thr ? 24 : 38)) continue;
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
  let speed = thr ? clamp(7 + d * 0.32, 8, 13) : clamp(8 + d * 0.42, 9, 21);
  const tt = d / speed;
  let tx = best.x + best.vx * tt * 0.8, ty = best.y + best.vy * tt * 0.8;
  const err = dpow((100 - pas) / 100, 1.4) * (1.6 + d * 0.11) * M.teams[s.team].err;
  tx += M.r.norm() * err; ty += M.r.norm() * err;
  // felpass: för hårt och snett ut mot kanten, så att bollen ofta går ut (inkast)
  const over = !s.keeper && M.r() < 0.12 * M.teams[s.team].err * (1.45 - pas / 100) && !thr;
  if (over) { ty += (ty - s.y) * 0.3; tx = W / 2 + Math.sign(best.x - W / 2 || 1) * (W / 2 + 1 + M.r() * 8); }
  if (over) speed *= 1.45;
  if (thr) tx = clamp(tx, 4, W - 4);   // inkastet går alltid in mot planen
  kick(M, s, tx, ty, speed, d > 28 || (lane0(M, s, best) < 1.5 && d > 16) ? 2.5 + d * 0.06 : 0);
  b.pass = { from: s, to: best, team: s.team, t: M.t };
  M.stats[s.team].passes++; an(M, s).pa++;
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
function shoot(M, s, d, press, fk = null) {
  const gy = goalY(s.team), ti = s.team;
  const keeper = M.pl.find((k) => k.keeper && k.team !== ti);
  const att = sk(s, 'att'), gk = sk(keeper, 'gk');
  const angle = Math.abs(s.x - W / 2) / Math.max(1, Math.abs(s.y - gy));
  let q = clamp(1.36 - d / 30, 0.08, 0.95) * (0.3 + att / 110) * (press < 1.6 ? 0.72 : 1) * (1 - Math.min(0.5, angle * 0.25));
  // taktiken: Försvar täpper till (sämre skott emot), Anfall bjuder på mer åt båda hållen
  const myTac = M.teams[ti].tactic, thTac = M.teams[1 - ti].tactic;
  q *= (myTac === 'att' ? 1.08 : myTac === 'def' ? 0.92 : 1) * (thTac === 'def' ? 0.8 : thTac === 'att' ? 1.15 : 1);
  if (fk?.pen) q = clamp(0.62 + att / 400, 0.6, 0.86);           // straff: cirka 3 av 4 blir mål
  else if (fk) q *= 0.82;                                          // frispark: muren och keepern står rätt
  // i muren?
  if (fk?.wall && M.r() < 0.24) {
    M.stats[ti].shots++; an(M, s).sa++;
    kick(M, s, fk.wall.x, fk.wall.y, 22, 1.2);
    M.ball.shot = { from: s, outcome: 'wall', keeper, team: ti, wallPt: fk.wall };
    ev(M, 'shot', ti, s, { outcome: 'wall', fk: true });
    s.decide = 1; return;
  }
  const onTarget = clamp(0.34 + q * 0.6, 0.25, 0.9);
  const isOn = M.r() < onTarget;
  let outcome;
  if (!isOn) outcome = 'miss';
  else {
    const pGoal = clamp(q * (1.9 - gk / 80), 0.06, 0.9);
    outcome = M.r() < pGoal ? 'goal' : 'save';
  }
  M.stats[ti].shots++; if (isOn) M.stats[ti].onT++;
  an(M, s).sa++; if (isOn) an(M, s).so++;
  // var bollen ska: in i målet, mot keepern, eller utanför stolpen
  let tx;
  if (outcome === 'goal') tx = W / 2 + (M.r() < 0.5 ? -1 : 1) * (GOAL_HALF - 0.5 - M.r() * 1.6);
  else if (outcome === 'save') tx = W / 2 + M.r.norm() * 2.6;
  else tx = W / 2 + (M.r() < 0.5 ? -1 : 1) * (GOAL_HALF + 0.8 + M.r() * 5);
  const ty = gy + (ti === 0 ? -1.2 : 1.2);
  const lift = outcome === 'miss' && M.r() < 0.4 ? 3.2 : 1 + M.r() * 1.6;
  kick(M, s, tx, ty, 24 + att / 12, lift);
  M.ball.shot = { from: s, outcome, keeper, team: ti, saveAt: null, corner: outcome === 'save' && M.r() < 0.35 };
  ev(M, 'shot', ti, s, { outcome, q: Math.round(q * 100) / 100, fk: !!fk, pen: !!fk?.pen });
  s.decide = 1;
}

// ---------- avgörande ögonblick (s4): straff, frispark i skottläge och friläge ----------
// Matchen frågar val-callbacken M.choose(mo, M) innan skottet. mo = { n, kind: 'pen'|'fk'|'one', team (laget som skjuter),
// shooter, keeper (spelar-id), shooterName, keeperName, d (meter till målet), x, y (bollen), t, min }.
// Callbacken svarar:
//   null/undefined → datorn skjuter som förut (exakt samma slump och samma match som utan callback)
//   ett val { x, y, dive } → skottet avgörs av valet: x = sikte i sidled −1…1 (−1 = stolpen mot planens vänsterkant, x = 0
//                            i världen), y = höjd 0…1 (1 = ribban), dive = keeperns kast −1 | 0 | 1 (samma håll).
//                            Det som saknas väljer datorn (bara x/y = skytten väljer, bara dive = keepern väljer, {} = datorn).
//   WAIT           → matchen står still (M.state = 'moment') tills answerMoment(M, val) ges; null där = datorn ({}).
// Ett val (direkt eller via WAIT) avgörs i början av nästa steg, så att en uppspelning med samma val ger samma match.
// Varje ögonblick sparas i M.moments ({ n, kind, team, pick, outcome, … }); `pick` är just det som ska svaras för att
// spela upp matchen igen: choose = (mo) => sparade[mo.n].pick.
export const WAIT = 'wait';
// friläge: bara keepern mellan skytten och målet, ingen motståndare nära
function oneOnOne(M, s, d) {
  if (s.keeper || d > 24) return false;
  const gy = goalY(s.team);
  if (Math.abs(s.x - W / 2) / Math.max(1, Math.abs(s.y - gy)) > 0.9) return false;
  const ps = progress(s.team, s.y);
  for (const o of M.pl) {
    if (o.team === s.team || o.keeper) continue;
    if (dist(o.x, o.y, s.x, s.y) < 3) return false;
    if (progress(s.team, o.y) > ps - 0.02 && Math.abs(o.x - s.x) < 6) return false;
  }
  return true;
}
function takeShot(M, s, d, press, fk, kind) {
  if (!kind || !M.choose) { shoot(M, s, d, press, fk); return; }
  const keeper = M.pl.find((k) => k.keeper && k.team !== s.team);
  const mo = { n: M.moments.length, kind, team: s.team, shooter: s.p.id, keeper: keeper?.p.id ?? null, shooterName: nm(s), keeperName: keeper ? nm(keeper) : '',
    d: Math.round(d * 10) / 10, x: M.ball.x, y: M.ball.y, t: M.t, min: minute(M) };
  let pick = null;
  try { pick = M.choose(mo, M); } catch { pick = null; }
  if (pick === WAIT && M._all) pick = null;
  if (pick == null) {
    // datorn som förut
    const n0 = M.events.length;
    shoot(M, s, d, press, fk);
    const e = M.events.slice(n0).find((q) => q.type === 'shot');
    M.moments.push({ n: mo.n, kind, team: s.team, t: mo.t, min: mo.min, shooter: mo.shooter, keeper: mo.keeper, pick: null, outcome: e?.outcome ?? '' });
    return;
  }
  // matchen stannar: valet avgörs i början av nästa steg (direkt eller när answerMoment kommer)
  M.moment = { mo, s, d, press, fk, kind, prev: M.state, ready: pick !== WAIT, pick: pick === WAIT ? null : pick };
  M.state = 'moment';
}
// vyn ger valet (null = tiden tog slut, datorn väljer)
export function answerMoment(M, pick) {
  const P = M.moment;
  if (!P || P.ready) return false;
  P.pick = pick && typeof pick === 'object' ? pick : {};
  P.ready = true;
  return true;
}
function resolveMoment(M) {
  const P = M.moment;
  M.moment = null; M.state = P.prev;
  const s = P.s;
  // skytten kan ha blivit utbytt eller utvisad medan matchen stod (ska inte hända, men då skjuter ingen)
  if (!M.pl.includes(s)) { M.moments.push({ n: P.mo.n, kind: P.kind, team: P.mo.team, t: P.mo.t, min: P.mo.min, shooter: P.mo.shooter, keeper: P.mo.keeper, pick: P.pick, outcome: '' }); return; }
  const b = M.ball;
  if (b.owner !== s) { b.owner = s; b.x = s.x; b.y = s.y + (s.team === 0 ? -0.5 : 0.5); }
  shootPick(M, P, P.pick);
}
const col3 = (x) => (x < -0.34 ? -1 : x > 0.34 ? 1 : 0);
// datorns val, för vyn när tiden tar slut eller för en server som vill välja som datorn (r = egen slump, rör inte matchens)
export function pickFor(mo, r = Math.random) {
  const u = r(), side = u < 0.44 ? -1 : u < 0.88 ? 1 : 0;
  return { x: side ? side * (0.45 + r() * 0.4) : (r() - 0.5) * 0.4, y: r() * 0.8, dive: [-1, 0, 1][Math.floor(r() * 3)] };
}
// skottet med val: siktet sprids efter skyttens förmåga och avståndet, keepern räddar efter hur rätt den kastade sig
// och sin förmåga mot skyttens. Hörnen är svåra att rädda men lätta att missa.
function shootPick(M, P, pick) {
  const s = P.s, ti = s.team, gy = goalY(ti), fk = P.fk, kind = P.kind, d = P.d;
  const keeper = M.pl.find((k) => k.keeper && k.team !== ti);
  const att = sk(s, 'att'), gk = keeper ? sk(keeper, 'gk') : 20;
  const hasAim = Number.isFinite(pick.x), hasDive = Number.isFinite(pick.dive);
  // siktet: spelarens tryck eller datorns (ett hörn oftast, ibland mitten)
  let ax, ay;
  if (hasAim) { ax = clamp(pick.x, -1.3, 1.3); ay = clamp(Number.isFinite(pick.y) ? pick.y : 0.3, 0, 1.3); }
  else { const u = M.r(); ax = u < 0.43 ? -(0.42 + M.r() * 0.38) : u < 0.86 ? 0.42 + M.r() * 0.38 : (M.r() - 0.5) * 0.4; ay = M.r() * 0.8; }
  // keepern: spelarens val, annars en gissning (en bra keeper läser skytten ibland, och på långt håll hinner den se skottet)
  const far = kind === 'pen' ? 0 : clamp((d - 11) / 25, 0, 0.7);
  let dv;
  if (hasDive) dv = clamp(Math.round(pick.dive), -1, 1);
  else if (M.r() < clamp((gk - 35) / 260, 0.02, 0.2) + far * 0.8) dv = col3(ax);
  else { const u = M.r(); dv = u < 0.42 ? -1 : u < 0.84 ? 1 : 0; }
  // spridningen: sämre skytt, längre avstånd och press ger större
  // (M.r.norm() har spridningen 1/3, därför × 3: ungefär normalfördelat, aldrig mer än 3 sigma)
  const base = kind === 'pen' ? 0.09 : kind === 'fk' ? 0.16 : 0.17, dF = kind === 'pen' ? 1 : clamp(d / 14, 0.85, 2);
  const sig = (base + (100 - att) / 100 * (kind === 'fk' ? 0.3 : 0.22)) * dF * (P.press < 1.6 ? 1.3 : 1);
  const lx = ax + M.r.norm() * 3 * sig, ly = Math.max(0, ay + M.r.norm() * 3 * sig * 0.7);
  let outcome;
  if (Math.abs(lx) > 1 || ly > 1) outcome = 'miss';
  else if (fk?.wall && ly < 0.55 && M.r() < (Math.abs(lx) < 0.5 ? 0.55 : ly < 0.3 ? 0.35 : 0.2)) outcome = 'wall';   // lågt skott: muren, mest mitt i
  else {
    const lc = col3(lx), edge = clamp((Math.abs(lx) - 0.55) / 0.45, 0, 1), high = ly > 0.65 ? 1 : 0;
    // längre skott: keepern hinner mer (far); friläge: keepern kommer ut och gör målet mindre (ut)
    const ut = kind === 'one' ? 0.14 : 0;
    let pSave;
    if (dv === lc) pSave = 0.5 + (gk - att) / 140 - edge * 0.28 - high * edge * 0.1 + far * 0.9 + ut;
    else if (dv === 0) pSave = 0.08 + gk / 700 + far * 0.8 - edge * 0.06 + ut;
    else if (lc === 0) pSave = (ly < 0.35 ? 0.16 : 0.05) + far * 0.7 + ut;
    else pSave = 0.02 + far * 0.55;
    outcome = M.r() < clamp(pSave, 0.02, 0.92) ? 'save' : 'goal';
  }
  M.stats[ti].shots++; an(M, s).sa++;
  const isOn = outcome === 'goal' || outcome === 'save';
  if (isOn) { M.stats[ti].onT++; an(M, s).so++; }
  const b = M.ball, speed = (kind === 'pen' ? 25 : 23) + att / 12;
  if (outcome === 'wall') {
    kick(M, s, fk.wall.x, fk.wall.y, 22, 1.2);
    M.ball.shot = { from: s, outcome: 'wall', keeper, team: ti, wallPt: fk.wall };
  } else {
    // målet ritas med −x åt planens vänster: lx −1…1 över målet, ly 0…1 upp till ribban
    const sgn = Math.sign(lx) || 1;
    const tx = Math.abs(lx) <= 1 ? W / 2 + lx * (GOAL_HALF - 0.35) : W / 2 + sgn * (GOAL_HALF + 0.5 + (Math.abs(lx) - 1) * 4);
    const zLine = outcome === 'miss' && Math.abs(lx) <= 1 ? 2.75 + (ly - 1) * 2 : Math.max(0.15, ly * 2.15);
    const tt = Math.max(0.15, Math.abs(gy - b.y) / speed), lift = (zLine + 0.5 * 13.72 * tt * tt) / tt / 1.6;
    kick(M, s, tx, gy + (ti === 0 ? -1.2 : 1.2), speed, lift);
    M.ball.shot = { from: s, outcome, keeper, team: ti, saveAt: null, corner: outcome === 'save' && M.r() < 0.35, diveX: W / 2 + dv * 2.5 };
  }
  M.moments.push({ n: P.mo.n, kind, team: ti, t: P.mo.t, min: P.mo.min, shooter: P.mo.shooter, keeper: P.mo.keeper, pick, aim: [Math.round(lx * 100) / 100, Math.round(ly * 100) / 100], dive: dv, outcome });
  ev(M, 'shot', ti, s, { outcome, fk: !!fk, pen: !!fk?.pen, moment: kind });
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
  if (b.pass && b.pass.team === s.team && b.pass.from !== s) { M.stats[s.team].passOk++; an(M, b.pass.from).pk++; }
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
  b.spin += hypot(b.vx, b.vy) * DT;
  // skott: keepern räddar när bollen når honom
  const sh = b.shot;
  if (sh && sh.outcome === 'wall' && !sh.done && dist(b.x, b.y, sh.wallPt.x, sh.wallPt.y) < 1.1) {
    sh.done = true; b.shot = null;
    b.vx = (M.r() - 0.5) * 9; b.vy = -b.vy * 0.3; b.vz = 2.2; b.last = 1 - sh.team; b.kickCd = 0.15;
    ev(M, 'wall', 1 - sh.team, null);
  }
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
  const sp = hypot(b.vx, b.vy);
  const sh = b.shot;
  if (sh && (sh.outcome === 'goal' || sh.outcome === 'miss' || sh.outcome === 'wall') && !sh.done) return;   // skottet går där det ska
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
  if (d > 2.1) return;
  pr.tackleCd = 0.6;
  M.stats[pr.team].tkl++; an(M, pr).ta++;
  // glidtackling med benet före (oftare med hårda tacklingar); bara synen, slumpen rörs inte
  const tkName = M.teams[pr.team].tackling, every = tkName === 'hard' ? 1 : tkName === 'safe' ? 3 : 2;
  if ((M.stats[pr.team].tkl + pr.i) % every === 0) { pr.slideT = 0.42; pr.at = 0; pr.dir = own.x < pr.x ? 2 : 3; }
  const df = sk(pr, 'def'), at = (sk(own, 'att') + sk(own, 'spd')) / 2, TK = TACKLE[M.teams[pr.team].tackling];
  // frispark: oftare när försvararen är sämre än anfallaren, och oftare med hårda tacklingar
  const inBox = Math.abs(own.y - ownGoalY(pr.team)) < BOX_Y && Math.abs(own.x - W / 2) < BOX_HALF;
  const booked = M.cards[pr.p.id] ? 0.35 : 1;   // en spelare med gult kort tacklar försiktigare
  const pf = 0.46 * booked * TK.foul * clamp(1 + (at - df) / 70, 0.6, 1.8) * (pr.p.fit < 0.5 ? 1.25 : 1) * (inBox ? 0.4 : 1);
  if (M.r() < pf) { foul(M, pr, own); return; }
  const p = clamp(0.22 + (df - at) / 110 + (M.teams[pr.team].tactic === 'def' ? 0.05 : 0) + TK.win, 0.08, 0.62);
  if (M.r() < p) {
    pr.tackles++; pr.rating += 0.12; M.stats[pr.team].tklOk++; an(M, pr).tk++;
    if (M.r() < 0.6) give(M, pr);
    else { const b = M.ball; b.owner = null; const edge = own.x < 14 ? -1 : own.x > W - 14 ? 1 : 0; b.vx = edge ? edge * (5 + M.r() * 5) : (M.r() - 0.5) * 8; b.vy = (M.r() - 0.5) * 8; b.last = pr.team; b.lastP = pr; b.kickCd = 0.15; b.kicker = pr; pr.anim = 'fall'; pr.at = 0; pr.fallT = 0.5; }
    ev(M, 'tackle', pr.team, pr);
  } else { pr.beaten = 0.9; pr.tackleCd = 1.0; }
}

// ---------- frisparkar, kort och skador ----------
const nm = (s) => `${s.p.fn[0]}. ${s.p.ln}`;
function foul(M, pr, own) {
  const ti = pr.team, TK = TACKLE[M.teams[ti].tackling];
  M.stats[ti].fouls++;
  pr.tackleCd = 1.4; pr.fallT = 0.45; pr.anim = 'fall'; pr.at = 0;
  own.fallT = 1.0; own.lieT = 1.0; own.anim = 'fall'; own.at = 0;
  ev(M, 'foul', ti, pr, { on: own.p.id, onName: nm(own), x: own.x, y: own.y });
  // kort: oftare nära eget mål (taktisk frispark) och med hårda tacklingar
  const danger = progress(ti, own.y) < 0.35 ? 1.3 : 1;
  const pRed = 0.006 * TK.card * danger, pYel = (M.cards[pr.p.id] ? 0.12 : 0.25) * TK.card * danger, rr = M.r();
  if (rr < pRed) sendOff(M, pr, false);
  else if (rr < pRed + pYel) {
    const n = (M.cards[pr.p.id] = (M.cards[pr.p.id] || 0) + 1);
    M.stats[ti].yellows++; pr.card = 'y'; pr.cardT = 2.4; pr.rating -= 0.3;
    ev(M, 'yellow', ti, pr, { n });
    if (n >= 2) sendOff(M, pr, true);
    else M.ref.goCard = { s: pr, c: 'y' };
  }
  // den som blev fälld kan bli skadad
  if (M.r() < 0.025 * TK.card) injure(M, own);
  // frispark, eller straff om det hände i straffområdet
  const gy = goalY(own.team);
  if (Math.abs(own.y - gy) < BOX_Y && Math.abs(own.x - W / 2) < BOX_HALF) penalty(M, own.team);
  else freeKick(M, own.team, own.x, own.y);
}
function sendOff(M, s, second) {
  const ti = s.team;
  M.stats[ti].reds++; s.card = 'r'; s.cardT = 2.6; s.rating = Math.min(s.rating, 4.5);
  ev(M, 'red', ti, s, { second });
  const i = M.pl.indexOf(s); if (i >= 0) M.pl.splice(i, 1);
  M.off.push(s);
  // domaren springer fram och visar kortet, sedan går spelaren av mot närmaste sidlinje
  M.ref.goCard = { s, c: 'r' };
  M.walkers.push({ s, p: s.p, team: ti, keeper: s.keeper, x: s.x, y: s.y, tx: s.x < W / 2 ? -2.8 : W + 2.8, speed: 2.1, at: 0, waitRef: true, card: 'r', sad: true });
  if (M.ball.owner === s) M.ball.owner = null;
  s.subPending = null;
}
function injure(M, s) {
  const ti = s.team;
  if (s.hurt || s.subPending) return;
  const games = 1 + Math.floor(M.r() * M.r() * 5);   // 1–5 matcher, oftast 1–2
  M.injuries.push({ team: ti, id: s.p.id, games });
  s.injT = 2.6; s.hurt = true; s.fallT = 2.4; s.lieT = 2.4; s.anim = 'fall'; s.at = 0;   // ligger kvar på marken
  ev(M, 'injury', ti, s, { games });
  // byte efter en stund om det finns byten kvar (den skadade haltar av, inbytaren springer in), annars spelar spelaren vidare haltande
  const np = M.subsLeft[ti] > 0 ? bestBench(M, ti, s.slot.pos) : null;
  if (np) s.subPending = { np, t: 2.4 };
}
function bestBench(M, ti, pos) {
  const T = M.teams[ti], on = new Set([...M.pl, ...M.off].map((q) => q.p.id));
  let best = null, bs = -1;
  for (const p of T.bench || []) { if (on.has(p.id) || T.used.has(p.id) || p.ban > 0 || p.inj > 0) continue; const v = ovrAt(p, pos) * (0.8 + 0.2 * (p.fit ?? 1)); if (v > bs) { bs = v; best = p; } }
  return best;
}
function freeKick(M, team, x, y) {
  M.stats[team].fk++;
  setRestart(M, team, clamp(x, 1, W - 1), clamp(y, 1, L - 1), 'freekick');
  ev(M, 'freekick', team, M.restart.taker, { danger: !!M.restart.danger });
}
function penalty(M, team) {
  M.stats[team].fk++;
  setRestart(M, team, W / 2, goalY(team) + (team === 0 ? 11 : -11), 'penalty');
  ev(M, 'penalty', team, M.restart.taker);
}
// muren: 2–4 försvarare 9,15 m från bollen, på linjen mellan bollen och målet
function setupWall(M, R) {
  const gx = W / 2, gy = goalY(R.team), d = dist(R.x, R.y, gx, gy);
  R.d = d; R.danger = d < 34 && Math.abs(R.x - gx) < 24;
  if (!R.danger) return;
  const n = d < 20 ? 4 : d < 26 ? 3 : 2, ux = (gx - R.x) / d, uy = (gy - R.y) / d;
  const c = { x: R.x + ux * 9.15, y: R.y + uy * 9.15 };
  const def = M.pl.filter((s) => s.team !== R.team && !s.keeper).sort((a, b) => dist(a.x, a.y, c.x, c.y) - dist(b.x, b.y, c.x, c.y)).slice(0, n);
  R.wall = def.map((s, k) => ({ s, x: c.x - uy * (k - (n - 1) / 2) * 1.35, y: c.y + ux * (k - (n - 1) / 2) * 1.35 }));   // axel mot axel, så att varje spelare syns
  R.wallPt = c;
}
const fkVal = (s) => sk(s, 'att') * 0.6 + sk(s, 'pas') * 0.4;

function keeperStep(M, k) {
  const b = M.ball, gy = ownGoalY(k.team);
  if (b.owner === k) { ownerStepKeeper(M, k); return; }
  const sh = b.shot;
  if (sh && sh.keeper === k && !sh.done) {
    // dyker mot bollens väg på mållinjen
    const tt = Math.abs((gy - b.y) / (b.vy || 1));
    const ex = clamp(b.x + b.vx * tt, W / 2 - GOAL_HALF - 1, W / 2 + GOAL_HALF + 1);
    // ett ögonblick med val: keepern kastar sig åt det valda hållet (sh.diveX), annars mot bollen
    const tgt = sh.diveX ?? ex;
    const reach = sh.outcome === 'save' ? ex : sh.diveX ?? k.x + (ex - k.x) * 0.55;
    moveTo(k, reach, gy + (k.team === 0 ? -1 : 1), 1.4);
    // kastar sig när bollen är nära och inte kommer rakt på (bildrutorna hålls i 0,8 s, se anim)
    if (!(k.diveT > 0) && Math.abs(tgt - k.x) > 0.6 && tt < 0.5) { k.diveT = 0.8; k.at = 0; k.anim = 'dive'; k.diveDir = tgt < k.x ? 2 : 3; k.vx += (tgt < k.x ? -1 : 1) * 3; }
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
  k.vx *= 0.7; k.vy *= 0.7; k.holdT = 0.12;   // håller bollen med båda armarna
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
  // bollen bromsar in i nätet och ligger kvar där (nätet buktar ut i vyn)
  b.x = clamp(b.x, W / 2 - GOAL_HALF + 0.35, W / 2 + GOAL_HALF - 0.35); b.y = ti === 0 ? -0.4 : L + 0.4;
  b.vx *= 0.15; b.vy = (ti === 0 ? -1 : 1) * 3.2; b.z = Math.min(b.z, 1.6); b.vz = 0;
  b.owner = null; b.shot = null; b.pass = null;
  M.net = { x: b.x, team: ti, t: M.t };
  if (scorer && scorer.team === ti) {
    scorer.goals++; scorer.rating += 1;
    if (scorer.assistFrom && scorer.assistFrom.team === ti) { scorer.assistFrom.assists++; scorer.assistFrom.rating += 0.5; }
  }
  M.lastScorer = scorer;
  ev(M, 'goal', ti, scorer?.team === ti ? scorer : null, { score: M.score.slice(), assist: scorer?.assistFrom?.p?.id ?? null, own: scorer && scorer.team !== ti });
  M.state = 'goal'; M.stateT = 4.4; M.celebrate = ti;
  // målfirandet: målskytten springer mot närmaste hörnflagga med armarna ute, två lagkamrater följer efter
  M.cel = null;
  if (scorer && scorer.team === ti && M.pl.includes(scorer)) {
    const gy = goalY(ti), mates = M.pl.filter((s) => s.team === ti && s !== scorer && !s.keeper).sort((a, c) => dist(a.x, a.y, scorer.x, scorer.y) - dist(c.x, c.y, scorer.x, scorer.y)).slice(0, 2);
    M.cel = { s: scorer, mates, cx: scorer.x < W / 2 ? 1.2 : W - 1.2, cy: gy + (ti === 0 ? 1.6 : -1.6) };
  }
  for (const s of M.pl) { s.at = 0; s.kickT = 0; s.slideT = 0; s.diveT = 0; s.holdT = 0; s.throwHold = false; }
}
// bollen i nätet: bromsar snabbt och stannar innan bakväggen
function netBall(M) {
  const b = M.ball, top = M.celebrate === 0;
  b.x += b.vx * DT; b.y += b.vy * DT; b.vx *= 0.8; b.vy *= 0.8;
  if (b.z > 0) { b.vz -= 9.8 * DT * 1.4; b.z = Math.max(0, b.z + b.vz * DT); }
  b.y = top ? clamp(b.y, -2.2, -0.3) : clamp(b.y, L + 0.3, L + 2.2);
  b.spin += hypot(b.vx, b.vy) * DT;
}
function celebrateStep(M) {
  const C = M.cel;
  for (const s of M.pl) {
    s.at += DT;
    if (C && s === C.s) {
      const d = dist(s.x, s.y, C.cx, C.cy);
      if (d > 1.2) { moveToFree(s, C.cx, C.cy, 1.05); s.anim = 'flyg'; s.dir = Math.abs(s.vx) > Math.abs(s.vy) * 1.2 ? (s.vx < 0 ? 2 : 3) : (s.vy < 0 ? 1 : 0); }
      else { s.vx *= 0.7; s.vy *= 0.7; s.anim = 'cheer'; }
      continue;
    }
    const k = C ? C.mates.indexOf(s) : -1;
    if (k >= 0) {
      // springer mot hörnflaggan och samlas runt målskytten
      const near = dist(C.s.x, C.s.y, C.cx, C.cy) < 6, bx0 = near ? C.cx : C.s.x, by0 = near ? C.cy : C.s.y;
      const tx = clamp(bx0 + (bx0 < W / 2 ? 1.5 : -1.5) * (k ? 1 : 0.4), 0.5, W - 0.5), ty = by0 + (M.celebrate === 0 ? 1 : -1) * (k ? 0.6 : 1.6);
      if (dist(s.x, s.y, tx, ty) > 1) { moveToFree(s, tx, ty, 1.25); s.anim = 'run'; s.dir = Math.abs(s.vx) > Math.abs(s.vy) * 1.2 ? (s.vx < 0 ? 2 : 3) : (s.vy < 0 ? 1 : 0); }
      else { s.vx *= 0.7; s.vy *= 0.7; s.anim = 'cheer'; }
      continue;
    }
    s.vx *= 0.8; s.vy *= 0.8; s.x += s.vx * DT; s.y += s.vy * DT;
    s.anim = s.team === M.celebrate ? 'cheer' : 'sad';
  }
}
// som moveTo, men för firandet och slutsignalen (ingen glidning eller fall)
function moveToFree(s, tx, ty, eff) { s.fallT = 0; s.slideT = 0; s.lieT = 0; moveTo(s, tx, ty, eff); }
function setRestart(M, team, x, y, kind) {
  const b = M.ball;
  b.owner = null; b.pass = null; b.shot = null; b.x = x; b.y = y; b.z = 0; b.vx = b.vy = b.vz = 0;
  M.state = 'restart';
  // tagaren: närmaste spelare i laget (keepern tar insparken)
  let taker;
  let mates = M.pl.filter((s) => s.team === team && !s.keeper && !s.hurt && !s.subPending);   // den skadade ligger kvar och tar inte frisparken
  if (!mates.length) mates = M.pl.filter((s) => s.team === team && !s.keeper);
  if (kind === 'goalkick') taker = M.pl.find((s) => s.keeper && s.team === team);
  else if (kind === 'penalty') taker = mates.slice().sort((a, c) => sk(c, 'att') - sk(a, 'att'))[0];
  else if (kind === 'freekick') { const near = mates.filter((s) => dist(s.x, s.y, x, y) < 26); taker = (near.length ? near : mates).slice().sort((a, c) => fkVal(c) - fkVal(a))[0]; }
  else taker = mates.slice().sort((a, c) => dist(a.x, a.y, x, y) - dist(c.x, c.y, x, y))[0];
  M.restart = { team, x, y, kind, taker, wait: kind === 'freekick' ? 1.5 : kind === 'penalty' ? 2.0 : kind === 'throw' ? 0.7 : 0.5, hold: 0 };
  if (kind === 'freekick') setupWall(M, M.restart);
}
function throwIn(M, team, x, y) { M.stats[team].throws++; ev(M, 'throw', team, null); setRestart(M, team, x < W / 2 ? 0.5 : W - 0.5, y, 'throw'); }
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
    if (s.keeper) {
      if (R.kind === 'penalty' && s.team !== R.team) moveTo(s, W / 2, ownGoalY(s.team) + (s.team === 0 ? -0.4 : 0.4), 1);
      else keeperStep(M, s);
      continue;
    }
    const w = R.wall && R.wall.find((q) => q.s === s);
    if (w) { moveTo(s, w.x, w.y, 1.15); continue; }
    if (R.kind === 'penalty') {
      const gy = goalY(R.team), into = BOX_Y + 2 + (s.i % 4) * 1.6;
      moveTo(s, W / 2 + ((s.i * 7) % 11 - 5) * 3, gy + (R.team === 0 ? into : -into), 0.9);
      continue;
    }
    if ((R.kind === 'corner' || (R.kind === 'freekick' && R.danger)) && s.slot.pos !== 'GK') {
      const gy = goalY(R.team), into = s.team === R.team ? 7 + (s.i % 4) * 2.5 : 6 + (s.i % 4) * 2;
      let tx = W / 2 + ((s.i * 7) % 11 - 5) * 2.2, ty = gy + (R.team === 0 ? into : -into);
      // ingen ställer sig i muren: den som skulle stå där går ett par meter närmare målet
      if (R.wall && R.wall.some((q) => dist(q.x, q.y, tx, ty) < 2.6)) ty += (gy - ty) > 0 ? 3 : -3;
      moveTo(s, tx, ty, 0.85);
      continue;
    }
    moveTo(s, s.tx, s.ty, 0.8);
  }
  // frispark i skottläge: muren ska stå på rad först; kort: domaren ska ha visat kortet först (högst 6 s)
  let ready = dist(R.taker.x, R.taker.y, R.x, R.y) < 1.2;
  R.hold += DT;
  if (ready && R.hold < 6) {
    if (R.wall && R.wall.some((q) => M.pl.includes(q.s) && dist(q.s.x, q.s.y, q.x, q.y) > 0.7)) ready = false;
    if (M.ref.goCard || M.ref.cardT > 0.2) ready = false;
  }
  if (ready) {
    R.wait -= DT;
    if (R.kind === 'throw') { R.taker.throwHold = true; b.x = R.taker.x; b.y = R.taker.y + 0.05; b.z = 4.6; }   // bollen över huvudet med båda händerna
    if (R.wait <= 0) {
      M.state = 'play'; give(M, R.taker); b.x = R.x; b.y = R.y;
      if (R.kind === 'penalty') takeShot(M, R.taker, 11, 99, { pen: true }, 'pen');
      else if (R.kind === 'freekick') {
        // skott på mål eller en passning: nära och rakt framför målet skjuter tagaren oftast
        const gy = goalY(R.team), d = dist(R.x, R.y, W / 2, gy), angle = Math.abs(R.x - W / 2) / Math.max(1, Math.abs(R.y - gy));
        const pS = R.danger && angle < 1.3 ? (d < 20 ? 0.72 : d < 25 ? 0.55 : d < 30 ? 0.32 : 0.12) * (0.75 + sk(R.taker, 'att') / 200) : 0;
        if (M.r() < pS) takeShot(M, R.taker, d, 99, { wall: R.wallPt }, 'fk');
        else if (!pass(M, R.taker)) R.taker.decide = 0.1;
      } else if (R.kind === 'throw') {
        R.taker.throwHold = false;
        if (pass(M, R.taker, { throwIn: true })) { b.z = 2.4; b.vz = Math.max(b.vz, 2.6); R.taker.kickT = 0; R.taker.throwT = 0.35; } else { R.taker.decide = 0.1; b.z = 0; }
      } else if (R.kind === 'corner') {
        // inlägg mot en medspelare i straffområdet
        const box = M.pl.filter((s) => s.team === R.team && !s.keeper && Math.abs(s.y - goalY(R.team)) < 16);
        // slumpa ordningen med Fisher–Yates (en sort med slumpad jämförelse drar olika många slumptal i olika motorer)
        for (let i = box.length - 1; i > 0; i--) { const j = Math.floor(M.r() * (i + 1)); [box[i], box[j]] = [box[j], box[i]]; }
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
  if (s.lieT > 0) {   // den som blev fälld ligger kvar i stället för att springa vidare
    s.vx *= 0.75; s.vy *= 0.75;
    s.x = clamp(s.x + s.vx * DT, -2, W + 2); s.y = clamp(s.y + s.vy * DT, -3, L + 3);
    return;
  }
  const dx = tx - s.x, dy = ty - s.y, d = hypot(dx, dy);
  let sp = topSpeed(s) * eff;
  if (d < 3) sp *= d / 3;   // saktar in vid målet
  const vx = d > 0.05 ? dx / d * sp : 0, vy = d > 0.05 ? dy / d * sp : 0;
  // acceleration
  s.vx += (vx - s.vx) * 0.22; s.vy += (vy - s.vy) * 0.22;
  s.x = clamp(s.x + s.vx * DT, -2, W + 2); s.y = clamp(s.y + s.vy * DT, -3, L + 3);
}
function anim(s) {
  s.at += DT;
  // alla tider räknas ner varje steg, sedan väljs bilden i tur och ordning
  const dive = s.diveT > 0, thr = s.throwT > 0, kick = s.kickT > 0, slide = s.slideT > 0, fall = s.fallT > 0, hold = s.holdT > 0;
  for (const k of ['diveT', 'throwT', 'kickT', 'slideT', 'fallT', 'holdT', 'lieT']) if (s[k] > 0) s[k] -= DT;
  if (dive) { s.anim = 'dive'; return; }
  if (thr) { s.anim = 'throw'; s.throwF = 1; return; }
  if (s.throwHold) { s.anim = 'throw'; s.throwF = 0; s.dir = s.x < W / 2 ? 3 : 2; return; }
  if (kick) { s.anim = 'kick'; return; }
  if (slide) { s.anim = 'slide'; return; }
  if (fall) { s.anim = 'fall'; return; }
  if (hold) { s.anim = 'hold'; return; }
  const sp = hypot(s.vx, s.vy);
  s.anim = sp > 0.6 ? 'run' : 'idle';
  if (sp > 0.3) s.dir = Math.abs(s.vx) > Math.abs(s.vy) * 1.2 ? (s.vx < 0 ? 2 : 3) : (s.vy < 0 ? 1 : 0);
}

// ---------- domaren och de som går av (bara synen: rör aldrig slumpen) ----------
function refStep(M) {
  const R = M.ref, b = M.ball, rs = M.restart;
  R.at += DT;
  if (R.cardT > 0) { R.cardT -= DT; R.vx = R.vy = 0; R.anim = 'kort'; R.dir = 0; if (R.cardT <= 0) { R.card = null; R.at = 0; } return; }
  let tx, ty, top = 6.5;
  if (R.goCard) {
    // springer fram till spelaren och ställer sig bredvid, mot kameran
    const s = R.goCard.s; tx = s.x + (R.x < s.x ? -1.7 : 1.7); ty = s.y + 0.7; top = 7.8;
    if (dist(R.x, R.y, tx, ty) < 0.6) { R.card = R.goCard.c; R.cardT = 1.9; R.goCard = null; R.anim = 'kort'; R.dir = 0; R.vx = R.vy = 0; return; }
  } else if (M.state === 'restart' && rs && (rs.kind === 'freekick' || rs.kind === 'penalty')) { tx = rs.x + (rs.x < W / 2 ? 6 : -6); ty = rs.y - 1.5; }   // vid sidan av bollen
  else if (M.state === 'kickoff') { tx = W / 2 + 9; ty = L / 2 + 4; }
  else { tx = b.x + (b.x < W / 2 ? 9 : -9); ty = b.y + 5; }
  tx = clamp(tx, 1, W - 1); ty = clamp(ty, 2, L - 2);
  const dx = tx - R.x, dy = ty - R.y, d = hypot(dx, dy), sp = Math.min(d * 1.5, top);
  R.vx = d > 0.1 ? dx / d * sp : 0; R.vy = d > 0.1 ? dy / d * sp : 0;
  R.x += R.vx * DT; R.y += R.vy * DT;
  R.anim = sp > 0.6 ? 'run' : 'idle';
  if (sp > 0.3) R.dir = Math.abs(R.vx) > Math.abs(R.vy) * 1.2 ? (R.vx < 0 ? 2 : 3) : (R.vy < 0 ? 1 : 0);
}
function walkersStep(M) {
  for (const w of M.walkers) {
    w.at += DT;
    if (w.waitRef && (M.ref.goCard || M.ref.cardT > 0)) { w.moving = false; continue; }
    w.waitRef = false; w.moving = true;
    const dx = w.tx - w.x; w.x += Math.sign(dx) * Math.min(Math.abs(dx), w.speed * DT);
  }
  M.walkers = M.walkers.filter((w) => Math.abs(w.tx - w.x) > 0.05);
}
// efter slutsignalen (vyn kör den tills rapporten kommer): vinnarna jublar, förlorarna sätter sig, oavgjort = alla står
export function afterStep(M, dt) {
  if (!M.done) return;
  if (!M.post) { M.post = { t: 0, w: M.score[0] > M.score[1] ? 0 : M.score[0] < M.score[1] ? 1 : -1 }; for (const s of M.pl) { s.at = 0; s.kickT = s.slideT = s.diveT = s.holdT = s.throwT = 0; s.throwHold = false; } }
  const P = M.post; P.t += dt;
  for (const s of M.pl) {
    s.vx *= 0.85; s.vy *= 0.85; s.x += s.vx * dt; s.y += s.vy * dt; s.at += dt;
    if (P.w < 0) s.anim = 'idle';
    else if (s.team === P.w) s.anim = 'cheer';
    else s.anim = P.t > 0.35 + (s.i % 5) * 0.2 ? 'sitt' : 'sad';
  }
  const b = M.ball; if (!b.owner) { b.vx *= 0.9; b.vy *= 0.9; b.x += b.vx * dt; b.y += b.vy * dt; b.z = Math.max(0, b.z - dt * 4); }
  const R = M.ref; R.vx = R.vy = 0; R.anim = 'idle'; R.dir = 0; R.at += dt;
  for (const w of M.walkers) { w.at += dt; w.x += Math.sign(w.tx - w.x) * Math.min(Math.abs(w.tx - w.x), w.speed * dt); }
}

// ---------- slutet ----------
function finish(M) {
  const res = M.score[0] > M.score[1] ? 0 : M.score[0] < M.score[1] ? 1 : -1;
  for (const s of [...M.pl, ...M.off]) {
    if (res === s.team) s.rating += 0.5; else if (res >= 0) s.rating -= 0.4;
    if (s.keeper) s.rating -= M.score[1 - s.team] * 0.3;
    s.rating = clamp(Math.round(s.rating * 10) / 10, 3, 10);
  }
  const tot = M.stats[0].poss + M.stats[1].poss || 1;
  M.stats[0].possPct = Math.round((M.stats[0].poss / tot) * 100);
  M.stats[1].possPct = 100 - M.stats[0].possPct;
}

// byte i halvtid eller mitt i matchen: spelaren på plats i ut, `np` in
export function substitute(M, team, i, np, injury = false) {
  const s = M.pl.find((q) => q.team === team && q.i === i);
  if (!s || M.subsLeft[team] <= 0) return false;
  M.subsLeft[team]--;
  const T = M.teams[team]; T.used.add(s.p.id); T.used.add(np.id);
  ev(M, 'sub', team, s, { inName: `${np.fn[0]}. ${np.ln}`, inId: np.id, injury });
  // under spelet: den som byts ut går (eller haltar) av mot närmaste sidlinje, inbytaren springer in från bänken
  if (M.state === 'play' || M.state === 'restart' || M.state === 'goal' || M.state === 'kickoff') {
    M.walkers.push({ s: null, p: s.p, team, keeper: s.keeper, x: s.x, y: s.y, tx: s.x < W / 2 ? -2.8 : W + 2.8, speed: injury ? 1.7 : 2.6, at: 0, hurt: injury });
    if (M.ball.owner === s) M.ball.owner = null;
    s.x = -0.6; s.y = L / 2 + (team === 0 ? 4 : -4); s.vx = 0; s.vy = 0; s.fallT = 0; s.slideT = 0; s.diveT = 0; s.holdT = 0; s.lieT = 0; s.throwHold = false;
  }
  s.hurt = false; s.injT = 0; s.card = null; s.cardT = 0; s.subPending = null;
  s.p = np; s.fam = posFit(np.pos, s.slot.pos); s.rating = 6; s.goals = 0; s.assists = 0; s.tackles = 0; s.saves = 0;
  return true;
}
export const result = (M) => ({
  score: M.score.slice(), events: M.events, stats: M.stats, an: M.an, cards: M.cards, injuries: M.injuries, reds: M.off.map((s) => ({ team: s.team, id: s.p.id })),
  ratings: [...M.pl, ...M.off].map((s) => ({ team: s.team, id: s.p.id, rating: s.rating, goals: s.goals, assists: s.assists, fit: s.p.fit })),
});

// snabb uträkning för matcher mellan datorlag (ingen plan): Poisson på lagens styrka
export function quickResult(strA, strB, r) {
  const diff = (strA - strB) / 12;
  const la = clamp(1.35 + diff * 0.55, 0.25, 4), lb = clamp(1.2 - diff * 0.55, 0.2, 4);
  const pois = (l) => { let k = 0, p = Math.exp(-l), s = p; const u = r(); while (u > s && k < 9) { k++; p *= l / k; s += p; } return k; };
  return [pois(la), pois(lb)];
}
