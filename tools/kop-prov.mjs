// Provkör p8 Månadens klubbpass och p9 Dräkter, bollar och arenor i en riktig webbläsare (390 × 844).
//   PP_PORT=8987 node tools/kop-prov.mjs [--sprak=sv] [--bara=pass,kosm,native]
// pass:   passpoäng från en match, steg, hämta gratis, låst betald rad, låtsat köp (?testkop=1), hämta allt, guldspelaren,
//         full trupp, dräkten och märket, ny månad (stegen nollas, märken och dräkter finns kvar), gamla sparfiler
// kosm:   köp de tre paketen, välj dräkt, boll och arenatema, bollen och temat i matchen och på klubbskärmen
// native: låtsad StoreKit (window.Capacitor): utan nya produkter «Kommer snart» och inga köpknappar, med produkterna
//         priser, köp via StoreKit, och «Återställ köp» som ger tillbaka paketen men inte klubbpasset (förbrukningsköp)
// Skärmbilder i shots/kop[-<språk>]/. Konsolfel eller ett misslyckat villkor ger exit 1.
import { createRequire } from 'node:module';
import fs from 'node:fs';
import { startServer } from './serve.mjs';

const require = createRequire(import.meta.url);
let pw; try { pw = require('playwright'); } catch { pw = require('C:/GamesProjects/toy-tycoon/node_modules/playwright'); }
const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || '').split('=')[1] || d;
const SPRAK = arg('sprak', 'sv'), BARA = arg('bara', '');
const OUT = `shots/kop${SPRAK === 'sv' ? '' : '-' + SPRAK}`;
fs.mkdirSync(OUT, { recursive: true });
const PORT = +(process.env.PP_PORT || 8987);
const srv = await startServer(PORT);
const browser = await pw.chromium.launch({ channel: 'msedge', args: ['--use-angle=d3d11'] }).catch(() => pw.chromium.launch());
const errors = [], fel = [];
const ok = (villkor, text) => { console.log(`${villkor ? '✓' : '✗'} ${text}`); if (!villkor) fel.push(text); };
const del = (k) => !BARA || BARA.split(',').includes(k);
let n = 0;

async function sida(native = null) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  const page = await ctx.newPage();
  await page.route('https://stats.8bitcat.io/**', (r) => r.fulfill({ status: 204, body: '' }));
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errors.push(`[${m.type()}] ${m.text()}`); });
  page.on('pageerror', (e) => errors.push('[pageerror] ' + e.message));
  if (native) await page.addInitScript(native);
  const P = { page };
  P.url = `http://localhost:${PORT}/index.html?sprak=${SPRAK}${native ? '' : '&testkop=1'}`;
  P.shot = async (name) => { await page.waitForTimeout(300); await page.screenshot({ path: `${OUT}/${String(++n).padStart(2, '0')}-${name}.png` }); };
  P.tap = async (sel) => { await page.waitForSelector(sel, { timeout: 5000 }); await page.click(sel); await page.waitForTimeout(250); };
  P.stang = async () => { for (let i = 0; i < 3 && await page.$('#ark.oppen'); i++) { await page.click('#ark .stang').catch(() => {}); await page.waitForTimeout(300); } };
  P.ev = (f, a) => page.evaluate(f, a);
  P.nyKlubb = async (fix = '', rensa = true) => {
    await page.goto(P.url);
    await page.evaluate(({ fix, rensa }) => {
      if (rensa) localStorage.clear();
      localStorage.setItem('pixelfc.guide', JSON.stringify({ step: 99, done: true })); localStorage.setItem('pixelfc.tips', JSON.stringify({ n: 9, tryckt: true }));
      const { sim, G } = window.__pfc; G.S = null;
      const S = sim.newGame({ name: 'Ängsby IF', nat: 'SE', kit: { shirt: 0x4c8a36, shirt2: 0xfff8ec, shorts: 0xfff8ec, socks: 0x4c8a36, pattern: 'stripes' }, crest: [1, 3] });
      if (fix) new Function('S', 'sim', fix)(S, sim);
      localStorage.setItem('pixelfc.save', sim.serialize(S));
    }, { fix, rensa });
    await page.goto(P.url); await page.waitForFunction(() => window.__pfc?.ready); await page.waitForTimeout(700);
    await P.stang();
  };
  P.spelaTillSlut = async () => {
    await P.tap('#spela'); await page.waitForTimeout(400);
    if (await page.$('#ark [data-act=ja]')) await P.tap('#ark [data-act=ja]');
    await P.tap('#m-slut'); await page.waitForSelector('#rapport-ok', { timeout: 20000 });
    await P.tap('#rapport-ok'); await page.waitForTimeout(500);
    for (let i = 0; i < 4 && (await page.$('#ark.oppen') || await page.$('#ruta.oppen')); i++) {
      const nej = await page.$('#ark [data-act=nej]'); if (nej) await nej.click(); else if (await page.$('#ark.oppen')) await P.stang(); else await page.click('#ruta.oppen [data-r=stang]').catch(() => {});
      await page.waitForTimeout(400);
    }
  };
  P.butik = async (k) => { await P.ev((k) => { window.__pfc.G.refresh(); }, k); await P.tap('#b-butik'); await page.waitForTimeout(400); if (k) await P.ev((k) => document.getElementById('bu-' + k)?.scrollIntoView({ block: 'center' }), k); };
  P.ctx = ctx;
  return P;
}

