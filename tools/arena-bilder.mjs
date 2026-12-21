// Bilder av arenans grafik (s6) i ×4: alla nivåer av läktarna (0–10) och de nya byggnaderna (0–3) på gräs, och matchens
// arena på nivå 5 och 10. shots/arena-art/*.png, för att jämföra sida vid sida med Drömgårdens exempelbilder.
//   PP_PORT=8986 node tools/arena-bilder.mjs
import { createRequire } from 'node:module';
import fs from 'node:fs';
import { startServer } from './serve.mjs';

const require = createRequire(import.meta.url);
let pw; try { pw = require('playwright'); } catch { pw = require('C:/GamesProjects/toy-tycoon/node_modules/playwright'); }
const OUT = 'shots/arena-art';
fs.mkdirSync(OUT, { recursive: true });
const PORT = +(process.env.PP_PORT || 8986);
const srv = await startServer(PORT);
const browser = await pw.chromium.launch({ channel: 'msedge', args: ['--use-angle=d3d11'] }).catch(() => pw.chromium.launch());
const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });
const fel = [];
page.on('console', (m) => { if (m.type() === 'error') fel.push(m.text()); });
page.on('pageerror', (e) => fel.push(e.message));
page.on('response', (r) => { if (r.status() >= 400) fel.push('404 ' + r.url()); });
await page.goto(`http://localhost:${PORT}/art-prov.html`);
await page.waitForFunction(() => window.PFA?.byggnad);
const bild = async (namn, fn, arg) => {
  const data = await page.evaluate(([src, arg]) => {
    const rader = new Function('arg', src)(arg);   // [[canvas, …], …]
    const S = 4, gap = 6, W = Math.max(...rader.map((r) => r.reduce((a, c) => a + c.width + gap, gap))), H = rader.reduce((a, r) => a + Math.max(...r.map((c) => c.height)) + gap, gap);
    const o = document.createElement('canvas'); o.width = W * S; o.height = H * S; const g = o.getContext('2d'); g.imageSmoothingEnabled = false;
    g.drawImage((() => { const m = document.createElement('canvas'); m.width = W; m.height = H; const mg = m.getContext('2d'); for (let y = 0; y < H; y += 64) for (let x = 0; x < W; x += 64) mg.drawImage(PFA.mark(64, 64, (x / 64 + y / 64) & 3), x, y); return m; })(), 0, 0, W * S, H * S);
    let y = gap; for (const r of rader) { let x = gap; const h = Math.max(...r.map((c) => c.height)); for (const c of r) { g.drawImage(c, x * S, (y + h - c.height) * S, c.width * S, c.height * S); x += c.width + gap; } y += h + gap; }
    return o.toDataURL('image/png');
  }, [fn.toString().replace(/^[^{]*{/, '').replace(/}$/, ''), arg]);
  fs.writeFileSync(`${OUT}/${namn}.png`, Buffer.from(data.split(',')[1], 'base64'));
};
await bild('lang', () => { const r = (a, b) => { const o = []; for (let n = a; n <= b; n++) o.push(PFA.byggnad('lang', n)); return o; }; return [r(4, 6), r(7, 8), r(9, 10)]; });
await bild('kort', () => { const o = []; for (let n = 4; n <= 10; n++) o.push(PFA.byggnad('kort', n)); return [o]; });
await bild('nya', () => { return ['vip', 'skarm', 'museum', 'hotell'].map((t) => [0, 1, 2, 3].map((n) => PFA.byggnad(t, n))); });
await bild('match', () => { return [[5, 10].map((n) => { const c = PFA.matcharena({ niva: 4, lang: n, kort: n, ljus: 5, skarm: n > 5 ? 3 : 0, fyll: 0.8, folk: 9000, kit: { shirt: 0x4c8a36, shirt2: 0xfff8ec } }); const o = document.createElement('canvas'); o.width = c.width; o.height = 220; o.getContext('2d').drawImage(c, 0, 0); return o; })]; });
await browser.close(); srv.close();
if (fel.length) { console.log('FEL:\n' + fel.join('\n')); process.exit(1); }
console.log('bilder i ' + OUT);
