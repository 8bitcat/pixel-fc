// FASTA SITUATIONER: kör hela matcher med matchmotorn och fryser läget i ögonblicket varje fast situation slås
// (frispark, straff, hörna, inkast, inspark, avspark). Varje situation jämförs med fotbollsreglerna, och matchens
// siffror jämförs med händelserna. Skriver en sammanfattning och, med --json=<fil>, alla mätningar.
//   node tools/fasta-prov.mjs [antal matcher] [--json=shots/fasta/matning.json]
import fs from 'node:fs';
import { createMatch, step, W, L, DT } from '../js/game/match.js';
import { makeSquad, rng } from '../js/game/data.js';

const N = +(process.argv.find((a) => /^\d+$/.test(a)) || 100);
const JSON_UT = (process.argv.find((a) => a.startsWith('--json=')) || '').slice(7);
const GOAL_HALF = 3.66, BOX_Y = 16.5, BOX_HALF = 20.16, GA_Y = 5.5, GA_HALF = 9.16, AVST = 9.15, TOL = 0.5;
const goalY = (t) => (t === 0 ? 0 : L);           // målet laget anfaller mot
const ownGoalY = (t) => (t === 0 ? L : 0);
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const inBox = (p, gy) => Math.abs(p.y - gy) < BOX_Y && Math.abs(p.x - W / 2) < BOX_HALF;

const team = (lvl, seed, tactic, formation, tackling) => {
  const r = rng(seed), sq = makeSquad(r, lvl);
  const gk = sq.filter((p) => p.pos === 'GK'), df = sq.filter((p) => p.pos === 'DF'), mf = sq.filter((p) => p.pos === 'MF'), fw = sq.filter((p) => p.pos === 'FW');
  const xi = [gk[0], ...df.slice(0, 4), ...mf.slice(0, 4), ...fw.slice(0, 2)];
  return { name: 'L' + lvl, formation, tactic, tackling, err: 1, bench: sq.filter((p) => !xi.includes(p)), players: xi };
};
const TAKT = ['def', 'bal', 'att'], FORM = ['4-4-2', '4-3-3', '3-5-2', '5-3-2', '4-5-1'], TKL = ['safe', 'norm', 'hard'];

const snap = (M) => ({
  t: M.t, half: M.half, ball: { x: M.ball.x, y: M.ball.y },
  pl: M.pl.map((s) => ({ id: s.p.id, team: s.team, keeper: !!s.keeper, x: s.x, y: s.y, pos: s.slot.pos })),
});

