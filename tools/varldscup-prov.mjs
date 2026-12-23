// Provkör världscupen (s9) i en riktig webbläsare (390 × 844): målet «Topp 2 → Världscupen» i Pixelligan (skylten,
// Mål-rutan, tabellen), sista serieomgången i matchvyn, inbjudan med lottningen, omladdning mitt i cupen, kvartsfinal,
// semifinal och final i matchvyn, pokalen (eller utslagna), säsongsslutet, pokalskåpet och en gammal sparfil utan
// världscupen. Skärmbilder i shots/varldscup/, konsolfel ger exit 1.
//   PP_PORT=8988 node tools/varldscup-prov.mjs [--sprak=sv]
import { createRequire } from 'node:module';
import fs from 'node:fs';
import { startServer } from './serve.mjs';

const require = createRequire(import.meta.url);
let pw; try { pw = require('playwright'); } catch { pw = require('C:/GamesProjects/toy-tycoon/node_modules/playwright'); }
const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || '').split('=')[1] || d;
const SPRAK = arg('sprak', 'sv');
const OUT = `shots/varldscup${SPRAK === 'sv' ? '' : '-' + SPRAK}`;
fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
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
const tap = async (sel, timeout = 5000) => { await page.waitForSelector(sel, { timeout }); await page.click(sel); await page.waitForTimeout(250); };
const check = (ok, txt) => { if (!ok) errors.push('[test] ' + txt); else console.log('✓ ' + txt); };
const URL0 = `http://localhost:${PORT}/index.html?sprak=${SPRAK}&testkop=1`;
await page.goto(URL0);
await page.evaluate(() => { localStorage.clear(); localStorage.setItem('pixelfc.guide', JSON.stringify({ step: 99, done: true })); localStorage.setItem('pixelfc.tips', JSON.stringify({ n: 9, tryckt: true })); });
await page.goto(URL0);
await page.waitForFunction(() => window.__pfc?.ready);
const ladda = async () => { await page.goto(URL0); await page.waitForFunction(() => window.__pfc?.ready); await page.waitForTimeout(700); };
const stang = async () => { for (let i = 0; i < 3 && await page.$('#ark.oppen'); i++) { await page.click('#ark .stang').catch(() => {}); await page.waitForTimeout(300); } };
const S = (fn, a) => page.evaluate(fn, a);
// stänger rutor som kan komma efter en match (erbjudande, notisfrågan, landslaget) men inte världscupens egna (#vc-ok)
const stangAndra = async () => {
  for (let i = 0; i < 4; i++) {
    await page.waitForTimeout(700);
    await stangRutan();
    if (await page.$('#vc-ok') || !await page.$('#ark.oppen')) return;
    if (await page.$('#ark.oppen [data-act=nej]')) await page.click('#ark.oppen [data-act=nej]'); else await page.click('#ark .stang').catch(() => {});
  }
};
// en liten ruta (#ruta) som kan dyka upp mellan matcherna (t.ex. betygsfrågan): skriv ut den och stäng
const stangRutan = async () => {
  if (!await page.$('#ruta.oppen')) return;
  console.log('  ruta:', (await S(() => document.querySelector('#ruta').textContent.trim().slice(0, 90))));
  await S(() => import('./js/ui/skarmar.js').then((U) => U.stangRuta()));
  await page.waitForTimeout(300);
};
// spela nästa match i matchvyn: utvilat lag, Spela, Till slut, Fortsätt
const spela = async (namn) => {
  await S(() => { const S = window.__pfc.G.S; for (const p of S.squad) p.fit = 1; window.__pfc.G.refresh?.(); });
  await stang(); await stangRutan();
  await tap('#spela'); await page.waitForSelector('#m-slut', { timeout: 8000 }); await page.waitForTimeout(1200);
  if (namn) await shot(namn + '-matchvy');
  await tap('#m-slut'); await page.waitForSelector('#rapport-ok', { timeout: 20000 }); await page.waitForTimeout(300);
  if (namn) await shot(namn + '-rapport');
  const R = await S(() => { const r = window.__pfc.G.S.lastMatch; return { type: r.type, score: r.score, vcRound: r.vcRound, vcWon: r.vcWon, vcOut: r.vcOut, vcThrough: r.vcThrough }; });
  await tap('#rapport-ok');
  await stangAndra();
  return R;
};

