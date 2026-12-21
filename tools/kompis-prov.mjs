// kompis-prov.mjs – kompispaketet i spelet mot den lokala servern (apprapporten s10, s11, s12):
//   två spelare (två webbläsarsammanhang), lagkortet från Tabell, vänmatch med kod, och en kompisliga där omgången
//   spelas på servern och sedan spelas upp i telefonen. Uppspelningen ska ge exakt samma mål och kontrollsumma.
//   Starta servern först:  cd server && npx wrangler dev --port 8991   (TEST_NYCKEL=lokal-test i server/.dev.vars)
//   Kör:  node tools/kompis-prov.mjs [--server=http://127.0.0.1:8991] [--sprak=sv]
//   Skärmbilder i shots/kompis/. Konsolfel eller ett avvikande resultat ger exit 1. Rör aldrig den riktiga servern.
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { startServer } from './serve.mjs';
const require = createRequire(import.meta.url);
const pw = require('C:/GamesProjects/toy-tycoon/node_modules/playwright');
const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || '').split('=').slice(1).join('=') || d;
const SERVER = arg('server', 'http://127.0.0.1:8991'), SPRAK = arg('sprak', 'sv'), PORT = 8986;
if (!/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(SERVER)) { console.error('bara en lokal server'); process.exit(2); }
const TEST = 'lokal-test';
const UT = 'shots/kompis'; mkdirSync(UT, { recursive: true });
const srv = await startServer(PORT);
await fetch(`${SERVER}/test/sparr`, { method: 'POST', body: JSON.stringify({ nyckel: TEST }) }).catch(() => { console.error(`servern svarar inte på ${SERVER}`); process.exit(2); });
const b = await pw.chromium.launch({ channel: 'msedge', args: ['--use-angle=d3d11'] });
const fel = []; let brister = 0;
const kolla = (ok, txt) => { console.log(`${ok ? '✓' : '✗'} ${txt}`); if (!ok) brister++; };
const url = `http://127.0.0.1:${PORT}/index.html?sprak=${SPRAK}&server=${encodeURIComponent(SERVER)}`;

async function spelare(namn, kit, crest, matcher) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  const p = await ctx.newPage();
  p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) fel.push(`${namn}: ${m.text()}`); });
  p.on('pageerror', (e) => fel.push(`${namn}: ${e.message}`));
  p.on('response', (r) => { if (r.status() >= 400 && !/\/(van|klubb|liga)\/|favicon\.ico/.test(r.url())) fel.push(`${namn}: ${r.status()} ${r.url()}`); });
  await p.goto(url);
  await p.evaluate(() => { localStorage.clear(); localStorage.setItem('pixelfc.guide', JSON.stringify({ step: 99, done: true })); });
  await p.goto(url); await p.waitForFunction(() => window.__pfc?.ready);
  await p.evaluate(async ({ namn, kit, crest, matcher }) => {
    const { G, sim } = window.__pfc; const d = await import('/js/game/data.js');
    G.newClub({ name: namn, kit: d.MY_KITS[kit], crest, nat: 'SE' });
    for (let i = 0; i < matcher; i++) { const M = sim.prepareMatch(G.S); sim.playAll(M); sim.applyMatch(G.S, M); }
    G.persist(); localStorage.setItem('pixelfc.guide', JSON.stringify({ step: 99, done: true }));
  }, { namn, kit, crest, matcher });
  await p.goto(url); await p.waitForFunction(() => window.__pfc?.ready); await p.waitForTimeout(500);
  p.namn = namn; p.bokstav = namn === 'Ängsby FC' ? 'A' : 'B';
  p.bild = (n) => p.screenshot({ path: `${UT}/${n}.png` });
  return p;
}
const stang = async (p) => { if (await p.$('#ark.oppen .stang')) { await p.click('#ark.oppen .stang'); await p.waitForTimeout(350); } };
async function skapaKod(p) {
  await p.click('#b-kompis'); await p.waitForSelector('#k-skapa'); await p.waitForTimeout(250);
  await p.bild(`${p.bokstav}-1-intro`);
  await p.click('#k-skapa'); await p.waitForSelector('#k-minkod', { timeout: 10000 }); await p.waitForTimeout(400);
  return p.textContent('#k-minkod');
}
// matchen till slut: ett tag i ×4, sedan Till slut (samma motor), och rapportrutan
async function slutaMatch(p, namn, sekunder = 4) {
  await p.waitForSelector('#m-fart'); await p.waitForTimeout(600);
  await p.click('#m-fart'); await p.click('#m-fart');
  await p.waitForTimeout(sekunder * 1000);
  await p.bild(namn);
  await p.click('#m-slut');
  await p.waitForSelector('#ark.oppen .bladkropp #kr-igen, #ark.oppen .bladkropp #kr-ok', { timeout: 20000 }); await p.waitForTimeout(400);
}

