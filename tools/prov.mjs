// Provkör spelet i en riktig webbläsare i iPhone-mått (390 × 844): ny klubb, guiden steg för steg, alla menyer,
// en match (med halvtidsrutan) och matchrapporten. Skärmbilder i shots/prov/, konsolfel skrivs ut och ger exit 1.
//   node tools/prov.mjs [--sprak=de] [--bred]
import { createRequire } from 'node:module';
import fs from 'node:fs';
import { startServer } from './serve.mjs';

const require = createRequire(import.meta.url);
let pw; try { pw = require('playwright'); } catch { pw = require('C:/GamesProjects/toy-tycoon/node_modules/playwright'); }
const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || '').split('=')[1] || d;
const SPRAK = arg('sprak', 'sv'), BRED = process.argv.includes('--bred');
const OUT = `shots/prov${SPRAK === 'sv' ? '' : '-' + SPRAK}`;
fs.mkdirSync(OUT, { recursive: true });

const PORT = +(process.env.PP_PORT || 8975);
const srv = await startServer(PORT);
const browser = await pw.chromium.launch({ channel: 'msedge', args: ['--use-angle=d3d11'] }).catch(() => pw.chromium.launch());
const ctx = await browser.newContext({ viewport: BRED ? { width: 430, height: 932 } : { width: 390, height: 844 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true });
const page = await ctx.newPage();
const errors = [];
page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errors.push(`[${m.type()}] ${m.text()}`); });
page.on('pageerror', (e) => errors.push('[pageerror] ' + e.message));
let n = 0;
const shot = async (name) => { await page.waitForTimeout(250); await page.screenshot({ path: `${OUT}/${String(++n).padStart(2, '0')}-${name}.png` }); };
const tap = async (sel) => { await page.waitForSelector(sel, { timeout: 5000 }); await page.click(sel); await page.waitForTimeout(250); };