// kontrollerna: en lista med brott per situation
function granska(kind, R, S, extra) {
  const fel = [], m = {};
  const b = S.ball, taker = R && S.pl.find((p) => p.id === R.takerId);
  const motst = S.pl.filter((p) => R && p.team !== R.team);
  if (kind === 'freekick') {
    const nara = motst.filter((p) => dist(p, b) < AVST - TOL);
    m.nara = nara.length; m.narast = Math.min(...motst.map((p) => dist(p, b)));
    m.mur = R.wall ? R.wall.length : 0; m.danger = !!R.danger; m.d = R.d;
    if (R.wall) {
      const mur = S.pl.filter((p) => R.wall.includes(p.id));
      m.murAvst = mur.length ? mur.reduce((a, p) => a + dist(p, b), 0) / mur.length : null;
      m.murPaPlats = mur.filter((p) => Math.abs(dist(p, b) - AVST) < 1).length;
    }
    if (nara.length) fel.push(`${nara.length} motståndare närmare än 9,15 m (närmast ${m.narast.toFixed(1)} m)`);
    if (taker && dist(taker, b) > 1.5) fel.push(`tagaren står ${dist(taker, b).toFixed(1)} m från bollen`);
    if (Math.abs(b.x - R.fx) > 0.05 || Math.abs(b.y - R.fy) > 0.05) fel.push('bollen ligger inte där förseelsen skedde');
    // frisparken ska ligga utanför straffområdet (annars straff)
    if (inBox(b, goalY(R.team))) fel.push('frispark inne i straffområdet');
  } else if (kind === 'penalty') {
    const gy = goalY(R.team), spot = { x: W / 2, y: gy + (R.team === 0 ? 11 : -11) };
    if (dist(b, spot) > 0.1) fel.push('bollen ligger inte på straffpunkten');
    const kp = motst.find((p) => p.keeper);
    m.keeperLinje = kp ? Math.abs(kp.y - gy) : null;
    if (kp && Math.abs(kp.y - gy) > 1) fel.push(`målvakten står ${Math.abs(kp.y - gy).toFixed(1)} m framför mållinjen`);
    const andra = S.pl.filter((p) => p.id !== R.takerId && !(p.keeper && p.team !== R.team));
    const iBox = andra.filter((p) => inBox(p, gy)), iBage = andra.filter((p) => !inBox(p, gy) && dist(p, spot) < AVST - TOL);
    const framfor = andra.filter((p) => Math.abs(p.y - gy) < 11 - TOL);
    m.iBox = iBox.length; m.iBage = iBage.length; m.framfor = framfor.length;
    if (iBox.length) fel.push(`${iBox.length} spelare inne i straffområdet`);
    if (iBage.length) fel.push(`${iBage.length} spelare inne i straffbågen (närmare än 9,15 m från straffpunkten)`);
    if (framfor.length) fel.push(`${framfor.length} spelare framför straffpunkten`);
  } else if (kind === 'corner') {
    const nara = motst.filter((p) => dist(p, b) < AVST - TOL);
    m.nara = nara.length;
    if (nara.length) fel.push(`${nara.length} motståndare närmare än 9,15 m`);
    if (!((b.x < 1.1 || b.x > W - 1.1) && Math.abs(b.y - goalY(R.team)) < 1.1)) fel.push('bollen ligger inte i hörnet');
    m.iBoxAnf = S.pl.filter((p) => p.team === R.team && !p.keeper && inBox(p, goalY(R.team))).length;
    m.iBoxFor = motst.filter((p) => !p.keeper && inBox(p, goalY(R.team))).length;
  } else if (kind === 'throw') {
    const nara = motst.filter((p) => taker && dist(p, taker) < 2 - 0.2);
    m.nara = nara.length;
    if (nara.length) fel.push(`${nara.length} motståndare närmare än 2 m från inkastaren`);
    if (Math.abs(b.y - R.fy) > 4) fel.push(`inkastet tas ${Math.abs(b.y - R.fy).toFixed(1)} m från där bollen gick ut`);
    if (taker && taker.x > 0.6 && taker.x < W - 0.6) fel.push(`inkastaren står ${Math.min(taker.x, W - taker.x).toFixed(1)} m innanför linjen`);
    m.utY = R.utY; m.tasY = b.y;
  } else if (kind === 'goalkick') {
    const gy = ownGoalY(R.team);
    if (!(Math.abs(b.y - gy) <= GA_Y + 0.05 && Math.abs(b.x - W / 2) <= GA_HALF)) fel.push('bollen ligger utanför målområdet');
    const iBox = motst.filter((p) => inBox(p, gy));
    m.iBox = iBox.length;
    if (iBox.length) fel.push(`${iBox.length} motståndare inne i straffområdet`);
  } else if (kind === 'kickoff') {
    const kt = extra.kickTeam, kicker = S.pl.find((p) => p.id === extra.kickerId);
    const felHalva = S.pl.filter((p) => p.id !== extra.kickerId && (p.team === 0 ? p.y < L / 2 - 0.2 : p.y > L / 2 + 0.2));
    const iCirkel = S.pl.filter((p) => p.team !== kt && dist(p, { x: W / 2, y: L / 2 }) < AVST - TOL);
    m.felHalva = felHalva.length; m.iCirkel = iCirkel.length;
    if (felHalva.length) fel.push(`${felHalva.length} spelare på fel planhalva`);
    if (iCirkel.length) fel.push(`${iCirkel.length} motståndare i mittcirkeln`);
    if (kicker && dist(kicker, { x: W / 2, y: L / 2 }) > 1.5) fel.push('avsparkaren står inte vid bollen');
  }
  return { fel, m };
}

