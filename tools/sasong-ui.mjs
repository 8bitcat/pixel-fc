// Provkör säsongsdelarna i en riktig webbläsare (390 × 844): säsongsmålen och dagens uppdrag, pokalskåpet,
// erbjudandet vid uppflyttning, personalen och kassorna. Skärmbilder i shots/sasong/, konsolfel ger exit 1.
//   PP_PORT=8988 node tools/sasong-ui.mjs [--sprak=sv] [--bara=klubb]
import { createRequire } from 'node:module';
import fs from 'node:fs';
import { startServer } from './serve.mjs';

const require = createRequire(import.meta.url);
let pw; try { pw = require('playwright'); } catch { pw = require('C:/GamesProjects/toy-tycoon/node_modules/playwright'); }
const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || '').split('=')[1] || d;
const SPRAK = arg('sprak', 'sv'), BARA = arg('bara', '');
const OUT = `shots/sasong${SPRAK === 'sv' ? '' : '-' + SPRAK}`;
fs.mkdirSync(OUT, { recursive: true });
const PORT = +(process.env.PP_PORT || 8988);
const srv = await startServer(PORT);
const browser = await pw.chromium.launch({ channel: 'msedge', args: ['--use-angle=d3d11'] }).catch(() => pw.chromium.launch());
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
const page = await ctx.newPage();
const errors = [];
page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errors.push(`[${m.type()}] ${m.text()}`); });
page.on('pageerror', (e) => errors.push('[pageerror] ' + e.message));
let n = 0;
const shot = async (name) => { await page.waitForTimeout(300); await page.screenshot({ path: `${OUT}/${String(++n).padStart(2, '0')}-${name}.png` }); };
const tap = async (sel) => { await page.waitForSelector(sel, { timeout: 5000 }); await page.click(sel); await page.waitForTimeout(250); };
const URL0 = `http://localhost:${PORT}/index.html?sprak=${SPRAK}&testkop=1`;
await page.goto(URL0);
await page.evaluate(() => { localStorage.clear(); localStorage.setItem('pixelfc.guide', JSON.stringify({ step: 99, done: true })); localStorage.setItem('pixelfc.tips', JSON.stringify({ n: 9, tryckt: true })); });
await page.goto(URL0);
await page.waitForFunction(() => window.__pfc?.ready);
// en klubb utan guiden: sparfilen skrivs direkt och sidan laddas om (som en spelare som redan spelat)
const nyKlubb = async (fix = '') => {
  await page.evaluate((fix) => { const { sim, G } = window.__pfc; G.S = null; const S = sim.newGame({ name: 'Ängsby IF', nat: 'SE', kit: { shirt: 0x4c8a36, shirt2: 0xfff8ec, shorts: 0xfff8ec, socks: 0x4c8a36, pattern: 'stripes' }, crest: [1, 3] }); if (fix) new Function('S', 'sim', fix)(S, sim); localStorage.setItem('pixelfc.save', sim.serialize(S)); }, fix);
  await page.goto(URL0); await page.waitForFunction(() => window.__pfc?.ready); await page.waitForTimeout(600);
};
const del = (k) => !BARA || BARA.split(',').includes(k);
const stang = async () => { if (await page.$('#ark.oppen')) { await page.click('#ark .stang').catch(() => {}); await page.waitForTimeout(300); } };
const spelaTillSlut = async () => { await tap('#spela'); await page.waitForTimeout(500); await tap('#m-slut'); await page.waitForSelector('#rapport-ok', { timeout: 20000 }); };