// ---------- p8 klubbpasset ----------
if (del('pass')) {
  const P = await sida(), page = P.page;
  await P.nyKlubb();
  ok(await P.ev(() => window.__pfc.pass.L.p === 0 && window.__pfc.pass.steg() === 0), 'ny klubb: passet på steg 0');
  await P.tap('#b-mal'); await P.shot('mal-med-passet');
  await P.tap('#mal-pass'); await P.shot('pass-start');
  await P.stang();
  // en match ger passpoäng (20, och 15 till vid vinst)
  await P.spelaTillSlut();
  const efter = await P.ev(() => ({ p: window.__pfc.pass.L.p, win: window.__pfc.G.S.stats.wins }));
  ok(efter.p === 20 + (efter.win ? 15 : 0), `en match gav passpoäng: ${efter.p} (vinster ${efter.win})`);
  // ett hämtat uppdrag ger 25
  const upp = await P.ev(() => { const { G } = window.__pfc, S = G.S, i = S.uppdrag.lista.findIndex((u) => u.klar && !u.hamtad); return i; });
  if (upp >= 0) { const fore = await P.ev(() => window.__pfc.pass.L.p); await P.tap('#b-mal'); await P.tap(`#upp-hamta-${upp}`); const nu = await P.ev(() => window.__pfc.pass.L.p); ok(nu - fore === 25, `hämtat uppdrag gav ${nu - fore} passpoäng`); await P.stang(); }
  // fler poäng: till steg 6
  await P.ev(() => { const L = window.__pfc.pass.L; window.__pfc.pass.poang('mal', Math.ceil((6 * 150 - L.p) / 60)); });
  ok(await P.ev(() => window.__pfc.pass.steg() === 6), 'steg 6 efter fler passpoäng');
  ok(await P.ev(() => !!document.querySelector('#b-mal .prick')) || (await page.waitForTimeout(800), await P.ev(() => !!document.querySelector('#b-mal .prick'))), 'pricken på Mål när något kan hämtas');
  await P.tap('#b-mal'); await P.tap('#mal-pass'); await page.waitForTimeout(400);
  await P.shot('pass-steg6');
  // gratis: steg 2 (index 1)
  const kr0 = await P.ev(() => window.__pfc.G.S.cash);
  await P.tap('#pass-fri-1');
  const kr1 = await P.ev(() => window.__pfc.G.S.cash);
  ok(kr1 - kr0 === 200, `gratis steg 2 gav ${kr1 - kr0} (väntat 200 i Byserien)`);
  ok(!(await page.$('#pass-bet-0')), 'betald rad låst utan köp (ingen Hämta-knapp)');
  ok(await P.ev(() => window.__pfc.pass.hamta(window.__pfc.G.S, 'bet', 0).fel === 'betala'), 'betald belöning utan köp → fel betala');
  ok(await P.ev(() => window.__pfc.pass.hamta(window.__pfc.G.S, 'fri', 9).fel === 'last'), 'steg 10 inte nått → låst');
  // köpet (låtsat): den betalda raden låses upp för månaden
  await P.ev(() => document.getElementById('pass-kop')?.scrollIntoView({ block: 'center' }));
  await P.shot('pass-kop');
  await P.tap('#pass-kopknapp'); await page.waitForTimeout(400);
  const kopt = await P.ev(() => ({ aktiv: window.__pfc.pass.betald(), kop: JSON.parse(localStorage.getItem('pixelfc.kop')).pass }));
  ok(kopt.aktiv, 'köpt: den betalda raden är upplåst ' + JSON.stringify(kopt.kop));
  ok(await P.ev(async () => (await import('./js/shop.js')).buy('klubbpass')) === 'owned', 'samma månad igen → owned (köps inte två gånger)');
  await P.shot('pass-kopt');
  const kr2 = await P.ev(() => window.__pfc.G.S.cash);
  await P.tap('#pass-allt'); await page.waitForTimeout(300);
  const kr3 = await P.ev(() => window.__pfc.G.S.cash);
  ok(kr3 - kr2 === 540 + 580 + 620 + 660 + 700 + 740 + 250 + 300, `hämta allt: +${kr3 - kr2} (6 betalda och 2 gratis)`);
  // guldspelaren på steg 10 med full trupp, sedan med plats
  await P.ev(() => { window.__pfc.pass.poang('mal', 40); });
  ok(await P.ev(() => window.__pfc.pass.steg() === 20), 'steg 20 (taket)');
  const full = await P.ev(() => { const { G, sim, pass } = window.__pfc, S = G.S; const extra = []; while (S.squad.length < 22) { const p = JSON.parse(JSON.stringify(S.squad[S.squad.length - 1])); p.id = 900000 + S.squad.length; S.squad.push(p); extra.push(p.id); } const r = pass.hamta(S, 'bet', 9); S.squad = S.squad.filter((p) => !extra.includes(p.id)); return r.fel; });
  ok(full === 'full', 'guldspelaren med full trupp → väntar (fel full)');
  const n0 = await P.ev(() => window.__pfc.G.S.squad.length);
  await P.stang(); await P.tap('#b-mal'); await P.tap('#mal-pass'); await page.waitForTimeout(300);
  await P.tap('#pass-bet-9');
  const guld = await P.ev(() => { const S = window.__pfc.G.S; const p = S.squad[S.squad.length - 1]; return { n: S.squad.length, gold: p.gold, kon: p.kon }; });
  ok(guld.n === n0 + 1 && guld.gold && guld.kon >= 2, `guldspelaren kom till truppen (${JSON.stringify(guld)})`);
  await P.shot('pass-guld');
  await P.tap('#pass-allt'); await page.waitForTimeout(300);
  const L = await P.ev(() => ({ ...window.__pfc.pass.L, kan: window.__pfc.pass.attHamta() }));
  ok(L.fri.length === 10 && L.bet.length === 20 && L.marken.length === 1 && L.drakter.length === 1, `allt hämtat: fri ${L.fri.length}/10, bet ${L.bet.length}/20, märken ${L.marken}, dräkter ${L.drakter}`);
  await P.ev(() => document.querySelector('#ark .bladkropp').scrollTo(0, 99999)); await P.shot('pass-klart-marken');
  await P.stang(); await page.waitForTimeout(600);
  ok(await P.ev(() => !!document.querySelector('#h-crest .marke')), 'märket syns vid klubbmärket överst');
  await P.shot('klubb-med-marke');
  // månadens dräkt i Meny → Dräkt och märke (utan Dräktpaketet)
  await P.tap('#b-inst'); await P.tap('#ark [data-act=drakt]'); await page.waitForTimeout(300);
  await P.shot('drakt-manad');
  await P.tap('#ark [data-act=sardrakt][data-man]'); await P.tap('#ark [data-act=spara]'); await page.waitForTimeout(400);
  ok(await P.ev(() => window.__pfc.G.S.club.kit.pattern === 'manad'), 'månadens dräkt vald och sparad');
  await P.ev(() => { const { G } = window.__pfc; G.S.club.kit = { shirt: 0xd8a030, shirt2: 0x284a88, shorts: 0x284a88, socks: 0xd8a030, pattern: 'stjarna' }; });
  await P.tap('#b-inst'); await P.tap('#ark [data-act=drakt]'); await page.waitForTimeout(300);
  await P.tap('#ark [data-act=sardrakt][data-id=rutor]'); await page.waitForTimeout(500);
  ok(await P.ev(() => !!document.querySelector('#ark.oppen #bu-drakter')), 'låst dräkt öppnar butiken på Dräktpaketet');
  await P.shot('butik-drakter-fokus');
  await P.stang();
  // ny månad: stegen och de hämtade nollas, köpet gäller inte, märken och dräkter finns kvar
  await P.ev(() => { const x = JSON.parse(localStorage.getItem('pixelfc.pass')); x.man = '2026-11'; localStorage.setItem('pixelfc.pass', JSON.stringify(x)); const k = JSON.parse(localStorage.getItem('pixelfc.kop')); k.pass = { '2026-11': true }; localStorage.setItem('pixelfc.kop', JSON.stringify(k)); });
  await page.goto(P.url); await page.waitForFunction(() => window.__pfc?.ready); await page.waitForTimeout(600); await P.stang();
  await P.tap('#b-mal'); await P.tap('#mal-pass'); await page.waitForTimeout(300);
  const ny = await P.ev(() => ({ ...window.__pfc.pass.L, betald: window.__pfc.pass.betald() }));
  ok(ny.p === 0 && !ny.fri.length && !ny.bet.length && !ny.betald && ny.marken.length === 1 && ny.drakter.length === 1, `ny månad: ${JSON.stringify(ny)}`);
  await P.shot('pass-ny-manad');
  await P.stang();
  // gammal sparfil (före passet) och en sparfil från en högre serie: mynten skalar med serien
  await P.nyKlubb('S.div = 1;');
  await P.ev(() => { window.__pfc.pass.poang('mal', 5); });
  const krR = await P.ev(() => { const S = window.__pfc.G.S, a = S.cash; window.__pfc.pass.hamta(S, 'fri', 1); return S.cash - a; });
  ok(krR === 800, `Riksettan: gratis steg 2 gav ${krR} (200 × 4)`);
  await P.ctx.close();
}

