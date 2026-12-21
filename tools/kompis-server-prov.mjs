// Provar kompisarnas serverdel (server/src/kompis.js) mot en lokal server: npx wrangler dev --port 8991 (i server/,
// med server/.dev.vars: TEST_NYCKEL=lokal-test). Driftsätter ingenting och rör aldrig pixelfc.8bitcat.io.
//   node tools/kompis-server-prov.mjs [--server=http://127.0.0.1:8991]
// Kollar: uppladdning och validering, koderna, vänmatchen med push, kompisligan (start, omgångar, tabell, ny säsong) och
// att varje ligamatch som spelas upp här (Node) blir exakt samma som servern räknade fram (mål och kontrollsumma).
import * as S0 from '../js/game/sim.js';
import { ovr } from '../js/game/data.js';
import { bildAvKlubb, kompisMatch, matchKontroll, KOD_RE } from '../js/game/kompis.js';
import { playAll } from '../js/game/match.js';

const SERVER = (process.argv.find((a) => a.startsWith('--server=')) || '').split('=')[1] || process.env.PP_SERVER || 'http://127.0.0.1:8991';
if (/8bitcat\.io/.test(SERVER)) { console.error('Provet körs bara mot en lokal server.'); process.exit(1); }
const NYCKEL = process.env.TEST_NYCKEL || 'lokal-test';
const post = async (p, body, raw) => { const r = await fetch(SERVER + p, { method: 'POST', headers: { 'content-type': 'application/json' }, body: raw ?? JSON.stringify(body) }); return { status: r.status, ...(await r.json().catch(() => ({}))) }; };
let fel = 0;
const check = (ok, what) => { console.log((ok ? 'OK   ' : 'FEL  ') + what); if (!ok) fel++; };
const fejkToken = () => [...crypto.getRandomValues(new Uint8Array(32))].map((x) => x.toString(16).padStart(2, '0')).join('');

const klubb = (seed, name, nat) => { const S = S0.newGame({ seed, name, nat }); return { S, bild: bildAvKlubb(S, S0.lineupPlayers(S), ovr) }; };
const A = klubb(11, 'Ängsby FC', 'SE'), B = klubb(22, 'SV Wiesental', 'DE'), C = klubb(33, 'Duckpond Pals', 'EN');
const tokB = fejkToken();

// uppladdning och validering
check((await post('/klubb', { bild: { ...A.bild, name: '<script>' } })).status === 400, 'klubbnamn med < > nekas');
check((await post('/klubb', { bild: { ...A.bild, players: A.bild.players.slice(0, 5) } })).status === 400, 'för få spelare nekas');
check((await post('/klubb', { bild: { ...A.bild, players: A.bild.players.map((p) => ({ ...p, att: 150 })) } })).status === 400, 'förmåga 150 nekas');
check((await post('/klubb', null, 'x'.repeat(30000))).status === 413, 'för stort anrop nekas (413)');
check((await post('/klubb', null, '{trasig')).status === 400, 'trasig JSON nekas');
const a = await post('/klubb', { bild: A.bild, lang: 'sv', tz: -60 });
const b = await post('/klubb', { bild: B.bild, lang: 'de', tz: -60, token: tokB });
const c = await post('/klubb', { bild: C.bild, lang: 'en', tz: 0 });
check(a.ok && KOD_RE.test(a.kod) && /^[0-9a-f]{32}$/.test(a.nyckel), `ny klubbkod ${a.kod}`);
check(b.ok && c.ok && new Set([a.kod, b.kod, c.kod]).size === 3, 'tre olika koder');
check((await post('/klubb', { kod: a.kod, nyckel: 'fel', bild: A.bild })).status === 403, 'fel nyckel nekas');
const ren = { ...A.bild, players: A.bild.players.map((p, i) => (i === 2 ? { ...p, fn: 'Mormor', ln: 'Svensson' } : p)) };
check((await post('/klubb', { kod: a.kod, nyckel: a.nyckel, bild: ren })).ok, 'bilden uppdateras med kod och nyckel');
const hA = await post('/klubb/hamta', { kod: a.kod });
check(hA.ok && hA.namn === 'Ängsby FC' && hA.bild.players.length === A.bild.players.length, 'en väns klubb hämtas med koden');
check(hA.bild.players[2].fn !== 'Mormor', `omdöpt spelare får ett påhittat namn (${hA.bild.players[2].fn} ${hA.bild.players[2].ln})`);
check((await post('/klubb/hamta', { kod: 'QQQQQQ' })).status === 404, 'okänd kod: 404');
check((await post('/klubb/hamta', { kod: "'; DROP" })).status === 404, 'konstig kod: 404');

// vänmatchen: A spelar mot B och vinner 3–1 → B får en push
const v = await post('/van/resultat', { kod: a.kod, nyckel: a.nyckel, mot: b.kod, mal: [3, 1] });
check(v.ok && v.push === true, 'vänmatchens resultat sparas och vännen får en push');
const logg = (await post('/test/pushlogg', { nyckel: NYCKEL })).logg || [];
check(logg[0]?.text === 'Ängsby FC hat dich 3:1 im Freundschaftsspiel geschlagen. Revanche! ⚽' && logg[0]?.data?.kod === a.kod, `pushen på vännens språk: «${logg[0]?.text}»`);
check((await post('/van/resultat', { kod: a.kod, nyckel: a.nyckel, mot: b.kod, mal: [0, 0] })).push === false, 'högst en push per vän och tionde minut');
check((await post('/van/resultat', { kod: a.kod, nyckel: a.nyckel, mot: b.kod, mal: [99, 0] })).status === 400, 'orimligt resultat nekas');
const vl = await post('/van/lista', { kod: b.kod, nyckel: b.nyckel });
check(vl.ok && vl.matcher.length === 2 && vl.matcher.some((m) => m.franNamn === 'Ängsby FC' && m.mal[0] === 3), 'vännen ser vänmatcherna (revansch)');
check((await post('/test/pushlogg', { nyckel: 'fel' })).status === 403, 'testadresserna kräver nyckeln');