// ---------- s1: säsongsmålen och dagens uppdrag ----------
if (del('mal')) {
  await nyKlubb();
  await shot('klubb-ny');
  await tap('#b-mal');
  await shot('mal-ruta');
  // ett uppdrag klart (spela en match) och ett mål klart (fansen), firandet på klubbskärmen
  await stang();
  await page.evaluate(() => { const { G } = window.__pfc, S = G.S; const g = S.mal.lista.find((x) => x.typ !== 'plac'); g.typ = 'fans'; g.need = S.fans + 10; delete g.b; G.persist(); });
  await spelaTillSlut();
  await shot('mal-rapport');
  await tap('#rapport-ok'); await page.waitForTimeout(400);
  for (let i = 0; i < 3 && await page.$('#ark.oppen'); i++) { const nej = await page.$('#ark [data-act=nej]'); if (nej) await nej.click(); else await stang(); await page.waitForTimeout(400); }
  await page.evaluate(() => { const { G } = window.__pfc; G.S.fans += 30; window.__pfc.sim.tick(G.S); import('./js/game/mal.js').then((M) => M.kolla(G.S)); });
  // firandet kommer när klubbskärmen är lugn: stäng det som hann öppnas (erbjudandet, notisfrågan) tills det syns
  for (let i = 0; i < 30 && !(await page.$('#fira-ok')); i++) {
    if (await page.$('#ark.oppen')) await stang();
    else if (!(await page.$('#fira-ok')) && await page.$('#ruta.oppen [data-r=stang]')) await page.click('#ruta.oppen [data-r=stang]');
    await page.waitForTimeout(600);
  }
  if (!(await page.$('#fira-ok'))) errors.push('[test] firandet syntes inte: ' + JSON.stringify(await page.evaluate(() => ({ fira: window.__pfc.G.S.mal.fira, ark: !!document.querySelector('#ark.oppen'), ruta: document.querySelector('#ruta.oppen')?.textContent?.slice(0, 80) }))));
  await page.waitForTimeout(500);
  await shot('mal-firande');
  if (await page.$('#fira-ok')) await tap('#fira-ok');
  for (let i = 0; i < 6; i++) { await page.waitForTimeout(1500); if (await page.$('#fira-ok')) await tap('#fira-ok'); }
  await tap('#b-mal');
  await shot('mal-ruta-klar');
  const hamta = await page.$('[id^=upp-hamta-]');
  if (hamta) { await hamta.click(); await page.waitForTimeout(300); await shot('mal-hamtat'); }
  await stang();
  // säsongsslutet med målen och de nya målen vid säsongsstart
  await page.evaluate(() => { const { G, sim } = window.__pfc, S = G.S; while (sim.nextMatch(S).type !== 'seasonEnd') { const M = sim.prepareMatch(S); sim.playAll(M); sim.applyMatch(S, M); } S.mal.fira = []; G.persist(); G.refresh(); });
  await tap('#spela'); await page.waitForTimeout(500);
  await shot('sasongsslut');
  await page.evaluate(() => document.querySelector('#ark .bladkropp').scrollTo(0, 400)); await shot('sasongsslut-mal');
  await tap('#ark [data-act=ok]'); await page.waitForTimeout(500);
  await shot('nya-mal');
  await tap('#mal-ok');
}
// ---------- s3: pokalskåpet ----------
if (del('pokal')) {
  await nyKlubb("S.history = [{ season: 1, div: 4, pos: 1, cup: true, gf: 31, ga: 9, pts: 35 }, { season: 2, div: 3, pos: 2, cup: false, gf: 24, ga: 12, pts: 29 }, { season: 3, div: 2, pos: 1, cup: true, gf: 28, ga: 10, pts: 33 }, { season: 4, div: 1, pos: 5, cup: false }]; S.season = 5; S.div = 1; for (const k of Object.keys(S.buildings)) S.buildings[k] = 3;");
  await shot('pokal-klubb');
  // fem matcher ger rekord och legendarer
  await page.evaluate(() => { const { G, sim } = window.__pfc, S = G.S; for (let i = 0; i < 5; i++) { const M = sim.prepareMatch(S); sim.playAll(M); sim.applyMatch(S, M); } const p = S.squad.find((q) => !S.lineup.includes(q.id)); sim.sell(S, p.id); S.mal.fira = []; G.persist(); });
  // tryck på skåpet på ängen
  const pos = await page.evaluate(() => { const { G } = window.__pfc, V = G.club, k = V.k, dpr = V.dpr; return { x: (52 + 11 - V.cam.x) * k / dpr, y: (294 + 16 - V.cam.y) * k / dpr }; });
  await page.mouse.click(pos.x, pos.y); await page.waitForTimeout(400);
  await shot('pokal-pokaler');
  await page.evaluate(() => document.querySelector('#ark .bladkropp').scrollTo(0, 9999)); await shot('pokal-sasonger');
  await tap('#pk-rekord'); await shot('pokal-rekord');
  await tap('#pk-legender'); await shot('pokal-legender');
  await stang();
  await tap('#f-tabell'); await tap('#ark [data-t=hist]'); await shot('tabell-historik'); await stang();
  // tomt skåp (ny klubb)
  await nyKlubb(); await page.mouse.click(pos.x, pos.y); await page.waitForTimeout(400); await shot('pokal-tomt'); await stang();
}