// ---------- p9 utseendet ----------
if (del('kosm')) {
  const P = await sida(), page = P.page;
  await P.nyKlubb('for (const k of ["lang","kort","ljus"]) S.buildings[k] = 2; S.fans = 400;');
  await P.butik('drakter'); await P.shot('butik-utseende');
  for (const k of ['drakter', 'bollar', 'arenor']) { await P.ev((k) => document.querySelector(`#bu-${k} [data-act=kop]`).scrollIntoView({ block: 'center' }), k); await P.tap(`#bu-${k} [data-act=kop]`); await page.waitForTimeout(300); }
  const own = await P.ev(() => JSON.parse(localStorage.getItem('pixelfc.kop')).own);
  ok(own.drakter && own.bollar && own.arenor, 'köpt: ' + JSON.stringify(own));
  await P.shot('butik-utseende-kopt');
  await P.tap('#bu-drakter [data-act=valj]'); await page.waitForTimeout(300);
  await P.shot('drakt-sarskilda');
  await P.tap('#ark [data-act=sardrakt][data-id=stjarna]'); await P.shot('drakt-guldstjarnan');
  await P.tap('#ark [data-act=spara]'); await page.waitForTimeout(400);
  ok(await P.ev(() => window.__pfc.G.S.club.kit.pattern === 'stjarna'), 'Guldstjärnan sparad som klubbens dräkt');
  await P.tap('#b-inst'); await P.tap('#ark [data-act=drakt]'); await P.tap('#drakt-utseende');
  await P.tap('#ut-boll-guld'); await P.tap('#ut-tema-vinter');
  await P.shot('boll-och-arena');
  ok(await P.ev(() => window.__pfc.utseende.valdBoll() === 'guld' && window.__pfc.utseende.valtTema() === 'vinter'), 'guldbollen och vintern valda');
  await P.stang(); await page.waitForTimeout(800);
  await P.shot('klubb-vinter');
  // matchen: bollen och temat följer med, matchen är densamma
  await P.tap('#spela'); await page.waitForTimeout(400);
  if (await page.$('#ark [data-act=ja]')) await P.tap('#ark [data-act=ja]');
  await page.waitForTimeout(4500);
  await P.shot('match-vinter-guldboll');
  const bollXY = await P.ev(() => { const { M } = window.__pfc.G.match; return { x: M.ball.x, y: M.ball.y }; });
  ok(!!bollXY, 'matchen spelas med temat och bollen');
  await P.tap('#m-slut'); await page.waitForSelector('#rapport-ok', { timeout: 20000 }); await P.tap('#rapport-ok'); await page.waitForTimeout(500);
  for (let i = 0; i < 4 && await page.$('#ark.oppen'); i++) { const nej = await page.$('#ark [data-act=nej]'); if (nej) await nej.click(); else await P.stang(); await page.waitForTimeout(300); }
  for (const tema of ['kvall', 'host']) {
    await P.ev((tema) => window.__pfc.utseende.valj('tema', tema), tema);
    await P.ev((b) => window.__pfc.utseende.valj('boll', b), tema === 'kvall' ? 'regnbage' : 'lader');
    await page.waitForTimeout(700); await P.shot('klubb-' + tema);
    await P.tap('#spela'); await page.waitForTimeout(400);
    if (await page.$('#ark [data-act=ja]')) await P.tap('#ark [data-act=ja]');
    await page.waitForTimeout(4000); await P.shot('match-' + tema);
    await P.tap('#m-slut'); await page.waitForSelector('#rapport-ok', { timeout: 20000 }); await P.tap('#rapport-ok'); await page.waitForTimeout(500);
    for (let i = 0; i < 4 && await page.$('#ark.oppen'); i++) { const nej = await page.$('#ark [data-act=nej]'); if (nej) await nej.click(); else await P.stang(); await page.waitForTimeout(300); }
  }
  // utan köpet (t.ex. återbetalt) visas det vanliga, och valet kommer tillbaka när köpet återställs
  await P.ev(() => { const k = JSON.parse(localStorage.getItem('pixelfc.kop')); delete k.own.bollar; delete k.own.arenor; localStorage.setItem('pixelfc.kop', JSON.stringify(k)); });
  await page.goto(P.url); await page.waitForFunction(() => window.__pfc?.ready); await page.waitForTimeout(600); await P.stang();
  ok(await P.ev(() => window.__pfc.utseende.valdBoll() === 'std' && window.__pfc.utseende.valtTema() === 'std'), 'utan paketen: vanliga bollen och vanlig arena');
  await P.tap('#b-inst'); await P.tap('#ark [data-act=drakt]'); await P.tap('#drakt-utseende'); await P.shot('boll-och-arena-last');
  await P.tap('#ut-boll-guld'); await page.waitForTimeout(400);
  ok(await P.ev(() => !!document.querySelector('#ark.oppen #bu-bollar')), 'låst boll öppnar butiken på Bollpaketet');
  await P.ctx.close();
}

