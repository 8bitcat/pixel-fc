// Provkör akademin (s8) i en riktig webbläsare (390 × 844): akademins ruta från Värva och från byggnaden, inriktningen,
// dagens talang in i akademin, en talang upp till A-laget, sälja en talang, säsongsslutet med årets kull (även en
// guldtalang) och en gammal sparfil utan akademi. Skärmbilder i shots/akademi/, konsolfel ger exit 1.
//   PP_PORT=8988 node tools/akademi-prov.mjs [--sprak=sv]
import { createRequire } from 'node:module';
import fs from 'node:fs';
import { startServer } from './serve.mjs';

const require = createRequire(import.meta.url);
let pw; try { pw = require('playwright'); } catch { pw = require('C:/GamesProjects/toy-tycoon/node_modules/playwright'); }
const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || '').split('=')[1] || d;
const SPRAK = arg('sprak', 'sv');
const OUT = `shots/akademi${SPRAK === 'sv' ? '' : '-' + SPRAK}`;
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
const check = (ok, txt) => { if (!ok) errors.push('[test] ' + txt); else console.log('✓ ' + txt); };
const URL0 = `http://localhost:${PORT}/index.html?sprak=${SPRAK}&testkop=1`;
await page.goto(URL0);
await page.evaluate(() => { localStorage.clear(); localStorage.setItem('pixelfc.guide', JSON.stringify({ step: 99, done: true })); localStorage.setItem('pixelfc.tips', JSON.stringify({ n: 9, tryckt: true })); });
await page.goto(URL0);
await page.waitForFunction(() => window.__pfc?.ready);
const ladda = async () => { await page.goto(URL0); await page.waitForFunction(() => window.__pfc?.ready); await page.waitForTimeout(600); };
const stang = async () => { if (await page.$('#ark.oppen')) { await page.click('#ark .stang').catch(() => {}); await page.waitForTimeout(300); } };

// 1) en gammal sparfil utan akademi (som före s8): laddas, får akademin och dagens talang som förut
await page.evaluate(() => {
  const { sim } = window.__pfc;
  const S = sim.newGame({ name: 'Ängsby IF', nat: 'SE', kit: { shirt: 0x4c8a36, shirt2: 0xfff8ec, shorts: 0xfff8ec, socks: 0x4c8a36, pattern: 'stripes' }, crest: [1, 3] });
  delete S.akademi; S.buildings.akademi = 2; S.youth = { day: '', list: [] };
  localStorage.setItem('pixelfc.save', sim.serialize(S));
});
await ladda();
check(await page.evaluate(() => { const S = window.__pfc.G.S; return S.akademi?.fokus === 'jamn' && Array.isArray(S.akademi.list) && S.youth.list.length === 1; }), 'gammal sparfil: akademin skapas och dagens talang finns');

// 2) Värva → Akademin → akademins ruta
await tap('#f-varva'); await tap('#ark [data-t=akademi]'); await shot('varva-akademi');
await tap('#varva-akademi'); await shot('akademin-tom');
// dagens talang in i akademin
await tap('#ak-dag-in'); await shot('akademin-dagens-in');
check(await page.evaluate(() => window.__pfc.G.S.akademi.list.length === 1), 'dagens talang in i akademin');
// inriktningen: anfall
await tap('#ak-fokus-FW'); await shot('akademin-fokus-anfall');
check(await page.evaluate(() => window.__pfc.G.S.akademi.fokus === 'FW'), 'inriktningen byts till anfall');
await stang();

