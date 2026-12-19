// Skärmbilder till App Store ur riktigt spel (aldrig startskärmen, APPLE-FEL B 2.3.3), liggande, utan rubriker:
// exakt så som spelet ser ut på enheten. Ett företag i hamnfabriken (1975) byggs med spelets egna funktioner och
// spolas fram några månader så att det lever: designers ritar, barn testar, lastbilen lastar.
//   node tools/storebilder.mjs [en|sv] [iphone69|iphone65|ipad]
//   → app/store/skarmbilder/<en|sv>/iphone69-N.png (2868×1320), iphone65-N.png (2688×1242), ipad-N.png (2752×2064)
// Laddas upp med: node app/tools/asc-app.mjs bilder [--om]
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startServer } from './serve.mjs';
import { bygg } from './foretag.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = +(process.env.PP_PORT || 8984);
const SPRAK = process.argv[2] ? [process.argv[2]] : ['en', 'sv'];
const ENHET = {
  iphone69: { vp: [956, 440], dpr: 3 },    // 2868×1320 – iPhone 6,9"
  iphone65: { vp: [896, 414], dpr: 3 },    // 2688×1242 – iPhone 6,5"
  ipad: { vp: [1376, 1032], dpr: 2 },      // 2752×2064 – iPad 13"
};
const ENHETER = process.argv[3] ? [process.argv[3]] : Object.keys(ENHET);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const srv = await startServer(PORT);
const br = await chromium.launch();
try {
  for (const lang of SPRAK) {
    for (const enhet of ENHETER) {
      const e = ENHET[enhet];
      const ut = path.join(ROOT, 'app', 'store', 'skarmbilder', lang);
      fs.mkdirSync(ut, { recursive: true });
      const page = await br.newPage({ viewport: { width: e.vp[0], height: e.vp[1] }, deviceScaleFactor: e.dpr, isMobile: true, hasTouch: true, locale: lang === 'en' ? 'en-US' : 'sv-SE' });
      const errs = [];
      page.on('pageerror', (x) => errs.push(x.message));
      await page.addInitScript((l) => { try { localStorage.clear(); localStorage.setItem('toytycoon.lang', l); } catch { /* */ } }, lang);
      await page.route('https://stats.8bitcat.io/**', (r) => r.fulfill({ status: 204, body: '' }));
      await page.goto(`http://127.0.0.1:${PORT}/index.html`);
      await page.waitForFunction(() => window.__st?.scene === 'start');
      console.log(lang, enhet, (await page.evaluate(bygg, lang)).join(' · '));
      let n = 0;
      const shot = async (namn) => { n++; await wait(700); await page.screenshot({ path: path.join(ut, `${enhet}-${n}.png`) }); console.log('  ✓', `${enhet}-${n}`, namn); };
      const ev = (f, a) => page.evaluate(f, a);

      // 1. designern först (rapporten 17 dec, p2): äventyrsfigur med dockhuvud (delbytet är framforskat)
      // utan låsta köp i bilden (Retropaketet räknas som köpt i bildernas spel)
      await ev(async () => { const k = await import('./js/kop.js'); k.kop.own.retro = true; });
      await ev((l) => {
        const G = window.__st.G, g = G.game;
        g.st.intro = null; g.st.orderCard = false; g.st.offer = false; g.st.toast = null; g.st.toastQ = [];
        g.openDesigner();
        const dz = g.st.designer;
        dz.start('figure', null, l === 'en' ? 'Comet Queen' : 'Kometdrottningen');
        dz.choose('stomme', { id: 'hero' }); dz.ds.d.parts.head = 'h_doll'; dz.ds.d.parts.hair = 'hair_ponytail';
        dz.ds.step = 1;
      }, lang);
      await shot('designern');
      // 2. kontoret i full gång
      await ev(() => { const G = window.__st.G, g = G.game; g.st.designer = null; G.sim.paused = false; g.st.intro = null; g.st.report = null; g.st.star = null; g.st.panel = null; g.st.orderCard = false; g.st.offer = false; g.st.toastQ = []; g.cam.z = 1; g.centerOn(G.sim.w.bx + 11, G.sim.w.by + 3.5); g.st.ticker.length = 0; g.st.toast = null; });
      await wait(2500);
      await shot('kontoret');
      // 3. leksakerna i butikerna
      await ev(() => { const g = window.__st.G.game; g.openPanel('toys', 'shop'); });
      await shot('leksakerna');
      // 4. forskningen: klassikernas ritningar
      await ev(() => { const g = window.__st.G.game; g.openPanel('research'); });
      await shot('forskningen');
      // 5. lanseringen: pris, marknadsföring och vad köpargrupperna tycker
      await ev(() => {
        const G = window.__st.G, g = G.game, S = G.sim.S;
        g.st.panel = null;
        const pr = S.projects.find((p) => p.stage === 'ready') || S.projects[0];
        if (pr) { if (pr.stage !== 'ready') { pr.dp = pr.dNeed; pr.dq = pr.dNeed * 0.9; pr.pp = pr.pNeed; pr.pq = pr.pNeed * 0.9; pr.tested = true; } pr.stage = 'ready'; g.openLaunch(pr); }
      });
      await shot('lanseringen');
      if (errs.length) console.log('  FEL:', [...new Set(errs)].join(' | '));
      await page.close();
    }
  }
} finally { await br.close(); srv.close?.(); }