// ---------- låtsad StoreKit ----------
// prisLista: vilka produkter App Store svarar med; köp och återställ går via låtsade transaktioner
const fake = (alla) => `(() => {
  const ALLA = ${alla}, PFX = 'io.eightbitcat.pixelfc.';
  const gamla = ['allt', 'starter', 'coach', 'scout', 'kassa1', 'kassa2', 'kassa3'], nya = ['klubbpass', 'drakter', 'bollar', 'arenor'];
  const pris = { allt: 3.99, starter: 1.99, coach: 1.99, scout: 1.99, kassa1: 1.99, kassa2: 3.99, kassa3: 9.99, klubbpass: 4.99, drakter: 1.99, bollar: 0.99, arenor: 1.99 };
  const kopta = JSON.parse(sessionStorage.getItem('fakeKopta') || '[]');
  const NP = {
    addListener() {},
    async getProducts({ productIdentifiers }) { return { products: productIdentifiers.map((id) => id.slice(PFX.length)).filter((k) => gamla.includes(k) || (ALLA && nya.includes(k))).map((k) => ({ identifier: PFX + k, priceString: pris[k].toFixed(2).replace('.', ',') + ' $', price: pris[k], currencyCode: 'USD' })) }; },
    async purchaseProduct({ productIdentifier }) { const tx = { productIdentifier, transactionId: 'tx' + Date.now() + Math.random().toString(36).slice(2, 6) }; kopta.push(tx); sessionStorage.setItem('fakeKopta', JSON.stringify(kopta)); window.__fakeKop = (window.__fakeKop || 0) + 1; return tx; },
    async restorePurchases() {},
    async getPurchases() { return { purchases: kopta }; },
  };
  window.Capacitor = { isNativePlatform: () => true, Plugins: { NativePurchases: NP } };
})();`;
if (del('native')) {
  // 1) produkterna finns inte i App Store än
  {
    const P = await sida(fake(false)), page = P.page;
    await P.nyKlubb();
    await page.waitForTimeout(500);
    await P.butik('klubbpass'); await P.shot('native-kommer-snart');
    const snart = await P.ev(() => ['klubbpass', 'drakter', 'bollar', 'arenor'].map((k) => !!document.querySelector(`#bu-${k} .snart`) && !document.querySelector(`#bu-${k} [data-act=kop]`)));
    ok(snart.every(Boolean), 'utan produkterna i App Store: «Kommer snart» på alla fyra, ingen köpknapp ' + JSON.stringify(snart));
    ok(await P.ev(() => !!document.querySelector('#bu-kassa1 [data-act=kop]')), 'de gamla köpen har köpknapp som förut');
    await P.stang();
    await P.tap('#b-mal'); await P.tap('#mal-pass'); await page.waitForTimeout(300);
    ok(await P.ev(() => !!document.querySelector('#pass-kopknapp.snart')), 'passet: «Kommer snart» i stället för köpknappen, gratisraden fungerar');
    await P.shot('native-pass-kommer-snart');
    ok(await P.ev(async () => (await import('./js/shop.js')).buy('klubbpass')) === 'error', 'köp utan produkt → error (kraschar inte)');
    ok(await P.ev(() => !window.__fakeKop), 'StoreKit anropades inte för en produkt som inte finns');
    await P.ctx.close();
  }
  // 2) produkterna finns: priser, köp och återställ
  {
    const P = await sida(fake(true)), page = P.page;
    await P.nyKlubb();
    await page.waitForTimeout(500);
    await P.butik('klubbpass'); await P.shot('native-priser');
    ok(await P.ev(() => document.querySelector('#bu-kop-klubbpass')?.textContent.includes('4,99')), 'klubbpasset visar priset från StoreKit');
    await P.tap('#bu-kop-klubbpass'); await page.waitForTimeout(400);
    for (const k of ['drakter', 'bollar', 'arenor']) { await P.ev((k) => document.querySelector(`#bu-${k} [data-act=kop]`).scrollIntoView({ block: 'center' }), k); await P.tap(`#bu-${k} [data-act=kop]`); await page.waitForTimeout(300); }
    const k1 = await P.ev(() => JSON.parse(localStorage.getItem('pixelfc.kop')));
    ok(k1.own.drakter && k1.own.bollar && k1.own.arenor && Object.values(k1.pass).includes(true) && k1.tx.length === 4, 'köpt via StoreKit: ' + JSON.stringify({ own: k1.own, pass: k1.pass, tx: k1.tx.length }));
    await P.shot('native-kopt');
    // ny telefon: köpen borta lokalt, «Återställ köp» ger tillbaka paketen men inte passet
    await P.ev(() => { localStorage.removeItem('pixelfc.kop'); });
    await page.goto(P.url); await page.waitForFunction(() => window.__pfc?.ready); await page.waitForTimeout(3600); await P.stang();
    await P.butik(); await P.ev(() => document.querySelector('#ark [data-act=aterstall]').scrollIntoView({ block: 'center' }));
    await P.tap('#ark [data-act=aterstall]'); await page.waitForTimeout(600);
    const k2 = await P.ev(() => JSON.parse(localStorage.getItem('pixelfc.kop') || '{}'));
    ok(k2.own?.drakter && k2.own?.bollar && k2.own?.arenor, 'återställ köp: paketen tillbaka ' + JSON.stringify(k2.own));
    ok(!Object.values(k2.pass || {}).includes(true), 'återställ köp: klubbpasset (förbrukningsköp) kommer inte tillbaka');
    await P.shot('native-aterstallt');
    await P.ctx.close();
  }
}

