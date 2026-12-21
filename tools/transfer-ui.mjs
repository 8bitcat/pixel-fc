// Provkör transfermarknaden (s7) i en riktig webbläsare (390 × 844): bud och motbud på transferlistan, bud på en
// spelare i ett datorlag från lagkortet, datorlagets bud på din spelare, lån in och ut, kontrakt som går ut med
// påminnelse och förlängning, säsongsslutet och en gammal sparfil. Skärmbilder i shots/transfer/, fel ger exit 1.
//   PP_PORT=8987 node tools/transfer-ui.mjs [--sprak=sv] [--bara=bud,lag,erbj,lan,kontrakt,slut,gammal]
import { createRequire } from 'node:module';
import fs from 'node:fs';
import { startServer } from './serve.mjs';

const require = createRequire(import.meta.url);
let pw; try { pw = require('playwright'); } catch { pw = require('C:/GamesProjects/toy-tycoon/node_modules/playwright'); }
const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || '').split('=')[1] || d;
const SPRAK = arg('sprak', 'sv'), BARA = arg('bara', '');
const OUT = `shots/transfer${SPRAK === 'sv' ? '' : '-' + SPRAK}`;
fs.mkdirSync(OUT, { recursive: true });
const PORT = +(process.env.PP_PORT || 8987);
const srv = await startServer(PORT);
const browser = await pw.chromium.launch({ channel: 'msedge', args: ['--use-angle=d3d11'] }).catch(() => pw.chromium.launch());
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
const page = await ctx.newPage();
const errors = [];
page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errors.push(`[${m.type()}] ${m.text()}`); });
page.on('pageerror', (e) => errors.push('[pageerror] ' + e.message));
let n = 0;
const shot = async (name) => { await page.waitForTimeout(300); await page.screenshot({ path: `${OUT}/${String(++n).padStart(2, '0')}-${name}.png` }); };
const tap = async (sel) => { await page.waitForSelector(sel, { timeout: 6000 }); await page.click(sel); await page.waitForTimeout(250); };
const fel = (s) => { errors.push('[test] ' + s); console.log('FEL: ' + s); };
const URL0 = `http://localhost:${PORT}/index.html?sprak=${SPRAK}&testkop=1`;
await page.goto(URL0);
await page.evaluate(() => { localStorage.clear(); localStorage.setItem('pixelfc.guide', JSON.stringify({ step: 99, done: true })); localStorage.setItem('pixelfc.tips', JSON.stringify({ n: 9, tryckt: true })); });
await page.goto(URL0);
await page.waitForFunction(() => window.__pfc?.ready);
const nyKlubb = async (fix = '') => {
  await page.evaluate((fix) => { const { sim, G } = window.__pfc; G.S = null; const S = sim.newGame({ name: 'Ängsby IF', nat: 'SE', kit: { shirt: 0x4c8a36, shirt2: 0xfff8ec, shorts: 0xfff8ec, socks: 0x4c8a36, pattern: 'stripes' }, crest: [1, 3] }); S.mal.fira = []; if (fix) new Function('S', 'sim', fix)(S, sim); localStorage.setItem('pixelfc.save', sim.serialize(S)); }, fix);
  await page.goto(URL0); await page.waitForFunction(() => window.__pfc?.ready); await page.waitForTimeout(700);
  await page.evaluate(() => { const r = document.querySelector('#ruta.oppen [data-r=stang]'); if (r) r.click(); });
};
const del = (k) => !BARA || BARA.split(',').includes(k);
const stang = async () => { for (let i = 0; i < 3; i++) { if (await page.$('#ruta.oppen')) { await page.evaluate(() => { const d = document.getElementById('ruta'); d.classList.remove('oppen'); d.innerHTML = ''; }); } if (await page.$('#ark.oppen')) { await page.click('#ark .stang').catch(() => {}); await page.waitForTimeout(300); } } };
const S = (f, a) => page.evaluate(f, a);
// ett bud med reglaget: sätter värdet och skickar
const bjud = async (andel) => { await page.evaluate((a) => { const r = document.getElementById('bud-reglage'); r.value = a; r.dispatchEvent(new Event('input')); }, andel); await page.waitForTimeout(150); await tap('#bud-skicka'); };
const svarText = () => page.evaluate(() => (document.querySelector('#ruta.oppen .tips, #ruta.oppen .varning')?.textContent || (document.querySelector('#ruta.oppen') ? 'ruta' : 'stängd')).trim().slice(0, 80));

