// Provkör de avgörande ögonblicken (s4) utan grafik.
//   node tools/ogonblick-prov.mjs [antal]          → fingeravtryck av matcherna utan val (ska vara samma före och efter s4),
//                                                    samma med en val-callback som alltid svarar null (= datorn väljer),
//                                                    och hur ofta ögonblicken kommer och hur de slutar med olika val.
//   node tools/ogonblick-prov.mjs [antal] --bara-avtryck
import { createHash } from 'node:crypto';
import * as MM from '../js/game/match.js';
import { makeSquad, rng } from '../js/game/data.js';

const { createMatch, playAll } = MM;
const N = +process.argv[2] || 100;
const team = (lvl, seed, tackling = 'norm') => {
  const r = rng(seed), sq = makeSquad(r, lvl);
  const gk = sq.filter((p) => p.pos === 'GK'), df = sq.filter((p) => p.pos === 'DF'), mf = sq.filter((p) => p.pos === 'MF'), fw = sq.filter((p) => p.pos === 'FW');
  const xi = [gk[0], ...df.slice(0, 4), ...mf.slice(0, 4), ...fw.slice(0, 2)];
  return { name: 'L' + lvl, formation: '4-4-2', tactic: 'bal', tackling, err: 1.2, bench: sq.filter((p) => !xi.includes(p)), players: xi };
};
const LV = [[45, 45], [55, 40], [35, 50], [70, 70], [28, 28]];
const mk = (i, opt) => createMatch(team(LV[i % 5][0], 1000 + i), team(LV[i % 5][1], 5000 + i), 77 + i, opt);
// fingeravtrycket: varje händelse (tid, typ, lag, spelare, utfall), resultatet och statistiken
function avtryck(opt) {
  const h = createHash('sha1'); let mal = 0;
  for (let i = 0; i < N; i++) {
    const M = playAll(mk(i, opt ? opt() : undefined));
    mal += M.score[0] + M.score[1];
    // spelar-id räknas upp för varje nytt lag, så id:t jämförs relativt matchens första spelare
    const id0 = Math.min(...M.teams.flatMap((T) => [...T.players, ...(T.bench || [])].map((p) => p.id)));
    h.update(JSON.stringify([M.score, M.events.map((e) => [e.t.toFixed(2), e.type, e.team, e.pid == null ? null : e.pid - id0, e.outcome ?? '']), M.stats]));
  }
  return { hash: h.digest('hex').slice(0, 16), mal: (mal / N).toFixed(3) };
}
const har = typeof MM.answerMoment === 'function';
const a0 = avtryck(null);
console.log(`utan val:              ${a0.hash}  mål/match ${a0.mal}`);
if (process.argv.includes('--bara-avtryck') || !har) process.exit(0);
const a1 = avtryck(() => ({ choose: () => null }));
console.log(`val-callback = null:   ${a1.hash}  mål/match ${a1.mal}  ${a1.hash === a0.hash ? '✓ samma som utan val' : '✗ SKILJER SIG'}`);

// hur ofta ögonblicken kommer, och hur de slutar med olika sätt att välja
function moment(label, pickFn) {
  const k = {}, r = rng(42);
  let totM = 0;
  for (let i = 0; i < N; i++) {
    const M = mk(i, { choose: (mo) => pickFn(mo, r) });
    playAll(M);
    for (const m of M.moments) {
      const key = `${m.kind}:${m.team === 0 ? 'vi' : 'de'}`;
      const o = (k[key] = k[key] || { n: 0, goal: 0, save: 0, miss: 0, wall: 0 });
      o.n++; o[m.outcome] = (o[m.outcome] || 0) + 1;
    }
    totM += M.moments.length;
  }
  console.log(`${label}: ${(totM / N).toFixed(2)} ögonblick per match`);
  for (const [key, o] of Object.entries(k).sort()) console.log(`   ${key.padEnd(9)} ${String(o.n).padStart(4)} st  mål ${Math.round(o.goal / o.n * 100)} %  räddade ${Math.round(o.save / o.n * 100)} %  utanför ${Math.round(o.miss / o.n * 100)} %${o.wall ? `  i muren ${Math.round(o.wall / o.n * 100)} %` : ''}`);
}
// datorn (null) på båda sidor: samma som förut, men räknat per ögonblick
moment('datorn väljer (null)', () => null);
// en människa som skjuter i ett slumpat hörn och kastar sig åt ett slumpat håll
const horn = (r) => ({ x: (r() < 0.5 ? -1 : 1) * (0.55 + r() * 0.4), y: r() * 0.9 });
moment('människa: hörn + slumpat kast', (mo, r) => (mo.team === 0 ? horn(r) : { dive: [-1, 0, 1][Math.floor(r() * 3)] }));
// mitt i målet och keepern står kvar
moment('människa: mitten + står kvar', (mo) => (mo.team === 0 ? { x: 0, y: 0.3 } : { dive: 0 }));
// helt slumpade tryck i målet
moment('människa: slumpat tryck', (mo, r) => (mo.team === 0 ? { x: r() * 2 - 1, y: r() } : { dive: [-1, 0, 1][Math.floor(r() * 3)] }));
// datorns eget val (pickFor), som vyn använder när tiden tar slut
moment('datorns val (pickFor)', (mo, r) => MM.pickFor(mo, r));

// samma val spelas upp igen: valen sparas i M.moments och kan ges tillbaka. Första matchen spelas som i appen (WAIT, matchen
// står still några steg, sedan answerMoment), uppspelningen svarar direkt med de sparade valen.
{
  let ok = 0, tot = 0, val = 0;
  for (let i = 0; i < 30; i++) {
    const r = rng(100 + i);
    const M1 = mk(i, { choose: () => MM.WAIT });
    let g = 0;
    while (!M1.done && g++ < 400000) {
      if (M1.state === 'half' && M1.pauseHalf) M1.pauseHalf = false;
      if (M1.state === 'moment' && !M1.moment.ready) {
        // spelaren tänker: steg utan att något händer, sedan ett val (ibland inget: tiden tar slut)
        for (let k = 0; k < 5; k++) MM.step(M1);
        const mo = M1.moment.mo, u = r();
        MM.answerMoment(M1, u < 0.15 ? null : mo.team === 0 ? horn(r) : { dive: [-1, 0, 1][Math.floor(r() * 3)] });
      }
      MM.step(M1);
    }
    const rec = M1.moments.map((m) => m.pick);
    const M2 = playAll(mk(i, { choose: (mo) => rec[mo.n] ?? null }));
    const sig = (M) => JSON.stringify([M.score, M.events.map((e) => [e.t.toFixed(2), e.type, e.team, e.outcome ?? ''])]);
    tot++; val += rec.length; if (sig(M1) === sig(M2)) ok++;
  }
  console.log(`samma frö + samma val ger samma match: ${ok === tot ? 'JA' : 'NEJ'} (${ok}/${tot} matcher, ${val} val, spelade med WAIT och uppspelade direkt)`);
}
