// Appikonen och startskärmen ur grafiken i kod (PFA.appikon, js/art/ui.js), utan bildmodell.
//   node tools/ikon.mjs
//   → assets/ui/appicon.png (1024×1024, RGB utan alfa), appens AppIcon-512@2x.png och de tre splash-bilderna
//     (2732×2732: grässtrand med ikonen i mitten, förstorad med heltal så att pixlarna förblir skarpa).
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { startServer } from './serve.mjs';

const require = createRequire(import.meta.url);
let pw; try { pw = require('playwright'); } catch { pw = require('C:/GamesProjects/toy-tycoon/node_modules/playwright'); }
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = +(process.env.PP_PORT || 8977);
const srv = await startServer(PORT);
const br = await pw.chromium.launch({ channel: 'msedge' }).catch(() => pw.chromium.launch());
try {
  const page = await br.newPage();
  await page.goto(`http://localhost:${PORT}/art-prov.html`);
  await page.waitForFunction(() => window.PFA?.appikon);
  const ut = await page.evaluate(() => {
    const ik = PFA.appikon();
    const ikon = ik.toDataURL('image/png');
    // startskärmen: spelets gräsfärg, ikonen 1024 i mitten (2732 − 1024 = 1708 → 854 runt om)
    const s = document.createElement('canvas'); s.width = s.height = 2732;
    const g = s.getContext('2d'); g.imageSmoothingEnabled = false;
    g.fillStyle = '#7cb342'; g.fillRect(0, 0, 2732, 2732);
    g.drawImage(ik, 854, 854);
    return { ikon, splash: s.toDataURL('image/png') };
  });
  const spara = (url, fil) => { fs.mkdirSync(path.dirname(fil), { recursive: true }); fs.writeFileSync(fil, Buffer.from(url.split(',')[1], 'base64')); };
  const IKON = path.join(ROOT, 'assets', 'ui', 'appicon.png');
  spara(ut.ikon, IKON);
  const SPL = path.join(ROOT, 'app', 'ios', 'App', 'App', 'Assets.xcassets', 'Splash.imageset');
  for (const f of ['splash-2732x2732.png', 'splash-2732x2732-1.png', 'splash-2732x2732-2.png']) spara(ut.splash, path.join(SPL, f));
  // canvas ger RGBA; Apple vill ha appikonen utan alfa (ITMS-90717)
  execFileSync('python', ['-c', `from PIL import Image
import sys
for p in sys.argv[1:]:
    Image.open(p).convert('RGB').save(p, optimize=True)`, IKON, ...['splash-2732x2732.png', 'splash-2732x2732-1.png', 'splash-2732x2732-2.png'].map((f) => path.join(SPL, f))]);
  const b = fs.readFileSync(IKON);
  if (b.readUInt32BE(16) !== 1024 || b[25] !== 2) throw new Error('appikonen blev inte 1024×1024 RGB');
  fs.copyFileSync(IKON, path.join(ROOT, 'app', 'ios', 'App', 'App', 'Assets.xcassets', 'AppIcon.appiconset', 'AppIcon-512@2x.png'));
  console.log('✓ assets/ui/appicon.png 1024×1024 RGB, AppIcon-512@2x.png och tre splash-bilder');
} finally {
  await br.close();
  srv.close?.();
  process.exit(0);
}