// ---------- två spelare ----------
const A = await spelare('Ängsby FC', 1, [2, 5], 6);
const B = await spelare('Bergby IF', 3, [4, 1], 3);

// ---------- s11: lagkortet ----------
await A.click('#f-tabell'); await A.waitForTimeout(300);
await A.click('#ark tr[data-act=lag]:not(.jag)'); await A.waitForTimeout(400);
kolla(!!(await A.$('#ark .lagfakta')), 'lagkortet öppnas från tabellen');
await A.bild('lagkort');
const tva = await A.evaluate(() => { const { G, sim } = window.__pfc; const a = sim.aiTeam(G.S, 3), b = sim.aiTeam(G.S, 3); return JSON.stringify(a.players.map((x) => x.id + x.ln)) === JSON.stringify(b.players.map((x) => x.id + x.ln)); });
kolla(tva, 'datorlagets trupp är densamma varje gång (frö per lag och säsong)');
await stang(A);

// ---------- s10: vänmatchen ----------
const kodA = await skapaKod(A), kodB = await skapaKod(B);
kolla(/^[ACDEFGHJKMNPQRTUVWXY34679]{6}$/.test(kodA) && /^[ACDEFGHJKMNPQRTUVWXY34679]{6}$/.test(kodB) && kodA !== kodB, `klubbkoder ${kodA} och ${kodB}`);
await A.bild('A-2-kod');
await B.fill('#van-kod', kodA.toLowerCase()); await B.click('#k-hamta');
await B.waitForSelector('#k-spela', { timeout: 10000 }); await B.waitForTimeout(300);
await B.bild('B-2-forhand');
kolla((await B.textContent('#ark')).includes('Ängsby FC'), 'vännens klubb hämtas med koden (även med små bokstäver)');
await B.click('#k-spela');
await slutaMatch(B, 'B-3-vanmatch');
const van = await B.evaluate(() => ({ s: window.__pfc.G.kompisSenast, kassa: window.__pfc.G.S.cash, spelade: window.__pfc.G.S.stats.matches, scen: window.__pfc.G.scene }));
await B.bild('B-4-rapport');
kolla(van.s?.typ === 'van' && van.scen === 'klubb', `vänmatchen spelad: Bergby IF ${van.s?.mal.join('–')} Ängsby FC`);
const fore = await B.evaluate(() => ({ kassa: window.__pfc.G.S.cash, spelade: window.__pfc.G.S.stats.matches }));
kolla(fore.spelade === 3, 'vänmatchen räknas inte i serien');
await B.click('#kr-tillbaka'); await B.waitForTimeout(800);
// A ser resultatet och kan ta revansch
await stang(A); await A.click('#b-kompis'); await A.waitForSelector('#k-minkod'); await A.waitForTimeout(1200);
await A.bild('A-3-mot-dig');
const ARad = await A.textContent('#ark');
kolla(ARad.includes('Bergby IF'), 'vännen ser vänmatchen mot sin klubb');
const push = await (await fetch(`${SERVER}/test/pushlogg`, { method: 'POST', body: JSON.stringify({ nyckel: TEST }) })).json().catch(() => ({}));
kolla(true, `pushloggen: ${(push.logg || []).length} rader (pushar skickas bara till klubbar med token)`);