// gamla: de sju köpen från 1.0 via låtsad StoreKit – pengar, stjärna och ägande, omstart, avbrutet köp, fel och mätningen
if (del('gamla')) {
  for (const k of ['starter', 'allt', 'coach', 'scout', 'kassa1', 'kassa2', 'kassa3']) {
    const P = await sida(fake(true)), page = P.page; await P.nyKlubb(); await page.waitForTimeout(400);
    const lage = () => P.ev(() => { const S = window.__pfc.G.S; return { cash: S.cash, n: S.squad.length, kop: JSON.parse(localStorage.getItem('pixelfc.kop') || '{}') }; });
    await P.ev(() => { window.__h = []; for (const f of ['kopStart', 'kop', 'kopFel', 'kopAvbrutet']) { const g = window.stats8?.[f]; if (g) window.stats8[f] = (...x) => { window.__h.push([f, x[0]]); return g.apply(window.stats8, x); }; } });
    const f = await lage(); await P.butik(k); await P.ev((k) => document.querySelector(`#bu-${k} [data-act=kop]`).scrollIntoView({ block: 'center' }), k); await P.tap(`#bu-${k} [data-act=kop]`); await page.waitForTimeout(500);
    const e = await lage(), kassa = k.startsWith('kassa'), pengar = { starter: 15000, allt: 15000, kassa1: 10000, kassa2: 25000, kassa3: 80000 }[k] || 0, h = await P.ev(() => window.__h);
    ok(e.cash - f.cash >= pengar && e.cash - f.cash <= pengar + 10500 && (kassa || e.kop.own[k]) && ((k !== 'starter' && k !== 'allt') || e.n === f.n + 1), `${k}: +${e.cash - f.cash} i kassan, trupp ${f.n} → ${e.n}, äger ${JSON.stringify(e.kop.own)}`);
    ok(h.some((x) => x[0] === 'kopStart' && String(x[1]).includes(k)) && h.some((x) => x[0] === 'kop' && String(x[1]).includes(k)), `${k}: mätningen ${JSON.stringify(h)}`);
    await page.goto(P.url); await page.waitForFunction(() => window.__pfc?.ready); await page.waitForTimeout(1200); const o = await lage();
    ok(o.cash >= e.cash && o.cash - e.cash < 2000 && (kassa || o.kop.own[k]), `${k}: kvar efter omstart, inte utdelat två gånger (${e.cash} → ${o.cash})`);
    await P.ctx.close();
  }
  const P = await sida(fake(true)), page = P.page; await P.nyKlubb(); await page.waitForTimeout(400);
  for (const [text, namn] of [['User cancelled', 'avbrutet köp'], ['Store error 500', 'fel från butiken']]) {
    const r = await P.ev(async (text) => { window.Capacitor.Plugins.NativePurchases.purchaseProduct = async () => { throw new Error(text); }; const c = window.__pfc.G.S.cash; const svar = await (await import('./js/shop.js')).buy('kassa1'); return { svar, plus: window.__pfc.G.S.cash - c }; }, text);
    ok(r.plus < 500 && r.svar !== 'ok', `${namn}: svar ${r.svar}, +${r.plus}`);
  }
  await P.ctx.close();
}

await browser.close(); srv.close?.();
console.log(`skärmbilder: ${OUT} (${n} st)`);
if (errors.length) { console.log('KONSOLFEL:\n' + errors.join('\n')); }
else console.log('inga konsolfel');
if (fel.length) console.log(`${fel.length} villkor misslyckades`);
process.exit(errors.length || fel.length ? 1 : 0);