// ---------- bud och motbud på transferlistan ----------
if (del('bud')) {
  await nyKlubb('S.cash = 60000; S.stats.matches = 6;');
  await tap('#f-varva'); await shot('varva-flikar');
  await page.click('#ark .varvrad [data-act=visa]'); await page.waitForTimeout(400);
  await shot('spelarkort-bud');
  await tap('#pk-bud'); await shot('budruta');
  await tap('#bud-30'); await shot('budruta-30');
  const pid = await S(() => window.__pfc.G.S.transfers.list[0].id);
  await tap('#bud-skicka'); const s1 = await svarText(); console.log('bud −30 %:', s1); await shot('bud-svar1');
  // andra försöket: 88 %
  if (await page.$('#bud-reglage')) { await bjud(88); console.log('bud 88 %:', await svarText()); await shot('bud-svar2'); }
  if (!(await page.$('#bud-reglage')) && await page.$('#ruta.oppen')) await shot('bud-slut');
  const kvar = await S(() => window.__pfc.G.S.tr.bud);
  console.log('bud i dag:', JSON.stringify(kvar));
  await stang();
  // hitta ett motbud: buda 86 % på spelarna i tur och ordning, tills någon svarar med motbud, och anta det
  await tap('#f-varva');
  let motOk = false;
  for (let i = 0; i < 6 && !motOk; i++) {
    const rader = await page.$$('#ark .varvrad [data-act=visa]'); if (!rader[i]) break;
    await rader[i].click(); await page.waitForTimeout(300);
    await tap('#pk-bud');
    if (await page.$('#bud-reglage')) await bjud(86);
    if (await page.$('#bud-anta')) {
      await shot('motbud');
      const fore = await S(() => window.__pfc.G.S.cash), sq = await S(() => window.__pfc.G.S.squad.length);
      const mot = await page.$eval('#bud-anta', (b) => b.textContent);
      await tap('#bud-anta'); await page.waitForTimeout(400);
      const efter = await S(() => ({ cash: window.__pfc.G.S.cash, sq: window.__pfc.G.S.squad.length, kon: window.__pfc.G.S.squad.at(-1).kon }));
      console.log(`motbud ${mot}: kassa ${fore} → ${efter.cash}, trupp ${sq} → ${efter.sq}, kontrakt ${efter.kon}`);
      if (efter.sq !== sq + 1 || !(efter.kon >= 2)) fel('motbudet gav ingen spelare med kontrakt');
      await shot('motbud-kopt');
      motOk = true;
    } else { const t = await svarText(); console.log(`spelare ${i}: ${t}`); await stang(); await tap('#f-varva'); }
  }
  if (!motOk) console.log('(inget motbud i den här listan)');
  await stang();
  void pid;
}

// ---------- bud på en spelare i ett datorlag (lagkortet) ----------
if (del('lag')) {
  await nyKlubb('S.cash = 200000;');
  await tap('#f-tabell');
  await page.click('#ark [data-act=lag]:not([data-id=me])'); await page.waitForTimeout(400);
  await shot('lagkort');
  const lag = await S(() => +document.querySelector('#ark [data-act=aispelare]') && 0);
  void lag;
  await page.click('#ark [data-act=aispelare]'); await page.waitForTimeout(400);
  await shot('ai-spelare');
  const info = await S(() => ({ titel: document.querySelector('#ark .bladhuvud h2').textContent }));
  await tap('#ai-bud'); await shot('ai-budruta');
  await bjud(100);
  await page.waitForTimeout(500);
  const efter = await S(() => { const { G, sim } = window.__pfc, S = G.S, p = S.squad.at(-1); return { namn: p.fn + ' ' + p.ln, id: p.id, ut: S.tr.ut.ids, kon: p.kon }; });
  console.log('köpt ur datorlag:', JSON.stringify(efter), 'kort:', info.titel);
  if (efter.namn !== info.titel || efter.id >= 1000000 || !efter.ut.length) fel('köpet ur datorlaget gick fel');
  await shot('ai-kopt');
  await stang();
  // spelaren är borta ur lagets trupp
  const borta = await S(() => { const { G, sim } = window.__pfc, S = G.S, [lag, id] = S.tr.ut.ids[0].split(':').map(Number); return sim.aiSquad(S, lag).some((p) => p.id === id); });
  if (borta) fel('spelaren finns kvar i datorlagets trupp');
  await tap('#f-tabell'); await page.click('#ark [data-act=lag]:not([data-id=me])'); await page.waitForTimeout(300); await shot('lagkort-efter'); await stang();
}