await page.goto(`http://localhost:${PORT}/index.html?sprak=${SPRAK}&testkop=1`);
await page.evaluate(() => localStorage.clear());
await page.goto(`http://localhost:${PORT}/index.html?sprak=${SPRAK}&testkop=1`);
await page.waitForSelector('#klubbnamn');
await shot('ny-klubb');
await page.fill('#klubbnamn', 'Ängsby FC');
await tap('[data-act=nat][data-n="SE"]');
await shot('ny-klubb-land');
await tap('#ny-nasta');
await tap('[data-act=pat][data-p="kvartar"]');
await tap('[data-act=farg][data-k="c1"]:nth-child(2)');
await shot('ny-klubb-troja');
await tap('#ny-nasta');
await tap('[data-act=form][data-i="5"]');
await tap('[data-act=sym][data-i="12"]');
await shot('ny-klubb-marke');
await tap('[data-act=start]');
await page.waitForTimeout(700);
await shot('guide-1-valkommen');
await tap('#guide [data-g=nasta]');
await shot('guide-2-laget');
await tap('#f-laget');
await shot('laget-trupp');
await tap('#lt-elva');
await shot('laget-uppstallning');
await tap('#ark .stang');
await shot('guide-spela');
await tap('#spela');
await page.waitForTimeout(800);
await shot('match-guide');
await tap('#guide [data-g=nasta]');
// ×4 och se matchen en stund
await tap('#m-fart'); await tap('#m-fart');
await page.waitForTimeout(3500);
await shot('match-spel');
// till halvtid
await page.waitForFunction(() => window.__pfc.G.match?.M.pauseHalf || window.__pfc.G.match?.M.done, null, { timeout: 60000 });
await page.waitForTimeout(400);
await shot('match-halvtid');
await tap('[data-act=vidare]');
await page.waitForTimeout(2500);
await shot('match-andra');
await tap('#m-slut');
await page.waitForSelector('#rapport-ok', { timeout: 15000 });
await shot('match-rapport');
const res = await page.evaluate(() => window.__pfc.G.S.lastMatch.score.join('-'));
await tap('#rapport-ok');
await page.waitForTimeout(500);
// notisfrågan efter första vinsten kan komma
if (await page.$('#ark.oppen')) { await shot('efter-match-ruta'); const nej = await page.$('#ark [data-act=nej]'); if (nej) await nej.click(); else await page.click('#ark .stang').catch(() => {}); await page.waitForTimeout(300); }
await shot('guide-bygg');
await tap('#f-bygg');
await shot('bygg');
await tap('#by-lang');
await shot('bygg-klar');
await tap('#ark .stang');
await tap('#f-traning');
await shot('traning');
await tap('#tr-avslut');
await shot('traning-pagar');
// guidens förklaringssteg (byggnaderna på ängen, sista steget) går vidare med Nästa
// (guiden väntar medan en lapp syns, så vänta in den en stund)
for (let i = 0, tom = 0; i < 12 && tom < 5; i++) { if (await page.$('#guide.pa [data-g=nasta]:visible')) { tom = 0; await tap('#guide [data-g=nasta]'); } else tom++; await page.waitForTimeout(500); }
await tap('#ark .stang');
await shot('klubben');
for (const [sel, name] of [['#f-varva', 'varva'], ['#f-tabell', 'tabell'], ['#b-gava', 'gava'], ['#b-butik', 'butik'], ['#b-inst', 'meny'], ['#b-fler', 'fler-spel']]) {
  await tap(sel); await page.waitForTimeout(name === 'fler-spel' ? 1500 : 200); await shot(name); await tap('#ark .stang');
}
// 0.2: träningsresultatet, trött lag, fel plats, spelarkortet, seriesystemet, landslaget, egen dräkt
await page.evaluate(() => { const S = window.__pfc.G.S; if (S.training) S.training.until = Date.now() - 1; });
await tap('#f-traning'); await tap('#tr-klar'); await shot('traning-resultat'); await tap('#ark .stang');
await page.evaluate(() => { const S = window.__pfc.G.S; for (const p of S.squad) p.fit = 0.6; S.fitTick = Date.now(); });
await tap('#spela'); await page.waitForTimeout(1300); await shot('trott-lag'); await tap('#ark .stang');
await page.evaluate(() => { const { G, sim } = window.__pfc, S = G.S; for (const p of S.squad) p.fit = 1; const mf = S.squad.find((p) => p.pos === 'MF' && !S.lineup.includes(p.id)) || S.squad.find((p) => p.pos === 'MF'); sim.swapLineup(S, 1, mf.id); G.persist(); });
await tap('#f-laget'); await tap('#lt-elva'); await shot('fel-plats'); await tap('#lt-trupp');
await tap('#ark [data-act=spelare]'); await shot('spelarkort'); await tap('#ark [data-act=dop]'); await shot('spelarkort-dop'); await tap('#ark .stang');
await tap('#f-tabell'); await tap('#ark [data-t=serier]'); await shot('seriesystemet');
await page.evaluate(() => document.querySelector('#ark .bladkropp').scrollTo(0, 99999)); await shot('seriesystemet-landslaget'); await tap('#ark .stang');
await page.evaluate(() => { const { G, sim } = window.__pfc, S = G.S; const p = S.squad[3]; p.att = p.def = p.pas = p.spd = 90; p.gk = 90; const cu = sim.nationalCall(S); window.__cu = cu; });
await page.evaluate(() => { const G = window.__pfc.G; window.__pfcCallupTest = true; });
await tap('#b-inst'); await tap('#ark [data-act=drakt]'); await shot('drakt'); await tap('#ark .stang');
// landslaget kallar efter omgång 5
await page.evaluate(() => { const { G } = window.__pfc, S = G.S; S.round = 4; S.cup.playedAt = [4]; for (const p of S.squad.slice(0, 3)) { p.att = p.def = p.pas = p.spd = 85; } for (const p of S.squad) p.fit = 1; G.persist(); G.refresh(); });
await tap('#spela'); await page.waitForTimeout(600); if (await page.$('#guide.pa [data-g=nasta]')) await tap('#guide [data-g=nasta]');
await tap('#m-slut'); await page.waitForSelector('#rapport-ok', { timeout: 15000 }); await tap('#rapport-ok'); await page.waitForTimeout(600);
await shot('landslaget-kallar');
if (await page.$('#ark.oppen')) await page.click('#ark .stang').catch(() => {});
const guide = await page.evaluate(() => JSON.parse(localStorage.getItem('pixelfc.guide') || '{}'));
console.log('resultat första matchen:', res, '· guiden:', JSON.stringify(guide));
console.log('skärmbilder:', OUT, `(${n} st)`);
const real = errors.filter((e) => !/favicon|ERR_NAME_NOT_RESOLVED|stats8|flerspel|Failed to load resource/i.test(e));
if (real.length) { console.log('KONSOLFEL:\n' + [...new Set(real)].join('\n')); }
else console.log('inga konsolfel');
await browser.close(); srv.close();
process.exit(real.length ? 1 : 0);
