// Provkör arenans utbyggnad (s6) i en riktig webbläsare: klubbskärmen med alla nivåer 0–10 på läktarna och de nya
// byggnaderna (VIP-loge, storbildsskärm, museum, spelarhotell), Bygg-arket med låsta rader («Kräver …») och matchens
// arena på de högsta nivåerna. Skärmbilder i shots/arena/ (390 × 844 och 430 × 932), konsolfel ger exit 1.
//   PP_PORT=8986 node tools/arena-prov.mjs [--sprak=sv] [--bara=klubb,bygg,match]
import { createRequire } from 'node:module';
import fs from 'node:fs';
import { startServer } from './serve.mjs';

const require = createRequire(import.meta.url);
let pw; try { pw = require('playwright'); } catch { pw = require('C:/GamesProjects/toy-tycoon/node_modules/playwright'); }
const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || '').split('=')[1] || d;
const SPRAK = arg('sprak', 'sv'), BARA = arg('bara', '');
const OUT = `shots/arena${SPRAK === 'sv' ? '' : '-' + SPRAK}`;
fs.mkdirSync(OUT, { recursive: true });
const PORT = +(process.env.PP_PORT || 8986);
const srv = await startServer(PORT);
const browser = await pw.chromium.launch({ channel: 'msedge', args: ['--use-angle=d3d11'] }).catch(() => pw.chromium.launch());
const errors = [];
const del = (k) => !BARA || BARA.split(',').includes(k);
const URL0 = `http://localhost:${PORT}/index.html?sprak=${SPRAK}&testkop=1`;