// en match: stega fram, minns läget i varje steg under en fast situation, och granska läget i steget före avsparken
function spela(seed, iMatch) {
  const r = rng(seed);
  const A = team(40 + r.int(0, 30), seed * 3 + 1, r.pick(TAKT), r.pick(FORM), r.pick(TKL));
  const B = team(40 + r.int(0, 30), seed * 3 + 2, r.pick(TAKT), r.pick(FORM), r.pick(TKL));
  const M = createMatch(A, B, seed);
  const sit = [];
  let forra = null, R0 = null, uppT = 0, guard = 0, prevState = M.state, ko = null, utLage = null;
  while (!M.done && guard++ < 300000) {
    if (M.state === 'half' && M.pauseHalf) M.pauseHalf = false;
    // läget före steget (det som syns i ögonblicket innan bollen sparkas)
    const fore = snap(M), stateFore = M.state, Rf = M.restart;
    if (stateFore === 'kickoff') ko = { kickTeam: M.kickTeam, kickerId: M.kicker?.p.id };
    const bollFore = { x: M.ball.x, y: M.ball.y };
    const nEv = M.events.length;
    step(M);
    // ny fast situation: minns var bollen gick ut eller var förseelsen skedde
    if (M.state === 'restart' && M.restart && M.restart !== Rf) {
      const R = M.restart;
      R0 = { kind: R.kind, team: R.team, fx: R.x, fy: R.y, utY: bollFore.y, wall: R.wall ? R.wall.map((q) => q.s.p.id) : null, danger: R.danger, d: R.d, takerId: R.taker?.p.id, start: M.t, steg: 0 };
      const fe = M.events.slice(nEv).find((e) => e.type === 'foul'); if (fe) { R0.fx = M.restart.x; R0.fy = M.restart.y; }
      uppT = 0;
    }
    if (stateFore === 'restart' && R0) { R0.steg++; forra = fore; }
    // situationen slogs: restart → spel
    if (stateFore === 'restart' && M.state !== 'restart' && R0) {
      R0.takerId = Rf?.taker?.p.id ?? R0.takerId;
      const g = granska(R0.kind, R0, fore, {});
      sit.push({ match: iMatch, kind: R0.kind, team: R0.team, min: Math.floor((fore.t / 140) * 90) + 1, uppstallning: +(R0.steg * DT).toFixed(2), ...g, lage: fore, danger: R0.danger });
      R0 = null;
    }
    if (stateFore === 'kickoff' && M.state === 'play' && ko) {
      const g = granska('kickoff', null, fore, ko);
      sit.push({ match: iMatch, kind: 'kickoff', team: ko.kickTeam, min: Math.floor((fore.t / 140) * 90) + 1, ...g, lage: fore });
    }
    prevState = M.state;
  }
  // siffrorna mot händelserna
  const E = (t, ti) => M.events.filter((e) => e.type === t && (ti == null || e.team === ti)).length;
  const sfel = [];
  for (const ti of [0, 1]) {
    const st = M.stats[ti];
    if (E('goal', ti) !== M.score[ti]) sfel.push(`lag ${ti}: ${E('goal', ti)} målhändelser men ställningen säger ${M.score[ti]}`);
    if (E('corner', ti) !== st.corners) sfel.push(`lag ${ti}: ${E('corner', ti)} hörnor men statistiken säger ${st.corners}`);
    if (E('throw', ti) !== st.throws) sfel.push(`lag ${ti}: ${E('throw', ti)} inkast men statistiken säger ${st.throws}`);
    if (E('yellow', ti) !== st.yellows) sfel.push(`lag ${ti}: ${E('yellow', ti)} gula men statistiken säger ${st.yellows}`);
    if (E('red', ti) !== st.reds) sfel.push(`lag ${ti}: ${E('red', ti)} röda men statistiken säger ${st.reds}`);
    if (E('foul', ti) !== st.fouls) sfel.push(`lag ${ti}: ${E('foul', ti)} fouls men statistiken säger ${st.fouls}`);
    if (E('freekick', ti) + E('penalty', ti) !== st.fk) sfel.push(`lag ${ti}: ${E('freekick', ti) + E('penalty', ti)} frisparkar+straffar men statistiken säger ${st.fk}`);
    if (E('foul', 1 - ti) !== st.fk) sfel.push(`lag ${ti}: motståndarna gjorde ${E('foul', 1 - ti)} fouls men laget fick ${st.fk} frisparkar/straffar`);
    const skott = M.events.filter((e) => e.type === 'shot' && e.team === ti).length;
    if (skott !== st.shots) sfel.push(`lag ${ti}: ${skott} skotthändelser men statistiken säger ${st.shots} skott`);
    if (st.onT > st.shots) sfel.push(`lag ${ti}: fler skott på mål (${st.onT}) än skott (${st.shots})`);
    if (M.score[ti] > st.onT) sfel.push(`lag ${ti}: fler mål (${M.score[ti]}) än skott på mål (${st.onT})`);
    // varje frispark/straff/hörna/inkast i händelserna ska ha slagits
    for (const k of ['corner', 'throw']) { const n = sit.filter((s) => s.kind === k && s.team === ti).length; if (n !== E(k, ti)) sfel.push(`lag ${ti}: ${E(k, ti)} ${k}-händelser men ${n} slogs`); }
  }
  const poss = M.stats[0].possPct + M.stats[1].possPct;
  if (poss && Math.abs(poss - 100) > 1) sfel.push(`bollinnehavet summerar till ${poss} %`);
  return { M, sit, sfel, lag: [A, B].map((t) => `${t.name} ${t.formation} ${t.tactic} ${t.tackling}`) };
}

