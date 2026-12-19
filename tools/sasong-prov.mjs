// Spelar flera säsonger utan grafik som en vanlig spelare: en träning mellan matcherna, bygger det billigaste som går,
// värvar när kassan räcker. Visar placering, kassa, supportrar och lagets styrka per säsong.
//   node tools/sasong-prov.mjs [säsonger] [--lat]  (--lat = bygger och värvar aldrig)
import * as G from '../js/game/sim.js';
import { MY_KITS } from '../js/game/data.js';

const SEASONS = +process.argv[2] || 6, LAZY = process.argv.includes('--lat');
const S = G.newGame({ seed: +(process.env.SEED || 12345), name: 'Prov FC', kit: MY_KITS[0] });
let now = Date.now();
const out = [];
for (let s = 0; s < SEASONS; s++) {
  let w = 0, d = 0, l = 0, gf = 0, ga = 0, income = 0, cashStart = S.cash;
  while (true) {
    const nm = G.nextMatch(S);
    if (nm.type === 'seasonEnd') break;
    // en träning och 35 minuter mellan matcherna (konditionen hinner återhämta sig, kassaskåpet fylls)
    if (!LAZY) {
      G.startTraining(S, ['avslut', 'forsvar', 'teknik', 'kondition', 'malvakt'][S.stats.trained % 5], false, now);
      now += 35 * 60000; G.tick(S, now); G.finishTraining(S, false, now);
    } else { now += 35 * 60000; G.tick(S, now); }
    income += G.collectPending(S);
    G.autoLineup(S);
    const M = G.prepareMatch(S);
    G.playAll(M);
    const R = G.applyMatch(S, M);
    if (R.type === 'league') { gf += R.score[0]; ga += R.score[1]; R.win ? w++ : R.draw ? d++ : l++; }
    if (!LAZY) {
      // bygg det billigaste som går
      const opts = G.BUILD_ORDER.map((k) => ({ k, ...G.buildInfo(S, k) })).filter((x) => !x.max && !x.locked && x.canAfford).sort((a, b) => a.cost - b.cost);
      if (opts[0] && S.cash > opts[0].cost * 1.2) G.build(S, opts[0].k);
      // värva den bästa som är bättre än vår sämsta i elvan
      const xi = G.lineupPlayers(S), worst = Math.min(...xi.map(G.ovr));
      const cand = S.transfers.list.filter((p) => G.ovr(p) > worst + 3 && G.value(p) < S.cash * 0.6).sort((a, b) => G.ovr(b) - G.ovr(a))[0];
      if (cand && S.squad.length < G.SQUAD_MAX) G.sign(S, cand.id);
      if (S.squad.length >= G.SQUAD_MAX - 1) { const bad = S.squad.filter((p) => !S.lineup.includes(p.id)).sort((a, b) => G.ovr(a) - G.ovr(b))[0]; if (bad) G.sell(S, bad.id); }
      if (S.youth.list[0] && S.squad.length < G.SQUAD_MAX) G.sign(S, S.youth.list[0].id, 'youth');
      now += 24 * 3600000 / 14; G.tick(S, now);   // dagen går
    }
  }
  const pos = G.myPos(S), div = G.DIVS[S.div].name, str = G.squadStr(S);
  const res = G.endSeason(S);
  out.push(`säsong ${res.season}: ${div} plats ${pos} (${w}-${d}-${l}, ${gf}–${ga})${res.up ? ' ↑ UPP' : ''}${res.down ? ' ↓ NER' : ''}  styrka ${str}  kassa ${cashStart}→${S.cash} (passivt ${income}, belöning ${res.reward})  fans ${S.fans}  byggnader ${Object.values(S.buildings).join('')}  cup ${S.history.at(-1).cup ? 'VANN' : '-'}`);
}
console.log(out.join('\n'));