// 1) en gammal sparfil från före s9 (Pixelligan, pokaler men ingen världscup): laddas, pokalskåpet öppnas
await S(() => {
  const { sim } = window.__pfc;
  const S = sim.newGame({ name: 'Ängsby IF', nat: 'SE', kit: { shirt: 0x4c8a36, shirt2: 0xfff8ec, shorts: 0xfff8ec, socks: 0x4c8a36, pattern: 'stripes' }, crest: [1, 3] });
  const t0 = S.teams.find((t) => t.div === 0); t0.div = 4; sim.myTeam(S).div = 0; S.div = 0; S.bestDiv = 0;
  S.history = [{ season: 1, div: 1, pos: 1, up: true, cup: true }]; delete S.vc;
  sim.newSeasonFixtures(S);
  localStorage.setItem('pixelfc.save', sim.serialize(S));
});
await ladda();
check(await S(() => { const S = window.__pfc.G.S; return S.div === 0 && !S.vc && S.history.length === 1; }), 'gammal sparfil utan världscupen laddas');
check(!!await page.$('#vc-skylt'), 'skylten «Topp 2 → Världscupen» syns i Pixelligan');
await shot('klubb-skylt');
await S(() => import('./js/ui/pokalskap.js').then((U) => U.openPokal(window.__pfc.G)));
await page.waitForSelector('#ark.oppen'); await shot('pokalskap-gammal');
await stang();

// 2) en stark klubb i Pixelligan, en omgång kvar
await S(() => {
  const { G, sim } = window.__pfc, S = G.S;
  for (const p of S.squad) for (const k of ['att', 'def', 'pas', 'spd', 'gk']) p[k] = Math.min(99, p[k] + 60);
  for (const t of S.teams) if (t.id !== 'me') t.str = Math.min(t.str, 76);   // provet behöver en klubb som säkert blir topp 2 (Pixelligans lag är starkare sedan 23 dec)
  sim.autoLineup(S);
  while (S.round < sim.ROUNDS - 1) { for (const p of S.squad) p.fit = 1; const M = sim.prepareMatch(S); sim.playAll(M); sim.applyMatch(S, M); }
  S.cash = Math.max(S.cash, 200000); G.persist();
});
await ladda();
const pos = await S(() => window.__pfc.sim.myPos(window.__pfc.G.S));
check(pos <= 2, `klubben ligger ${pos}:a i Pixelligan med en omgång kvar`);
await shot('klubb-sista-omgangen');
// Mål-rutan: målet «Topp 2 → Världscupen»
await S(() => import('./js/ui/klubbmal.js').then((U) => U.openMal(window.__pfc.G)));
await page.waitForSelector('#mal-vc'); await page.evaluate(() => document.querySelector('#mal-vc').scrollIntoView({ block: 'center' })); await shot('mal-varldscup');
await tap('#mal-vc'); await shot('varldscup-fore-kval');
await stang();
// tabellen: topp 2 i guld, texten under
await S(() => import('./js/ui/skarmar.js').then((U) => U.openTabell(window.__pfc.G)));
await page.waitForSelector('#ark .tabell'); await shot('tabell-topp2');
check(await S(() => document.querySelectorAll('#ark .tabell tr.vc').length === 2), 'tabellen märker topp 2 för världscupen');
await stang();

// 3) sista serieomgången i matchvyn → inbjudan med lottningen
const R0 = await spela('sista-serie');
check(R0.type === 'league', 'sista serieomgången spelas');
// stängdes inbjudan bort av en annan ruta (ett erbjudande) kommer den när Spela trycks
if (!await page.waitForSelector('#vc-ok', { timeout: 3000 }).catch(() => null)) { console.log('  inbjudan via Spela-knappen'); await tap('#spela'); }
await page.waitForSelector('#vc-ok', { timeout: 8000 }); await page.waitForTimeout(800);
await shot('inbjudan');
await page.evaluate(() => document.querySelector('#ark .bladkropp').scrollTo(0, 99999)); await shot('inbjudan-lottning');
check(await S(() => { const v = window.__pfc.G.S.vc; return !!v && v.lag.length === 7 && v.sett === 1 && v.rond === 0; }), 'världscupen lottas med sju toppklubbar');
await tap('#vc-ok'); await stangAndra();
await shot('klubb-fore-kvartsfinal');
check(await S(() => window.__pfc.sim.nextMatch(window.__pfc.G.S).type === 'vc'), 'nästa match är världscupens kvartsfinal');

