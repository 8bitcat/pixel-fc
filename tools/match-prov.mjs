// Provkör matchmotorn utan grafik: många matcher mellan lag av olika styrka. Visar snittmål, skott, bollinnehav,
// hur ofta det bättre laget vinner och att samma seed ger samma match.
//   node tools/match-prov.mjs [antal]
import { createMatch, playAll, quickResult, step } from '../js/game/match.js';
import { makeSquad, rng } from '../js/game/data.js';

const N = +process.argv[2] || 200;
const team = (lvl, seed, tactic = 'bal', formation = '4-4-2', tackling = 'norm', err = 1) => {
  const r = rng(seed), sq = makeSquad(r, lvl);
  const gk = sq.filter((p) => p.pos === 'GK'), df = sq.filter((p) => p.pos === 'DF'), mf = sq.filter((p) => p.pos === 'MF'), fw = sq.filter((p) => p.pos === 'FW');
  return { name: 'L' + lvl, formation, tactic, tackling, err, bench: sq.filter((p) => ![gk[0], ...df.slice(0, 4), ...mf.slice(0, 4), ...fw.slice(0, 2)].includes(p)), players: [gk[0], ...df.slice(0, 4), ...mf.slice(0, 4), ...fw.slice(0, 2)] };
};
function run(la, lb, n, ta = 'bal', tb = 'bal') {
  let g = [0, 0], w = [0, 0, 0], sh = [0, 0], on = [0, 0], poss = 0, t0 = Date.now(), maxG = 0;
  for (let i = 0; i < n; i++) {
    const M = createMatch(team(la, 1000 + i, ta), team(lb, 5000 + i, tb), 77 + i);
    playAll(M);
    g[0] += M.score[0]; g[1] += M.score[1]; maxG = Math.max(maxG, M.score[0] + M.score[1]);
    w[M.score[0] > M.score[1] ? 0 : M.score[0] < M.score[1] ? 2 : 1]++;
    sh[0] += M.stats[0].shots; sh[1] += M.stats[1].shots; on[0] += M.stats[0].onT; on[1] += M.stats[1].onT; poss += M.stats[0].possPct;
  }
  const f = (x) => (x / n).toFixed(2);
  console.log(`${la}(${ta}) mot ${lb}(${tb}): mål ${f(g[0])}–${f(g[1])}  V/O/F ${w.join('/')}  skott ${f(sh[0])}–${f(sh[1])} (på mål ${f(on[0])}–${f(on[1])})  innehav ${f(poss)} %  max ${maxG} mål  ${((Date.now() - t0) / n).toFixed(1)} ms/match`);
}
run(40, 40, N);
run(50, 40, N);
run(60, 40, N);
run(35, 50, N);
run(45, 45, N, 'att', 'bal');
run(45, 45, N, 'def', 'bal');
// samma seed → samma match
const a = playAll(createMatch(team(45, 1), team(45, 2), 999)), b = playAll(createMatch(team(45, 1), team(45, 2), 999));
console.log('samma seed ger samma resultat:', a.score.join('-') === b.score.join('-') && a.events.length === b.events.length ? 'JA' : 'NEJ', a.score.join('-'), a.events.length);
const r = rng(3); let q = [0, 0]; for (let i = 0; i < 1000; i++) { const s = quickResult(50, 50, r); q[0] += s[0]; q[1] += s[1]; }
console.log('snabbresultat 50 mot 50: snitt', (q[0] / 1000).toFixed(2), '–', (q[1] / 1000).toFixed(2));

// frisparkar, kort, skador, dribblingar och inkast (riktig statistik: ~3,5–4 gula, ~0,1–0,2 röda per match)
function disc(label, n, opt = {}) {
  const k = { fouls: 0, yellows: 0, reds: 0, throws: 0, dribbles: 0, fk: 0, pen: 0, inj: 0, fkShot: 0, fkGoal: 0, wall: 0, goals: 0 };
  for (let i = 0; i < n; i++) {
    const M = createMatch(team(opt.la || 45, 1000 + i, 'bal', '4-4-2', opt.ta || 'norm', opt.err || 1), team(opt.lb || 45, 5000 + i, 'bal', '4-4-2', opt.tb || 'norm', opt.err || 1), 77 + i);
    playAll(M);
    for (const t of [0, 1]) for (const q of ['fouls', 'yellows', 'reds', 'throws', 'dribbles', 'fk']) k[q] += M.stats[t][q];
    k.pen += M.events.filter((e) => e.type === 'penalty').length; k.inj += M.injuries.length; k.goals += M.score[0] + M.score[1];
    k.fkShot += M.events.filter((e) => e.type === 'shot' && e.fk && !e.pen).length; k.wall += M.events.filter((e) => e.type === 'wall').length;
  }
  const f = (x) => (x / n).toFixed(2);
  console.log(`${label}: frisparkar ${f(k.fouls)} · gula ${f(k.yellows)} · röda ${f(k.reds)} · straffar ${f(k.pen)} · skador ${f(k.inj)} · dribblingar ${f(k.dribbles)} · inkast ${f(k.throws)} · frisparksskott ${f(k.fkShot)} (i muren ${f(k.wall)}) · mål ${f(k.goals)}`);
}
// matchanalysen och avsparken: andel lyckade, och hur länge avsparken väntar på att alla ska vara hemma
{
  const k = { passes: 0, passOk: 0, tkl: 0, tklOk: 0, drAtt: 0, dribbles: 0, shots: 0, onT: 0 }, wait = []; let fel = 0, ko = 0;
  for (let i = 0; i < N; i++) {
    const M = createMatch(team(45, 1000 + i, 'bal', '4-4-2'), team(45, 5000 + i, 'bal', '4-4-2'), 77 + i);
    while (!M.done) {
      if (M.state === 'half' && M.pauseHalf) M.pauseHalf = false;
      const before = M.state; step(M);
      if (before === 'kickoff' && M.state === 'play' && M.t > 1) { ko++; wait.push(M.koWait); fel += M.pl.filter((s) => (s.team === 0 ? s.y < 52.5 : s.y > 52.5)).length; }
    }
    for (const t of [0, 1]) for (const q of Object.keys(k)) k[q] += M.stats[t][q];
  }
  const pc = (a, b) => `${(k[a] / N / 2).toFixed(1)}/${(k[b] / N / 2).toFixed(1)} (${Math.round(k[a] / k[b] * 100)} %)`;
  console.log(`analys per lag: passningar ${pc('passOk', 'passes')} · tacklingar ${pc('tklOk', 'tkl')} · finter ${pc('dribbles', 'drAtt')} · skott på mål ${pc('onT', 'shots')}`);
  wait.sort((a, b) => a - b);
  console.log(`avsparkar efter mål: ${ko} · spelare på fel planhalva vid avspark: ${fel} · väntan median ${wait[wait.length >> 1]?.toFixed(1)} s, max ${wait.at(-1)?.toFixed(1)} s`);
}
disc('normal mot normal', N);
disc('hård mot normal', N, { ta: 'hard' });
disc('försiktig mot normal', N, { ta: 'safe' });
disc('Pixelligan (fel ×1,0)', N, { la: 76, lb: 76, err: 1.0 });
disc('Byserien (fel ×1,7)', N, { la: 28, lb: 28, err: 1.7 });