for (const [W, H] of [[390, 844], [430, 932]]) {
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  const page = await ctx.newPage();
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errors.push(`[${W}][${m.type()}] ${m.text()}`); });
  page.on('pageerror', (e) => errors.push(`[${W}][pageerror] ` + e.message));
  page.on('response', (r) => { if (r.status() >= 400) errors.push(`[${W}][${r.status()}] ${r.url()}`); });
  const shot = async (name) => { await page.waitForTimeout(300); await page.screenshot({ path: `${OUT}/${W}-${name}.png` }); };
  const tap = async (sel) => { await page.waitForSelector(sel, { timeout: 5000 }); await page.click(sel); await page.waitForTimeout(250); };
  const stang = async () => { if (await page.$('#ark.oppen')) { await page.click('#ark .stang').catch(() => {}); await page.waitForTimeout(400); } };
  await page.goto(URL0);
  await page.evaluate(() => { localStorage.clear(); localStorage.setItem('pixelfc.guide', JSON.stringify({ step: 99, done: true })); localStorage.setItem('pixelfc.tips', JSON.stringify({ n: 9, tryckt: true })); });
  await page.goto(URL0);
  await page.waitForFunction(() => window.__pfc?.ready);
  // en klubb i serien `div` med alla byggnader på nivå `lvl` (de nya på `ny`) och mycket pengar
  const klubb = async (div, lvl, ny = 0, cash = 50e6) => {
    await page.evaluate(([div, lvl, ny, cash]) => {
      const { sim, G } = window.__pfc; G.S = null;
      const S = sim.newGame({ name: 'Ängsby IF', nat: 'SE', kit: { shirt: 0x4c8a36, shirt2: 0xfff8ec, shorts: 0xfff8ec, socks: 0x4c8a36, pattern: 'stripes' }, crest: [1, 3] });
      S.div = div; S.bestDiv = div; S.season = 8; S.cash = cash; S.fans = 60000; S.teams.find((t) => t.id === 'me').div = div;
      const ut = S.teams.find((t) => t.id !== 'me' && t.div === div); if (ut) ut.div = 4;
      S.history = [{ season: 1, div: 4, pos: 1, cup: true }, { season: 2, div: 3, pos: 1, cup: false }, { season: 3, div: 2, pos: 2, cup: true }, { season: 4, div: 1, pos: 1, cup: false }, { season: 5, div: 0, pos: 1, cup: true }];
      S.stats.titles = 3; S.stats.cups = 3; S.stats.promotions = 4;
      for (const k of Object.keys(S.buildings)) S.buildings[k] = Math.min(lvl, sim.BUILDINGS[k].cost.length);
      for (const k of sim.NYA || []) S.buildings[k] = Math.min(ny, sim.BUILDINGS[k].cost.length);
      localStorage.setItem('pixelfc.save', sim.serialize(S));
    }, [div, lvl, ny, cash]);
    await page.goto(URL0); await page.waitForFunction(() => window.__pfc?.ready); await page.waitForTimeout(900);
    for (let i = 0; i < 4 && await page.$('#ark.oppen'); i++) await stang();
    for (let i = 0; i < 3 && await page.$('#ruta.oppen [data-r=stang]'); i++) { await page.click('#ruta.oppen [data-r=stang]'); await page.waitForTimeout(300); }
  };
  const drag = async (dy) => { await page.mouse.move(W / 2, H / 2); await page.mouse.down(); await page.mouse.move(W / 2, H / 2 + dy, { steps: 8 }); await page.mouse.up(); await page.waitForTimeout(400); };
  if (del('klubb')) {
    for (const [div, lvl, ny] of [[0, 5, 0], [1, 7, 1], [0, 8, 2], [0, 10, 3]]) {
      await klubb(div, lvl, ny);
      await shot(`klubb-niva${lvl}-ny${ny}`);
      await drag(300); await shot(`klubb-niva${lvl}-ny${ny}-upp`);
      await drag(-600); await shot(`klubb-niva${lvl}-ny${ny}-ner`);
    }
  }
  if (del('bygg')) {
    // Byserien: de nya byggnaderna och nivå 6–10 står låsta
    await klubb(4, 2, 0, 5000);
    await tap('#f-bygg'); await shot('bygg-byserien');
    await page.evaluate(() => document.querySelector('#ark .bladkropp').scrollTo(0, 2000)); await shot('bygg-byserien-ner');
    await stang();
    // Pixelligan: bygg allt som går, en nivå i taget via knapparna, och se klubbskärmen växa
    await klubb(0, 5, 0);
    await tap('#f-bygg'); await shot('bygg-pixelligan');
    for (let varv = 0; varv < 130; varv++) {
      const b = await page.$('#ark [data-act=bygg].gron'); if (!b) break;
      await b.click(); await page.waitForTimeout(150);
    }
    await shot('bygg-pixelligan-allt');
    await page.evaluate(() => document.querySelector('#ark .bladkropp').scrollTo(0, 2000)); await shot('bygg-pixelligan-allt-ner');
    await stang(); await page.waitForTimeout(2600); await shot('klubb-efter-bygge');
    const S = await page.evaluate(() => window.__pfc.G.S.buildings);
    console.log(`[${W}] byggnader efter bygget: ${JSON.stringify(S)}`);
    // ett tryck på en ny byggnad öppnar Bygg med den överst
    const pos = await page.evaluate(async () => { const { SLOTS } = await import('/js/view/klubb.js'); const V = window.__pfc.G.club, s = SLOTS.museum; return s && V ? { x: (s.x + s.w / 2 - V.cam.x) * V.k / V.dpr, y: (s.y + s.h / 2 - V.cam.y) * V.k / V.dpr } : null; });
    if (pos) { await page.mouse.click(pos.x, pos.y); await page.waitForTimeout(500); await shot('tryck-museum'); await stang(); }
  }
  if (del('match')) {
    for (const lvl of [5, 10]) {
      await klubb(0, lvl, lvl > 5 ? 3 : 0);
      // fram till nästa hemmamatch, sedan utvilade (annars kommer rutan «Laget är trött»)
      await page.evaluate(() => { const { G, sim } = window.__pfc; const S = G.S; while (sim.nextMatch(S).type !== 'seasonEnd' && !sim.nextMatch(S).home) { const M = sim.prepareMatch(S); sim.playAll(M); sim.applyMatch(S, M); } for (const p of S.squad) { p.fit = 1; p.inj = 0; p.ban = 0; } S.fitTick = Date.now(); G.persist(); G.refresh(); });
      // kameraåkningen börjar vid läktaren bakom det övre målet: där syns långsidestribunen och storbildsskärmen
      await tap('#spela'); await page.waitForTimeout(150); await shot(`match-niva${lvl}-intro`);
      await page.waitForTimeout(2600); await shot(`match-niva${lvl}`);
      await page.goto(URL0); await page.waitForFunction(() => window.__pfc?.ready);
    }
  }
  await ctx.close();
}
await browser.close(); srv.close();
const real = errors.filter((e) => !/favicon|ERR_NAME_NOT_RESOLVED|stats8|flerspel|Failed to load resource/i.test(e));
if (real.length) { console.log('KONSOLFEL:\n' + real.join('\n')); process.exit(1); }
console.log('inga konsolfel');
