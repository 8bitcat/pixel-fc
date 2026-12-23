// Skärmbilder av grafikprovet (art-prov.html) → shots/art/<sektion>.png, för att jämföra sida vid sida med
// Drömgårdens exempelbilder (D:\GamesProjects\grafikstilar\dromgarden\bilder\*.png).
//   node tools/art-bilder.mjs [sektion-id …]        (utan argument: alla sektioner)
// Skriver också ut konsolfel och fel från provsidan, och slutar med kod 1 om det finns några.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const UT = path.join(ROOT, 'shots', 'art');

// Playwright: projektets eget om det är installerat, annars grannprojektets (samma version).
async function playwright(){
  try{ return await import('playwright'); }
  catch(e){ for(const p of ['C:/GamesProjects/toy-tycoon/node_modules/playwright/index.mjs', 'D:/GamesProjects/toy-tycoon/node_modules/playwright/index.mjs']) if(fs.existsSync(p)) return await import(pathToFileURL(p).href); throw e; }
}
const { chromium } = await playwright();
async function starta(){ const args = ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist']; try{ return await chromium.launch({ channel: 'msedge', args }); } catch(e){ return await chromium.launch({ args }); } }

fs.mkdirSync(UT, { recursive: true });
const browser = await starta();
const page = await browser.newPage({ viewport: { width: 1500, height: 900 }, deviceScaleFactor: 1 });
const fel = [];
page.on('console', m => { if(m.type() === 'error') fel.push('konsol: ' + m.text()); });
page.on('pageerror', e => fel.push('sidfel: ' + e.message));
await page.goto(pathToFileURL(path.join(ROOT, 'art-prov.html')).href);
await page.waitForFunction('window.ARTKLAR === true', null, { timeout: 60000 });
fel.push(...(await page.evaluate('window.ARTFEL')).map(f => 'prov: ' + f));

const vill = process.argv.slice(2);
const ids = await page.$$eval('section', s => s.map(x => x.id));
let n = 0;
for(const id of ids){
  if(vill.length && !vill.some(v => id.startsWith(v))) continue;
  // visa bara den här sektionen, så att sidan hålls liten (en mycket hög sida kan få skärmbilden att hänga)
  await page.evaluate(v => { for(const s of document.querySelectorAll('section')) s.style.display = s.id === v ? '' : 'none'; window.scrollTo(0, 0); }, id);
  try{ await page.locator('#' + id).screenshot({ path: path.join(UT, id + '.png'), timeout: 25000 }); n++; console.log('  ' + id); }
  catch(e){ fel.push('skärmbild ' + id + ': ' + e.message.split('\n')[0]); }
}
await page.evaluate(() => { for(const s of document.querySelectorAll('section')) s.style.display = ''; });
// appikonen i full storlek, som PNG utan genomskinlighet
if(!vill.length || vill.includes('appikon')){
  const data = await page.evaluate(() => window.PFA && PFA.appikon ? PFA.appikon().toDataURL('image/png') : null);
  if(data){ fs.writeFileSync(path.join(UT, 'appikon-1024.png'), Buffer.from(data.split(',')[1], 'base64')); n++; }
}
console.log(n + ' bilder i ' + UT);
console.log(fel.length ? 'FEL (' + fel.length + '):\n' + fel.join('\n') : 'inga fel');
// stängningen kan hänga när datorn är hårt belastad: vänta högst 5 s och avsluta ändå
await Promise.race([browser.close().catch(() => {}), new Promise(r => setTimeout(r, 5000))]);
process.exit(fel.length ? 1 : 0);