// ---------- datorlaget vill köpa din spelare ----------
if (del('erbj')) {
  await nyKlubb('S.stats.matches = 8;');
  // naturligt: spela matcher tills ett bud kommer
  const nat = await S(() => { const { G, sim } = window.__pfc, S = G.S; let i = 0; for (; i < 40 && !S.tr.erbj && sim.nextMatch(S).type !== 'seasonEnd'; i++) { const M = sim.prepareMatch(S); sim.playAll(M); sim.applyMatch(S, M); } S.mal.fira = []; G.persist(); return { matcher: i, erbj: S.tr.erbj }; });
  console.log('naturligt bud efter', nat.matcher, 'matcher:', JSON.stringify(nat.erbj));
  if (!nat.erbj) fel('inget bud på 40 matcher');
  await page.goto(URL0); await page.waitForFunction(() => window.__pfc?.ready);
  for (let i = 0; i < 25 && !(await page.$('#erbj-ja')); i++) {
    if (i === 3) await shot('erbj-vantar');
    if (await page.$('#ark.oppen')) { const nej = await page.$('#ark [data-act=nej]'); if (nej) await nej.click(); else await page.click('#ark .stang').catch(() => {}); }
    else if (await page.$('#ruta.oppen [data-r=stang]') && !(await page.$('#erbj-ja'))) await page.click('#ruta.oppen [data-r=stang]');
    await page.waitForTimeout(600);
  }
  if (!(await page.$('#erbj-ja'))) fel('budrutan kom inte: ' + JSON.stringify(await S(() => ({ erbj: window.__pfc.G.S.tr.erbj, ark: document.querySelector('#ark.oppen h2')?.textContent, ruta: document.querySelector('#ruta.oppen')?.textContent?.slice(0, 60), scen: window.__pfc.G.scene }))));
  await shot('erbj-ruta');
  await page.evaluate(() => document.querySelector('#ruta > .panel')?.scrollTo?.(0, 999));
  await tap('#erbj-mer'); console.log('be om mer:', await svarText()); await shot('erbj-mer');
  if (await page.$('#erbj-ja')) {
    const fore = await S(() => ({ cash: window.__pfc.G.S.cash, n: window.__pfc.G.S.squad.length, e: window.__pfc.G.S.tr.erbj }));
    await tap('#erbj-ja'); await page.waitForTimeout(400);
    const efter = await S(() => { const { G, sim } = window.__pfc, S = G.S, x = S.tr.in[0]; return { cash: S.cash, n: S.squad.length, hos: x && sim.aiSquad(S, x.lag).some((p) => p._fran === 'salt') }; });
    console.log(`sålt: kassa ${fore.cash} → ${efter.cash} (+${efter.cash - fore.cash}), trupp ${fore.n} → ${efter.n}, syns hos köparen: ${efter.hos}`);
    if (efter.cash - fore.cash !== fore.e.pris || efter.n !== fore.n - 1 || !efter.hos) fel('försäljningen till datorlaget gick fel');
    await shot('erbj-salt');
  } else { console.log('laget drog sig ur'); await shot('erbj-drog'); await stang(); }
  // Värva → Kontrakt med ett bud som väntar
  await S(() => { const { G } = window.__pfc, S = G.S, p = S.squad.slice().sort((a, b) => window.__pfc.sim.ovr(b) - window.__pfc.sim.ovr(a))[0]; S.tr.erbj = { lag: S.teams.find((t) => t.div === 3).id, pid: p.id, pris: 2400, max: 2600, fragat: 0, utgar: S.stats.matches + 3, ny: false }; G.persist(); });
  await tap('#f-varva'); await tap('#varv-kontrakt'); await shot('kontrakt-flik-bud');
  await tap('#k-svara'); await shot('erbj-fran-flik'); await tap('#erbj-nej');
  if (await S(() => !!window.__pfc.G.S.tr.erbj)) fel('Neka tog inte bort budet');
  await stang();
}