// ---------- p5: erbjudandet vid uppflyttning ----------
if (del('upp')) {
  await nyKlubb();
  // spela fram till säsongsslutet, se till att klubben vinner serien och att sista matchen var en förlust
  await page.evaluate(() => { const { G, sim } = window.__pfc, S = G.S; while (sim.nextMatch(S).type !== 'seasonEnd') { const M = sim.prepareMatch(S); sim.playAll(M); sim.applyMatch(S, M); } S.table.me.pts += 60; S.lastMatch = { ...S.lastMatch, win: false, draw: false }; S.mal.fira = []; G.persist(); G.refresh(); });
  await tap('#spela'); await page.waitForTimeout(500);
  await shot('upp-sasongsslut');
  await tap('#ark [data-act=ok]'); await page.waitForTimeout(500);
  await tap('#mal-ok'); await page.waitForTimeout(3500);
  const efterForlust = await page.evaluate(() => ({ butik: !!document.querySelector('#upp-erbj'), upp: JSON.parse(localStorage.getItem('pixelfc.upp') || '{}') }));
  if (efterForlust.butik || efterForlust.upp.vantar !== 3) errors.push('[test] erbjudandet visades efter en förlust eller väntar inte: ' + JSON.stringify(efterForlust));
  await shot('upp-efter-forlust');
  // nästa match blir inte en förlust: erbjudandet kommer
  await page.evaluate(() => { const { G } = window.__pfc; G.S.lastMatch = { ...G.S.lastMatch, win: true }; G.persist(); });
  await page.waitForSelector('#upp-erbj', { timeout: 8000 }); await page.waitForTimeout(400);
  await shot('upp-erbjudande');
  const fore = await page.evaluate(() => window.__pfc.G.S.cash);
  await tap('#upp-kop-coach'); await page.waitForTimeout(600);
  const efter = await page.evaluate(() => ({ cash: window.__pfc.G.S.cash, upp: JSON.parse(localStorage.getItem('pixelfc.upp')), panel: !!document.querySelector('#upp-erbj') }));
  if (efter.cash - fore !== 10000 || !efter.upp.aktiv.kopt || efter.panel) errors.push('[test] bonusen kom inte rätt: ' + JSON.stringify({ fore, ...efter }));
  console.log(`bonus: ${fore} → ${efter.cash} (+${efter.cash - fore})`);
  await shot('upp-kopt');
  await stang();
  // samma serie igen ger inget nytt erbjudande
  const igen = await page.evaluate(() => import('./js/uppflytt.js').then((U) => U.uppflyttad(3)));
  if (igen) errors.push('[test] erbjudandet kom två gånger för samma serie');
}

// ---------- s2: personalen ----------
if (del('personal')) {
  await nyKlubb('S.cash = 12000; S.personal.fys = 2;');
  await tap('#f-bygg'); await tap('#byggflik-personal');
  await shot('personal');
  const fore = await page.evaluate(() => window.__pfc.G.S.cash);
  await tap('#pe-tranare'); await page.waitForTimeout(300);
  const efter = await page.evaluate(() => ({ cash: window.__pfc.G.S.cash, p: window.__pfc.G.S.personal }));
  if (fore - efter.cash !== 1500 || efter.p.tranare !== 1) errors.push('[test] anställningen gick fel: ' + JSON.stringify({ fore, ...efter }));
  await shot('personal-anstalld');
  await stang();
  await spelaTillSlut();
  await page.evaluate(() => document.querySelector('#ark .bladkropp').scrollTo(0, 9999));
  await shot('personal-rapport');
  const lon = await page.evaluate(() => window.__pfc.G.S.lastMatch.money);
  if (lon.staff !== 105) errors.push('[test] personalens lön blev ' + lon.staff);
  await tap('#rapport-ok');
}

// ---------- p7: kassorna växer med serien ----------
if (del('kassor')) {
  for (const [div, mul] of [[4, 1], [1, 4]]) {
    await nyKlubb(`S.div = ${div}; S.teams.find((t) => t.id === 'me').div = ${div};`);
    await tap('#b-butik'); await page.waitForTimeout(300);
    await page.evaluate(() => document.querySelector('#bu-kassa1')?.scrollIntoView({ block: 'center' }));
    await shot('kassor-serie' + div);
    const fore = await page.evaluate(() => window.__pfc.G.S.cash);
    await page.click('#bu-kassa1 [data-act=kop]'); await page.waitForTimeout(500);
    const efter = await page.evaluate(() => window.__pfc.G.S.cash);
    console.log(`serie ${div}: Liten kassa gav ${efter - fore}`);
    if (efter - fore !== 10000 * mul) errors.push(`[test] Liten kassa i serie ${div} gav ${efter - fore}, väntat ${10000 * mul}`);
    await stang();
  }
}

const real = errors.filter((e) => !/favicon|ERR_NAME_NOT_RESOLVED|stats8|flerspel|Failed to load resource/i.test(e));
console.log('skärmbilder:', OUT, `(${n} st)`);
if (real.length) console.log('KONSOLFEL:\n' + [...new Set(real)].join('\n')); else console.log('inga konsolfel');
await browser.close(); srv.close();
process.exit(real.length ? 1 : 0);