const alla = [], statfel = [], matcher = [];
const t0 = Date.now();
for (let i = 0; i < N; i++) {
  const { M, sit, sfel, lag } = spela(20261222 + i * 101, i);
  alla.push(...sit); statfel.push(...sfel.map((f) => `match ${i}: ${f}`));
  matcher.push({ i, lag, score: M.score, stats: M.stats, n: sit.length, events: M.events.map((e) => ({ t: e.t, min: e.min, type: e.type, team: e.team, name: e.name, outcome: e.outcome, danger: e.danger })) });
}
const SORT = ['kickoff', 'freekick', 'penalty', 'corner', 'throw', 'goalkick'];
const NAMN = { kickoff: 'Avspark', freekick: 'Frispark', penalty: 'Straff', corner: 'Hörna', throw: 'Inkast', goalkick: 'Inspark' };
console.log(`${N} matcher, ${alla.length} fasta situationer, ${((Date.now() - t0) / N).toFixed(0)} ms/match\n`);
const sammanf = {};
for (const k of SORT) {
  const s = alla.filter((x) => x.kind === k), medFel = s.filter((x) => x.fel.length);
  const typer = {};
  for (const x of s) for (const f of x.fel) { const nyck = f.replace(/[\d,.]+ ?m\b/g, 'X m').replace(/^\d+ /, 'N '); typer[nyck] = (typer[nyck] || 0) + 1; }
  const upp = s.filter((x) => x.uppstallning != null).map((x) => x.uppstallning).sort((a, b) => a - b);
  sammanf[k] = { antal: s.length, perMatch: +(s.length / N).toFixed(2), medFel: medFel.length, andel: s.length ? +(medFel.length / s.length * 100).toFixed(1) : 0, typer, uppMedian: upp.length ? upp[upp.length >> 1] : null };
  console.log(`${NAMN[k].padEnd(9)} ${String(s.length).padStart(5)} st (${(s.length / N).toFixed(1)}/match)  fel i ${medFel.length} (${sammanf[k].andel} %)${upp.length ? `  uppställning median ${sammanf[k].uppMedian} s` : ''}`);
  for (const [t, n] of Object.entries(typer).sort((a, b) => b[1] - a[1])) console.log(`            ${String(n).padStart(5)} × ${t}`);
}
// frisparkarnas mur
const fk = alla.filter((x) => x.kind === 'freekick'), farl = fk.filter((x) => x.m.danger);
const murar = farl.filter((x) => x.m.mur);
console.log(`\nFrisparkar i skottläge: ${farl.length} av ${fk.length}. Mur: snitt ${(murar.reduce((a, x) => a + x.m.mur, 0) / Math.max(1, murar.length)).toFixed(1)} spelare, avstånd snitt ${(murar.reduce((a, x) => a + (x.m.murAvst || 0), 0) / Math.max(1, murar.length)).toFixed(2)} m, på plats (±1 m) ${murar.reduce((a, x) => a + x.m.murPaPlats, 0)} av ${murar.reduce((a, x) => a + x.m.mur, 0)}`);
const narFk = fk.filter((x) => !x.m.danger);
console.log(`Övriga frisparkar: ${narFk.length}, närmaste motståndare median ${(narFk.map((x) => x.m.narast).sort((a, b) => a - b)[narFk.length >> 1] || 0).toFixed(1)} m`);
const hrn = alla.filter((x) => x.kind === 'corner');
console.log(`Hörnor: anfallare i straffområdet snitt ${(hrn.reduce((a, x) => a + x.m.iBoxAnf, 0) / Math.max(1, hrn.length)).toFixed(1)}, försvarare ${(hrn.reduce((a, x) => a + x.m.iBoxFor, 0) / Math.max(1, hrn.length)).toFixed(1)}`);
console.log(`\nSiffrorna mot händelserna: ${statfel.length ? statfel.length + ' avvikelser' : 'allt stämmer'}`);
const sTyp = {}; for (const f of statfel) { const k = f.replace(/^match \d+: /, '').replace(/\d+/g, 'N'); sTyp[k] = (sTyp[k] || 0) + 1; }
for (const [t, n] of Object.entries(sTyp).sort((a, b) => b[1] - a[1]).slice(0, 15)) console.log(`  ${String(n).padStart(4)} × ${t}`);
if (JSON_UT) { fs.mkdirSync(JSON_UT.replace(/[^/\\]+$/, '') || '.', { recursive: true }); fs.writeFileSync(JSON_UT, JSON.stringify({ N, sammanf, statfel, matcher, sit: alla }, null, 0)); console.log('\nmätningarna:', JSON_UT); }