// 3) en klubb som spelat en stund: nivå 4, talanger i olika åldrar, en guldtalang
await page.evaluate(() => {
  const { G, sim } = window.__pfc, S = G.S;
  S.buildings.akademi = 4; S.cash = 50000;
  import('./js/game/akademi.js').then((AK) => {
    const r = Object.assign(() => Math.random(), { int: (a, b) => a + Math.floor(Math.random() * (b - a + 1)), pick: (a) => a[Math.floor(Math.random() * a.length)], chance: (p) => Math.random() < p, norm: () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5 });
    for (let i = 0; i < 6; i++) { const p = AK.talang(S, r, { age: 15 + (i % 4), gold: i === 2 }); p.id = 900000 + i; p.ak = { in: sim.ovr(p) - i, s: S.season, fjol: sim.ovr(p) - (i % 3), kull: i < 2 ? S.season : 0 }; S.akademi.list.push(p); }
    G.persist();
  });
});
await page.waitForTimeout(300);
// ett tryck på akademin på ängen öppnar akademins ruta
await page.evaluate(() => { import('./js/ui/skarmar.js').then((U) => U.tapPlace(window.__pfc.G, 'akademi')); });
await page.waitForSelector('#ark.oppen');
await shot('akademin-fran-byggnaden');
await page.evaluate(() => document.querySelector('#ark .bladkropp').scrollTo(0, 99999)); await shot('akademin-lista');
// tryck på en talang: förmågor och knappar
const id = await page.evaluate(() => window.__pfc.G.S.akademi.list.slice().sort((a, b) => b.pot - a.pot)[0].id);
await tap(`#ark .akrad [data-act=visa][data-id="${id}"]`); await shot('akademin-talang-oppen');
const fore = await page.evaluate(() => window.__pfc.G.S.squad.length);
await tap(`#ak-upp-${id}`); await shot('akademin-uppflyttad');
check(await page.evaluate(([id, fore]) => { const S = window.__pfc.G.S; return S.squad.length === fore + 1 && S.squad.some((p) => p.id === id) && !S.akademi.list.some((p) => p.id === id); }, [id, fore]), 'talangen flyttas upp till A-laget');
// sälja en talang
const id2 = await page.evaluate(() => window.__pfc.G.S.akademi.list[0].id);
const kassa = await page.evaluate(() => window.__pfc.G.S.cash);
await tap(`#ark .akrad [data-act=visa][data-id="${id2}"]`);
await tap(`#ark .akrad [data-act=salj][data-id="${id2}"]`); await shot('akademin-salj-fraga');
await tap('#ak-salj-ja'); await shot('akademin-sald');
check(await page.evaluate(([id2, kassa]) => { const S = window.__pfc.G.S; return S.cash > kassa && !S.akademi.list.some((p) => p.id === id2); }, [id2, kassa]), 'talangen säljs');
// sortera på utveckling
await tap('#ark .aksort [data-s=utv]'); await shot('akademin-sort-utveckling');
await stang();

// 4) säsongsslutet: årets kull med ceremoni (efter att 20-åringarna gått ut)
await page.evaluate(() => {
  const { G, sim } = window.__pfc, S = G.S;
  const p19 = S.akademi.list[0]; p19.age = 19;          // fyller 20 och går ut
  S.round = sim.ROUNDS; S.cup.alive = false; G.persist(); G.refresh();
});
await tap('#spela'); await page.waitForSelector('#ark.oppen'); await page.waitForTimeout(400);
await shot('sasongsslut');
await page.evaluate(() => document.querySelector('#ark .bladkropp').scrollTo(0, 99999)); await shot('sasongsslut-akademin');
check(await page.evaluate(() => !!document.querySelector('#ark .bladkropp')?.textContent.match(/20/)), 'säsongsslutet nämner 20-åringen');
await tap('#ark [data-act=ok]');
await page.waitForSelector('.kullgrid'); await page.waitForTimeout(2600);
await shot('arets-kull');
const kull = await page.evaluate(() => { const S = window.__pfc.G.S, k = S.akademi.kullar.at(-1); return { s: k.s, n: k.n, season: S.season, lv: S.buildings.akademi, unga: S.akademi.list.filter((p) => k.ids.includes(p.id)).every((p) => p.age <= 16) }; });
check(kull.s === kull.season && kull.n === kull.lv + 1 && kull.unga, `årets kull säsong ${kull.s}: ${kull.n} talanger på nivå ${kull.lv}`);
await tap('#kull-ok'); await page.waitForTimeout(500);
await shot('efter-kull-nya-mal');
check(await page.evaluate(() => document.querySelector('#ark.oppen .bladhuvud h2')?.textContent || ''), 'de nya målen visas efter kullen');
await stang();
// guldtalangen i ceremonin (sätts här, eftersom den kommer sällan)
await page.evaluate(() => { const S = window.__pfc.G.S, k = S.akademi.kullar.at(-1); const p = S.akademi.list.find((q) => q.id === k.ids[0]); p.gold = true; p.pot = Math.min(99, p.pot + 10); });
await page.evaluate(() => { import('./js/ui/akademi.js').then((A) => A.kullCeremoni(window.__pfc.G)); });
await page.waitForSelector('.kullkort.guld'); await page.waitForTimeout(2600);
await shot('arets-kull-guld');
await tap('#kull-ok');

// 5) sparfilen sparas och laddas igen med akademin
await page.evaluate(() => window.__pfc.G.persist());
const antal = await page.evaluate(() => window.__pfc.G.S.akademi.list.length);
await ladda();
check(await page.evaluate((a) => window.__pfc.G.S.akademi.list.length === a, antal), 'akademin finns kvar efter omladdning');

const real = errors.filter((e) => !/favicon|ERR_NAME_NOT_RESOLVED|stats8|flerspel|Failed to load resource/i.test(e));
console.log('skärmbilder:', OUT, `(${n} st)`);
if (real.length) console.log('FEL:\n' + [...new Set(real)].join('\n')); else console.log('inga konsolfel');
await browser.close(); srv.close();
process.exit(real.length ? 1 : 0);
