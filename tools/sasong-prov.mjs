// Spelar flera säsonger utan grafik som en vanlig spelare: en träning mellan matcherna, bygger det billigaste som går,
// värvar när kassan räcker. Visar placering, kassa, supportrar och lagets styrka per säsong.
//   node tools/sasong-prov.mjs [säsonger] [--lat]  (--lat = bygger och värvar aldrig)
//   SEEDS=1,2,3 node tools/sasong-prov.mjs 10 --kort   (flera klubbar efter varandra, en kort rad per säsong)
// Anställer också personal (s2): den billigaste nivån som går, när kassan är 1,5 gånger priset.
// Transfermarknaden (s7): budar 85 % först (antar motbud), förlänger kontrakten för elvan och de bästa, svarar på
// datorlagens bud (säljer om spelaren inte är bland de tre bästa, annars ber om mer en gång och nekar), lånar in en ung
// när den är bättre än den sämsta i elvan och lånar ut unga på bänken. --utan-transfer = bara fasta priser som förut.
import * as G from '../js/game/sim.js';
import * as TR from '../js/game/transfer.js';
import { MY_KITS } from '../js/game/data.js';

const SEASONS = +process.argv[2] || 6, LAZY = process.argv.includes('--lat'), KORT = process.argv.includes('--kort'), UTAN = process.argv.includes('--utan-transfer');
const SEEDS = (process.env.SEEDS || process.env.SEED || '12345').split(',').map(Number);
const kr = (n) => (Math.abs(n) >= 1e6 ? (n / 1e6).toFixed(1) + ' M' : Math.abs(n) >= 1e4 ? Math.round(n / 1000) + ' k' : String(Math.round(n)));
// vad som finns kvar att köpa i serien just nu: byggnader och personal som inte är låsta
const kvar = (S) => {
  let sum = 0;
  for (const k of G.BUILD_ORDER) for (let l = (S.buildings[k] | 0) + 1; l <= G.maxLevel(k) && G.needDiv(k, l) >= S.div; l++) sum += G.BUILDINGS[k].cost[l - 1];
  for (const k of G.PERSONAL_ORDER || []) for (let l = G.personal(S, k) + 1; l <= G.PERS_TOPP && G.personalNeedsDiv(l) >= S.div; l++) sum += G.PERSONAL[k].cost[l - 1];
  return sum;
};
for (const SEED of SEEDS) {
if (SEEDS.length > 1) console.log('SEED ' + SEED);
const S = G.newGame({ seed: SEED, name: 'Prov FC', kit: MY_KITS[0] });
let now = Date.now();
const out = [];
for (let s = 0; s < SEASONS; s++) {
  let w = 0, d = 0, l = 0, gf = 0, ga = 0, income = 0, cashStart = S.cash, loner = 0, matcher = 0, kopt = 0, sparat = 0, salt = 0, lan = 0, forl = 0, bud = 0;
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
    loner += (R.money.wages || 0) + (R.money.staff || 0); matcher++;
    if (!LAZY) {
      // bygg det billigaste som går
      const opts = G.BUILD_ORDER.map((k) => ({ k, ...G.buildInfo(S, k) })).filter((x) => !x.max && !x.locked && x.canAfford).sort((a, b) => a.cost - b.cost);
      if (opts[0] && S.cash > opts[0].cost * 1.2) G.build(S, opts[0].k);
      // anställ den billigaste personalnivån som går
      if (G.PERSONAL_ORDER) {
        const ps = G.PERSONAL_ORDER.map((k) => ({ k, ...G.personalInfo(S, k) })).filter((x) => !x.max && !x.locked && x.canAfford).sort((a, b) => a.cost - b.cost);
        if (ps[0] && S.cash > ps[0].cost * 1.5) G.anstall(S, ps[0].k);
      }
      // värva den bästa som är bättre än vår sämsta i elvan
      const xi = G.lineupPlayers(S), worst = Math.min(...xi.map(G.ovr));
      const cand = S.transfers.list.filter((p) => G.ovr(p) > worst + 3 && G.value(p) < S.cash * 0.6).sort((a, b) => G.ovr(b) - G.ovr(a))[0];
      if (cand && S.squad.length < G.SQUAD_MAX) {
        const v = G.value(cand), mal = { kalla: 'lista', p: cand, pris: v };
        const r = UTAN ? { svar: 'nej' } : TR.bud(S, mal, Math.round(v * 0.85));
        const pris = r.svar === 'ja' || r.svar === 'mot' ? r.pris : v;
        if (r.svar === 'ja' || r.svar === 'mot' ? TR.kop(S, mal, pris) : G.sign(S, cand.id)) { kopt += pris; sparat += v - pris; }
      }
      if (!UTAN) {
        const T = TR.sakerstall(S);
        // datorlagens bud: sälj om spelaren inte är bland de tre bästa, annars be om mer en gång och neka
        if (T.erbj) { bud++; const topp = S.squad.slice().sort((a, b) => G.ovr(b) - G.ovr(a)).slice(0, 3).map((p) => p.id);
          if (!topp.includes(T.erbj.pid)) { const r = TR.svara(S, 'ja'); if (r.svar === 'ja') salt += r.pris; } else { if (!T.erbj.fragat) TR.svara(S, 'mer'); if (T.erbj) TR.svara(S, 'nej'); } }
        // kontrakten: förläng elvan och de 16 bästa
        if (S.round >= TR.PAM_OMG) { const basta = S.squad.slice().sort((a, b) => G.ovr(b) - G.ovr(a)).slice(0, 16).map((p) => p.id);
          for (const p of TR.garUt(S)) if (S.lineup.includes(p.id) || basta.includes(p.id)) { TR.forlang(S, p.id); forl++; } }
        // lån in: en ung som är bättre än den sämsta i elvan, när kassan räcker gott
        const x = !TR.kanLanaIn(S) && TR.lanLista(S).find((y) => G.ovr(y.p) > worst + 2 && y.avg * 3 < S.cash);
        if (x && TR.lanaIn(S, x.lag, x.p.id)) { lan++; G.autoLineup(S); }
        // lån ut: unga på bänken när truppen är stor
        if (S.squad.length > 17) { const u = S.squad.find((p) => !TR.kanLanaUt(S, p)); if (u) { TR.lanaUt(S, u.id); lan++; } }
      }
      if (S.squad.length >= G.SQUAD_MAX - 1) { const bad = S.squad.filter((p) => !S.lineup.includes(p.id)).sort((a, b) => G.ovr(a) - G.ovr(b))[0]; if (bad) G.sell(S, bad.id); }
      if (S.youth.list[0] && S.squad.length < G.SQUAD_MAX) G.sign(S, S.youth.list[0].id, 'youth');
      now += 24 * 3600000 / 14; G.tick(S, now);   // dagen går
    }
  }
  const pos = G.myPos(S), div = G.DIVS[S.div].name, str = G.squadStr(S);
  const res = G.endSeason(S);
  const pers = G.PERSONAL_ORDER ? G.PERSONAL_ORDER.map((k) => G.personal(S, k)).join('') : '-';
  const trx = UTAN ? '' : `  bud −${kr(sparat)} sålt ${kr(salt)} (${bud} bud) lån ${lan} förl ${forl} gratis ${res.gratis?.length || 0}`;
  if (KORT) { out.push(`s${res.season} ${div.padEnd(10)} ${String(pos)}${res.up ? '↑' : res.down ? '↓' : ' '} styrka ${str}  kassa ${kr(cashStart).padStart(7)} → ${kr(S.cash).padStart(7)}  löner/match ${kr(loner / Math.max(1, matcher)).padStart(6)}  värvat ${kr(kopt).padStart(6)}  fans ${kr(S.fans).padStart(6)}  bygg ${G.BUILD_ORDER.slice(0, 9).map((k) => Math.min(5, S.buildings[k])).join('')}${G.NYA ? '+' + G.NYA.map((k) => S.buildings[k] | 0).join('') + ' L' + S.buildings.lang + '/' + S.buildings.kort : ''} pers ${pers}  kvar att köpa ${kr(kvar(S))}${res.vc ? '  VC ' + ['', 'KF', 'SF', 'F', 'VANN'][res.vc] : ''}${trx}`); continue; }
  out.push(`säsong ${res.season}: ${div} plats ${pos} (${w}-${d}-${l}, ${gf}–${ga})${res.up ? ' ↑ UPP' : ''}${res.down ? ' ↓ NER' : ''}  styrka ${str}  kassa ${cashStart}→${S.cash} (passivt ${income}, belöning ${res.reward})  fans ${S.fans}  byggnader ${Object.values(S.buildings).join('')}  cup ${S.history.at(-1).cup ? 'VANN' : '-'}${res.vc ? '  världscupen ' + ['', 'kvartsfinal', 'semifinal', 'final', 'VANN'][res.vc] : ''}`);
}
console.log(out.join('\n'));
}