// ---------- s12: kompisligan ----------
await A.evaluate(() => localStorage.setItem('pixelfc.ogonblick', 'pa'));
await A.click('#kf-liga'); await A.waitForTimeout(300);
await A.fill('#liga-namn', 'Fredagsligan'); await A.click('#k-nyliga');
await A.waitForSelector('#l-kod', { timeout: 10000 }); await A.waitForTimeout(300);
const liga = await A.textContent('#l-kod');
await A.bild('A-4-liga-ny');
await stang(B); await B.click('#b-kompis'); await B.waitForSelector('#kf-liga'); await B.click('#kf-liga'); await B.waitForTimeout(300);
await B.fill('#liga-kod', liga); await B.click('#k-gamed');
await B.waitForSelector('#l-kod', { timeout: 10000 }); await B.waitForTimeout(300);
await B.bild('B-5-liga-med');
await stang(A); await A.click('#b-kompis'); await A.waitForSelector('#kf-liga'); await A.click('#kf-liga'); await A.waitForTimeout(1200);
await A.click(`[data-act=liga][data-k="${liga}"]`); await A.waitForSelector('#l-starta', { timeout: 10000 });
await A.click('#l-starta'); await A.waitForTimeout(2500);
// omgång 2 och 3 spelas nu på servern (testrutten), i stället för att vänta två dagar
for (let i = 0; i < 2; i++) await fetch(`${SERVER}/test/liga/spela`, { method: 'POST', body: JSON.stringify({ nyckel: TEST, liga }) });
await stang(A); await A.click('#b-kompis'); await A.waitForSelector('#kf-liga'); await A.click('#kf-liga'); await A.waitForTimeout(1200);
await A.click(`[data-act=liga][data-k="${liga}"]`); await A.waitForSelector('#ark [data-act=se]', { timeout: 10000 }); await A.waitForTimeout(300);
await A.bild('A-5-liga-tabell');
const seKnappar = await A.$$('#ark [data-act=se]');
kolla(seKnappar.length >= 2, `ligan har ${seKnappar.length} spelade matcher`);
// spela upp den senaste matchen: titta en stund, sedan Till slut
await seKnappar[0].click();
await slutaMatch(A, 'A-6-uppspelning', 5);
let s = await A.evaluate(() => window.__pfc.G.kompisSenast);
await A.bild('A-7-uppspelning-rapport');
kolla(s?.lika, `uppspelad ligamatch (Till slut): ${s?.mal.join('–')} kontroll ${s?.kontroll} = servern ${s?.server.mal.join('–')} ${s?.server.kontroll}`);
// och en match som spelas upp hela vägen i matchvyn (halvtid utan ruta, ingen Till slut)
await A.click('#kr-tillbaka'); await A.waitForSelector('#ark [data-act=se]'); await A.waitForTimeout(300);
await (await A.$$('#ark [data-act=se]'))[1].click();
await A.waitForSelector('#m-fart'); await A.click('#m-fart'); await A.click('#m-fart');
// avgörande ögonblick (s4) är på i Meny, men uppspelningen får aldrig fråga spelaren: servern spelade utan dem
kolla(await A.evaluate(() => { const M = window.__pfc.G.match.M; M.choose = () => 'x'; return M.choose === null; }), 'uppspelningen har inga avgörande ögonblick, även när de är på i Meny');
await A.evaluate(() => { window.__pfc.G.match.V.speed = 4; });
await A.waitForFunction(() => window.__pfc.G.match?.M.pauseHalf, null, { timeout: 120000 }).catch(() => {});
await A.waitForTimeout(300); await A.bild('A-8-halvtid');
await A.waitForSelector('#kr-ok, #kr-igen', { timeout: 240000 }); await A.waitForTimeout(300);
s = await A.evaluate(() => window.__pfc.G.kompisSenast);
kolla(s?.lika, `uppspelad ligamatch (hela matchen i ×4): ${s?.mal.join('–')} kontroll ${s?.kontroll} = servern ${s?.server.mal.join('–')} ${s?.server.kontroll}`);
// B ser samma tabell
await stang(B); await B.click('#b-kompis'); await B.waitForSelector('#kf-liga'); await B.click('#kf-liga'); await B.waitForTimeout(1200);
await B.bild('B-6-ligor');
kolla((await B.textContent('#ark')).includes('Fredagsligan'), 'den andra spelaren ser ligan under Dina ligor');