// 4) omladdning mitt i cupen (före kvartsfinalen)
await ladda();
check(await S(() => { const S = window.__pfc.G.S; return S.vc?.rond === 0 && window.__pfc.sim.nextMatch(S).type === 'vc'; }), 'världscupen finns kvar efter omladdning');
check(await S(() => document.getElementById('spela-s')?.textContent.length > 0 && !!document.getElementById('vc-skylt')), 'Spela-knappen och skylten visar världscupen');
await shot('omladdad-kvartsfinal');
// --ute: låt slumpen avgöra (provar utslagna). Annars spelar klubben mot svagare lag, så att vägen till pokalen provas.
if (!process.argv.includes('--ute')) await S(() => { const S = window.__pfc.G.S; for (const l of S.vc.lag) l.str = 45; window.__pfc.G.persist(); });

// 5) kvartsfinal, semifinal och final i matchvyn
const RN = ['kvartsfinal', 'semifinal', 'final'];
let sista = null;
for (let k = 0; k < 3; k++) {
  const R = await spela(RN[k]);
  check(R.type === 'vc' && R.vcRound === k, `${RN[k]} spelas i matchvyn (${R.score.join('–')})`);
  sista = R;
  if (R.vcThrough) {
    await shot(RN[k] + '-vidare-klubb');
    if (k === 0) { // omladdning mitt i cupen igen, mellan kvartsfinal och semifinal
      await ladda();
      check(await S(() => window.__pfc.G.S.vc?.rond === 1 && window.__pfc.sim.nextMatch(window.__pfc.G.S).vcRound === 1), 'omladdning mellan kvartsfinal och semifinal');
    }
    continue;
  }
  await page.waitForSelector('#vc-ok', { timeout: 8000 }); await page.waitForTimeout(1200);
  await shot(R.vcWon ? 'pokalen' : 'utslagna');
  break;
}
const vann = !!sista?.vcWon;
console.log(vann ? '  klubben vann världscupen' : '  klubben åkte ut i ' + RN[sista.vcRound]);
if (vann) check(await S(() => window.__pfc.G.S.stats.vc >= 1), 'segern räknas i statistiken');
await tap('#vc-ok');
// säsongsslutet med världscupens rad
await page.waitForSelector('#ark.oppen', { timeout: 8000 }); await page.waitForTimeout(500);
await shot('sasongsslut');
await page.evaluate(() => document.querySelector('#ark .bladkropp').scrollTo(0, 99999)); await shot('sasongsslut-botten');
const histVc = await S(() => window.__pfc.G.S.history.at(-1)?.vc);
check(histVc === (vann ? 4 : sista.vcRound + 1), `historiken sparar världscupen (${histVc})`);
await stang(); await page.waitForTimeout(400);
for (let i = 0; i < 3 && await page.$('#ark.oppen'); i++) { await page.click('#ark.oppen [data-act=ok], #ark.oppen #kull-ok, #ark .stang').catch(() => {}); await page.waitForTimeout(500); }
check(await S(() => !window.__pfc.G.S.vc || window.__pfc.G.S.vc.s !== window.__pfc.G.S.season), 'ny säsong: ingen världscup förrän klubben kvalat igen');

// 6) pokalskåpet med världscupens pokal (sätts in om klubben åkte ut, så att bilden alltid visar den)
if (!vann) await S(() => { const S = window.__pfc.G.S; S.history.at(-1).vc = 4; window.__pfc.G.persist(); });
await S(() => import('./js/ui/pokalskap.js').then((U) => U.openPokal(window.__pfc.G)));
await page.waitForSelector('#ark.oppen'); await page.waitForTimeout(600); await shot('pokalskap-varldscup');
check(await S(() => import('./js/game/historia.js').then((H) => H.pokaler(window.__pfc.G.S).some((p) => p.typ === 'vc'))), 'pokalskåpet har världscupens pokal');
await page.evaluate(() => document.querySelector('#ark .bladkropp').scrollTo(0, 99999)); await shot('pokalskap-lista');
await stang();
await S(() => window.__pfc.G.persist());
await ladda();
check(await S(() => window.__pfc.G.S.history.some((h) => h.vc)), 'världscupen finns i historiken efter omladdning');
await page.screenshot({ path: `${OUT}/${String(++n).padStart(2, '0')}-pokalskapet-pa-angen.png`, clip: { x: 40, y: 560, width: 160, height: 140 } });

const real = errors.filter((e) => !/favicon|ERR_NAME_NOT_RESOLVED|stats8|flerspel|Failed to load resource/i.test(e));
console.log('skärmbilder:', OUT, `(${n} st)`);
if (real.length) console.log('FEL:\n' + [...new Set(real)].join('\n')); else console.log('inga konsolfel');
await browser.close(); srv.close();
process.exit(real.length ? 1 : 0);