// ---------- lån in och ut ----------
if (del('lan')) {
  await nyKlubb('S.cash = 30000; const u = S.squad.filter((p) => !S.lineup.includes(p.id) && p.pos !== "GK")[0]; u.age = 19; u.namnTest = 1;');
  await tap('#f-varva'); await tap('#varv-lan'); await shot('lan-flik');
  const fore = await S(() => ({ cash: window.__pfc.G.S.cash, n: window.__pfc.G.S.squad.length }));
  await tap('#ark [data-act=lan-in]'); await page.waitForTimeout(400);
  const efter = await S(() => { const S = window.__pfc.G.S, p = S.squad.find((q) => q.lan); return { cash: S.cash, n: S.squad.length, p: p && { lan: p.lan, w: window.__pfc.sim.wage(p), hel: window.__pfc.sim.wage({ ...p, lan: null }), kon: p.kon } }; });
  console.log('lån in:', JSON.stringify(efter), 'avgift', fore.cash - efter.cash);
  if (!efter.p || efter.n !== fore.n + 1 || Math.abs(efter.p.w * 2 - efter.p.hel) > 1) fel('lånet in gick fel');
  await shot('lan-in');
  await stang(); await tap('#f-varva'); await tap('#varv-lan'); await shot('lan-flik-inlanad');
  // låna ut den unga på bänken: Värva → Kontrakt → spelaren → Låna ut
  await tap('#varv-kontrakt');
  const uid = await S(() => window.__pfc.G.S.squad.find((p) => p.namnTest).id);
  await page.click(`#ark [data-act=k-spelare][data-id="${uid}"]`); await page.waitForTimeout(400);
  await page.evaluate(() => document.querySelector('#ark .bladkropp').scrollTo(0, 9999));
  await shot('spelarkort-lanut');
  await tap('#pk-lanut'); await shot('lanut-ruta'); await tap('#lanut-ja'); await page.waitForTimeout(300);
  const ut = await S(() => { const { G, sim } = window.__pfc, S = G.S, x = S.tr.utl[0]; return x && { lag: x.lag, hos: sim.aiSquad(S, x.lag).some((p) => p._fran === 'lan'), iTrupp: S.squad.some((p) => p.id === x.p.id) }; });
  console.log('lån ut:', JSON.stringify(ut));
  if (!ut || !ut.hos || ut.iTrupp) fel('lånet ut gick fel');
  await stang(); await tap('#f-varva'); await tap('#varv-lan'); await page.evaluate(() => document.querySelector('#ark .bladkropp').scrollTo(0, 0)); await shot('lan-flik-utlanad');
  // en inlånad kan inte säljas
  const kanSalja = await S(() => { const S = window.__pfc.G.S, p = S.squad.find((q) => q.lan); return window.__pfc.sim.sell(S, p.id); });
  if (kanSalja) fel('en inlånad spelare gick att sälja');
  await stang();
}

// ---------- kontrakt som går ut: påminnelsen, förlängningen ----------
if (del('kontrakt')) {
  await nyKlubb('S.round = 8; for (const f of S.fixtures.slice(0, 8)) for (const m of f) m.s = [1, 1]; const xi = S.squad.filter((p) => S.lineup.includes(p.id)); xi[3].kon = 1; xi[6].kon = 1; S.squad.find((p) => !S.lineup.includes(p.id)).kon = 1; S.stats.matches = 8;');
  await tap('#spela'); await page.waitForTimeout(500); await tap('#m-slut'); await page.waitForSelector('#rapport-ok', { timeout: 20000 });
  await tap('#rapport-ok'); await page.waitForTimeout(400);
  for (let i = 0; i < 20 && !(await page.$('#pam-visa')); i++) {
    if (await page.$('#ark.oppen')) { const nej = await page.$('#ark [data-act=nej]'); if (nej) await nej.click(); else await page.click('#ark .stang').catch(() => {}); }
    else if (await page.$('#erbj-nej')) await page.click('#erbj-nej');
    await page.waitForTimeout(600);
  }
  if (!(await page.$('#pam-visa'))) fel('påminnelsen om kontrakten kom inte');
  await shot('pam-ruta');
  await tap('#pam-visa'); await page.waitForTimeout(300); await shot('kontrakt-flik');
  const pid = await page.$eval('#ark [data-act=k-forl]', (b) => +b.dataset.id);
  const fore = await S(() => window.__pfc.G.S.squad.map((p) => ({ id: p.id, w: window.__pfc.sim.wage(p) })));
  await page.click(`#k-forl-${pid}`); await page.waitForTimeout(300); await shot('forlang-ruta');
  await tap('#forl-ja'); await page.waitForTimeout(300);
  const efter = await S((pid) => { const p = window.__pfc.G.S.squad.find((q) => q.id === pid); return { kon: p.kon, lonx: p.lonx, w: window.__pfc.sim.wage(p) }; }, pid);
  const w0 = fore.find((x) => x.id === pid).w;
  console.log(`förlängd: kontrakt ${efter.kon}, lön ${w0} → ${efter.w} (×${efter.lonx})`);
  if (!(efter.kon >= 2) || !(efter.w > w0)) fel('förlängningen gick fel');
  await shot('kontrakt-forlangd');
  await stang();
  // spelarkortet för en spelare vars kontrakt går ut
  const ut = await S(() => window.__pfc.G.S.squad.find((p) => p.kon === 1)?.id);
  if (ut) { await tap('#f-varva'); await tap('#varv-kontrakt'); await page.click(`#ark [data-act=k-spelare][data-id="${ut}"]`); await page.waitForTimeout(300); await page.evaluate(() => document.querySelector('#ark .bladkropp').scrollTo(0, 9999)); await shot('spelarkort-gar-ut'); await stang(); }
}