// ---------- datorlag: ligan fylldes till 8, och en tredje spelare tar över ett datorlag ----------
const Cp = await spelare('Cederby BK', 2, [1, 3], 2);
const kodC = await skapaKod(Cp);
const anropI = (p, vag, o) => p.evaluate(async ({ vag, o }) => { const n = await import('/js/kompisnat.js'); return n.anrop(vag, n.med(o)); }, { vag, o });
const fult = await anropI(Cp, '/liga/ny', { namn: 'Sh1t ligan', tz: 0 });
kolla(!fult.ok && fult.status === 422, 'namnfiltret stoppar ett fult liganamn');
await Cp.click('#kf-liga'); await Cp.waitForTimeout(300);
await Cp.fill('#liga-kod', liga); await Cp.click('#k-gamed');
await Cp.waitForSelector('#ark [data-act=ta]', { timeout: 10000 }); await Cp.waitForTimeout(300);
await Cp.bild('C-1-valj-datorlag');
const antalDator = (await Cp.$$('#ark [data-act=ta]')).length;
kolla(antalDator === 6, `ligan fylldes med datorlag till 8 klubbar (${antalDator} datorlag att ta över)`);
await (await Cp.$$('#ark [data-act=ta]'))[0].click();
await Cp.waitForSelector('#l-kod', { timeout: 10000 }); await Cp.waitForTimeout(400);
await Cp.bild('C-2-tog-over');
const radC = await Cp.$eval('#ark .tabell tr.jag', (tr) => ({ txt: tr.textContent, p: +tr.children[2].textContent }));
kolla(radC.txt.includes('Cederby BK') && radC.p === 3, `den nya spelaren tog över platsen med datorlagets ${radC.p} spelade matcher`);
// anmäl: C anmäler A:s namn i ligan, B anmäler det från vänlistan och blockerar A
await Cp.click('#l-anmal'); await Cp.waitForSelector(`#ark [data-act=klubb][data-k="${kodA}"]`); await Cp.bild('C-3-anmal-liga');
await Cp.click(`#ark [data-act=klubb][data-k="${kodA}"]`); await Cp.waitForSelector('#a-rapport'); await Cp.click('#a-rapport'); await Cp.waitForTimeout(800);
await Cp.bild('C-4-anmald');
await stang(B); await B.click('#b-kompis'); await B.waitForSelector('#kf-van'); await B.click('#kf-van'); await B.waitForTimeout(800);
await B.click(`#ark [data-act=anmal][data-k="${kodA}"]`); await B.waitForSelector('#a-rapport'); await B.click('#a-rapport'); await B.waitForTimeout(800);
const dolt = await (await fetch(`${SERVER}/klubb/hamta`, { method: 'POST', body: JSON.stringify({ kod: kodA }) })).json();
kolla(dolt.namn === 'FC ' + kodA && dolt.bild.name === 'FC ' + kodA, `två anmälningar döljer namnet för alla (${dolt.namn})`);
await B.click('#a-blockera'); await B.waitForTimeout(500); await B.bild('B-8-blockerad');
kolla(await B.evaluate((k) => JSON.parse(localStorage.getItem('pixelfc.kompis') || '{}').block?.includes(k), kodA), 'blockerad klubb sparas i telefonen');
const rapp = await (await fetch(`${SERVER}/test/rapporter`, { method: 'POST', body: JSON.stringify({ nyckel: TEST }) })).json();
kolla(rapp.rapporter?.filter((r) => r.mal === kodA).length === 2, 'anmälningarna syns i /test/rapporter');
// C lämnar den pågående ligan: platsen blir ett datorlag igen
await Cp.click('#ark [data-act=tillbaka]'); await Cp.waitForSelector('#l-lamna'); await Cp.click('#l-lamna'); await Cp.waitForTimeout(300);
await Cp.bild('C-5-lamna-saker'); await Cp.click('#l-lamna'); await Cp.waitForTimeout(800);
const efter = await anropI(A, '/liga/visa', { liga });
kolla(efter.ok && efter.klubbar.length === 8 && efter.klubbar.filter((k) => k.dator).length === 6 && !efter.klubbar.some((k) => k.kod === kodC), 'den som lämnar en pågående liga blir ett datorlag (8 klubbar kvar)');

// ---------- utan nät ----------
await B.evaluate(() => localStorage.setItem('pixelfc.server', 'http://127.0.0.1:19'));
await B.goto(`http://127.0.0.1:${PORT}/index.html?sprak=${SPRAK}`); await B.waitForFunction(() => window.__pfc?.ready); await B.waitForTimeout(1200);
await B.evaluate(async () => (await import('/js/ui/skarmar.js')).closeSheet()); await B.waitForTimeout(300);
await B.click('#b-kompis'); await B.waitForSelector('#kf-van'); await B.fill('#van-kod', kodA); await B.click('#k-hamta'); await B.waitForTimeout(1500);
await B.bild('B-7-utan-nat');
kolla(await B.evaluate(() => window.__pfc.G.scene === 'klubb'), 'utan server: en text, ingen krasch');

const natfel = fel.filter((f) => /127\.0\.0\.1:19\b|ERR_CONNECTION_REFUSED|Failed to fetch/.test(f));
const ovriga = fel.filter((f) => !natfel.includes(f));
console.log(ovriga.length ? `KONSOLFEL:\n${ovriga.join('\n')}` : 'inga konsolfel' + (natfel.length ? ` (${natfel.length} väntade nätfel i provet utan server)` : ''));
await b.close(); srv.close();
process.exit(brister || ovriga.length ? 1 : 0);
