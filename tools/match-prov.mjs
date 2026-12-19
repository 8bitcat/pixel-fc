// Provkör matchmotorn utan grafik: många matcher mellan lag av olika styrka. Visar snittmål, skott, bollinnehav,
// hur ofta det bättre laget vinner och att samma seed ger samma match.
//   node tools/match-prov.mjs [antal]
import { createMatch, playAll, quickResult } from '../js/game/match.js';
import { makeSquad, rng } from '../js/game/data.js';

const N = +process.argv[2] || 200;
const team = (lvl, seed, tactic = 'bal', formation = '4-4-2') => {
  const r = rng(seed), sq = makeSquad(r, lvl);
  const gk = sq.filter((p) => p.pos === 'GK'), df = sq.filter((p) => p.pos === 'DF'), mf = sq.filter((p) => p.pos === 'MF'), fw = sq.filter((p) => p.pos === 'FW');
  return { name: 'L' + lvl, formation, tactic, players: [gk[0], ...df.slice(0, 4), ...mf.slice(0, 4), ...fw.slice(0, 2)], bench: [] };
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