// ---------- säsongsslutet: kontrakt som går ut, lån tillbaka ----------
if (del('slut')) {
  await nyKlubb('S.cash = 30000;');
  await S(() => {
    const { G, sim } = window.__pfc, S = G.S;
    import('./js/game/transfer.js').then((TR) => {
      const u = S.squad.find((p) => !S.lineup.includes(p.id) && p.pos !== 'GK'); u.age = 19; TR.lanaUt(S, u.id);
      const x = TR.lanLista(S)[0]; if (x) TR.lanaIn(S, x.lag, x.p.id);
      const b = S.squad.filter((p) => !S.lineup.includes(p.id) && !p.lan); b[0].kon = 1; b[1].kon = 1;
      while (sim.nextMatch(S).type !== 'seasonEnd') { const M = sim.prepareMatch(S); sim.playAll(M); sim.applyMatch(S, M); }
      S.tr.erbj = null; S.tr.visaPam = false; S.mal.fira = []; G.persist(); G.refresh(); window.__klar = { utl: S.tr.utl.length, lan: S.squad.filter((p) => p.lan).length, n: S.squad.length };
    });
  });
  await page.waitForFunction(() => window.__klar); console.log('före säsongsslutet:', JSON.stringify(await S(() => window.__klar)));
  await tap('#spela'); await page.waitForTimeout(500);
  await page.evaluate(() => { const el = [...document.querySelectorAll('#ark .panel.nasta')].find((x) => /Transfer|kontrakt|contract/i.test(x.textContent)); el?.scrollIntoView({ block: 'center' }); });
  await shot('sasongsslut-transfer');
  const efter = await S(() => { const S = window.__pfc.G.S; return { utl: S.tr.utl.length, lan: S.squad.filter((p) => p.lan).length, n: S.squad.length, kon: S.squad.filter((p) => !p.star).every((p) => p.kon >= 1) }; });
  console.log('efter säsongsslutet:', JSON.stringify(efter));
  if (efter.utl || efter.lan || !efter.kon) fel('säsongsslutet hanterade inte lån och kontrakt');
  await stang();
}

// ---------- en gammal sparfil (före s7): inga kontrakt, inget S.tr ----------
if (del('gammal')) {
  await page.evaluate(() => { const { sim, G } = window.__pfc; G.S = null; const S = sim.newGame({ name: 'Gamla IF', nat: 'SE' }); delete S.tr; for (const p of S.squad) delete p.kon; localStorage.setItem('pixelfc.save', sim.serialize(S)); });
  await page.goto(URL0); await page.waitForFunction(() => window.__pfc?.ready); await page.waitForTimeout(600);
  const g = await S(() => { const S = window.__pfc.G.S; return { tr: !!S.tr, kon: S.squad.map((p) => p.kon).join('') }; });
  console.log('gammal sparfil:', JSON.stringify(g));
  if (!g.tr || /undefined|NaN/.test(g.kon) || g.kon.includes('1')) fel('den gamla sparfilen fick inga rimliga kontrakt');
  await tap('#f-varva'); await tap('#varv-kontrakt'); await shot('gammal-kontrakt'); await stang();
}

const real = errors.filter((e) => !/favicon|ERR_NAME_NOT_RESOLVED|stats8|flerspel|Failed to load resource/i.test(e));
console.log('skärmbilder:', OUT, `(${n} st)`);
if (real.length) console.log('FEL:\n' + [...new Set(real)].join('\n')); else console.log('inga konsolfel');
await browser.close(); srv.close();
process.exit(real.length ? 1 : 0);