// kompisligan
check((await post('/liga/ny', { kod: a.kod, nyckel: a.nyckel, namn: '' })).status === 400, 'liga utan namn nekas');
const L = await post('/liga/ny', { kod: a.kod, nyckel: a.nyckel, namn: 'Fredagsligan' });
check(L.ok && KOD_RE.test(L.liga), `ny liga ${L.liga}`);
check((await post('/liga/starta', { kod: a.kod, nyckel: a.nyckel, liga: L.liga })).status === 409, 'en klubb räcker inte för att starta');
check((await post('/liga/ga-med', { kod: b.kod, nyckel: b.nyckel, liga: L.liga })).ok, 'vän 1 går med');
check((await post('/liga/ga-med', { kod: c.kod, nyckel: c.nyckel, liga: L.liga })).ok, 'vän 2 går med');
check((await post('/liga/starta', { kod: b.kod, nyckel: b.nyckel, liga: L.liga })).status === 403, 'bara skaparen startar');
const st = await post('/liga/starta', { kod: a.kod, nyckel: a.nyckel, liga: L.liga });
check(st.ok && st.omgangar === 6, 'ligan startar: 3 klubbar, dubbelmöte = 6 omgångar');
const D = klubb(44, 'Sent FC', 'SE'); const d = await post('/klubb', { bild: D.bild });
check((await post('/liga/ga-med', { kod: d.kod, nyckel: d.nyckel, liga: L.liga })).status === 409, 'ingen går med när ligan pågår');
check((await post('/liga/visa', { kod: d.kod, nyckel: d.nyckel, liga: L.liga })).status === 403, 'den som inte är med ser inte ligan');
let vis = await post('/liga/visa', { kod: b.kod, nyckel: b.nyckel, liga: L.liga });
check(vis.ok && vis.liga.omg === 1 && vis.omgangar[0].every((m) => m.mal), 'omgång 1 spelas direkt vid start');
check(vis.liga.nasta > Date.now() + 5 * 3600e3, `nästa omgång ${new Date(vis.liga.nasta).toISOString()} (kl. 18 i skaparens tid)`);
for (let i = 1; i < 6; i++) await post('/test/liga/spela', { nyckel: NYCKEL, liga: L.liga });
vis = await post('/liga/visa', { kod: c.kod, nyckel: c.nyckel, liga: L.liga });
check(vis.liga.status === 'klar' && vis.tabell.every((r) => r.p === 4), 'alla 6 omgångar spelade: varje klubb 4 matcher');
check(vis.vinnare.length === 1 && vis.vinnare[0].kod === vis.tabell[0].kod, `ligavinnare: ${vis.vinnare[0]?.namn}`);
const pl = (await post('/test/pushlogg', { nyckel: NYCKEL })).logg;
check(pl.some((p) => p.typ === 'liga' && /gewonnen/.test(p.text)), `push efter sista omgången: «${pl.find((p) => p.typ === 'liga')?.text}»`);

// uppspelningen: varje ligamatch i Node mot serverns resultat
let lika = 0, alla = 0;
for (const [o, rd] of vis.omgangar.entries()) for (const m of rd) {
  const r = await post('/liga/match', { kod: a.kod, nyckel: a.nyckel, liga: L.liga, sasong: vis.liga.sasong, omg: o, i: m.i });
  const M = playAll(kompisMatch(r.hem, r.bort, r.seed));
  alla++; if (M.score[0] === r.mal[0] && M.score[1] === r.mal[1] && matchKontroll(M) === r.kontroll) lika++;
}
check(alla === 6 && lika === alla, `uppspelade ligamatcher exakt som servern: ${lika}/${alla} (mål och kontrollsumma)`);

// ny säsong
const ns = await post('/liga/ny-sasong', { kod: a.kod, nyckel: a.nyckel, liga: L.liga });
vis = await post('/liga/visa', { kod: a.kod, nyckel: a.nyckel, liga: L.liga });
check(ns.ok && vis.liga.sasong === 2 && vis.liga.omg === 1 && vis.vinnare.length === 1, 'ny säsong startar med omgång 1, vinnaren står kvar');
const mina = await post('/liga/mina', { kod: b.kod, nyckel: b.nyckel });
check(mina.ok && mina.ligor.some((l) => l.kod === L.liga && l.namn === 'Fredagsligan'), 'vännens lista över sina ligor');

// hastighetsspärren: gissa koder
let sp = 0; for (let i = 0; i < 40; i++) if ((await post('/klubb/hamta', { kod: 'XXXXX' + 'ACDEFGHJKM'[i % 10] })).status === 429) sp++;
check(sp > 0, `gissade koder spärras efter en stund (${sp} av 40 fick 429)`);

console.log(fel ? `KOMPISSERVERN UNDERKÄND (${fel})` : 'KOMPISSERVERN GODKÄND');
process.exit(fel ? 1 : 0);
