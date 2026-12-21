// KLUBBSKÄRMEN – det som händer i menyerna ovanpå ängen (rapporten a11 + u3): kassan räknar upp när bollmynten
// landar och studsar till, rutan «+… till kassan» visas under kassan (inte över Spela match), och ett kort tips om
// att byggnaderna går att trycka på visas de tre första gångerna. Utseendet står i css/spel.css (u3-blocket).
import { t, num } from '../i18n.js';

const $ = (s) => document.querySelector(s);
const TIPS = 'pixelfc.tips';
const readTips = () => { try { return { n: 0, tryckt: false, ...JSON.parse(localStorage.getItem(TIPS) || '{}') }; } catch { return { n: 0, tryckt: false }; } };
const saveTips = (x) => { try { localStorage.setItem(TIPS, JSON.stringify(x)); } catch { /* privat läge */ } };
const guideKlar = () => { try { return !!JSON.parse(localStorage.getItem('pixelfc.guide') || '{}').done; } catch { return true; } };

// kassans ruta på skärmen (för mynten) – CSS-pixlar
export function kassaRect() {
  const el = $('#h-kassa .ik') || $('#h-kassa');
  return el ? el.getBoundingClientRect() : null;
}

// ---------- kassan räknar upp ----------
let visad = null;           // { val, slut } medan mynten flyger
export function rakna(fran, till) { visad = { val: fran, slut: till, t0: performance.now() }; skrivKassa(); }
export function myntLandat(belopp, sista) {
  if (visad) { visad.val = sista ? visad.slut : Math.min(visad.slut, visad.val + belopp); skrivKassa(); if (sista) visad = null; }
  const el = $('#h-kassa');
  try { el?.animate([{ transform: 'scale(1.12)' }, { transform: 'scale(1)' }], { duration: 160, easing: 'steps(2)' }); } catch { /* äldre webbläsare */ }
}
function skrivKassa() { const s = $('#h-kassa span'); if (s && visad) { const v = num(visad.val); if (s.textContent !== v) s.textContent = v; } }
// körs varje bildruta efter UI.refresh (som skriver det riktiga beloppet), så att uppräkningen syns
// tipsY = var tipsets nederkant ska stå (CSS-pixlar från toppen): strax ovanför byggnaderna i nedre raden
export function hud(tipsY) { if (visad && performance.now() - visad.t0 > 3000) visad = null; if (visad) skrivKassa(); tipsTick(tipsY); }

// ---------- «+… till kassan» under kassan ----------
let lappT = 0;
export function lapp(text) {
  const k = $('#h-kassa'); if (!k || !text) return;
  let el = $('#kassalapp');
  if (!el) { el = document.createElement('div'); el.id = 'kassalapp'; document.body.appendChild(el); }
  const r = k.getBoundingClientRect();
  el.textContent = text;
  el.style.top = Math.round(r.bottom + 4) + 'px';
  el.style.left = Math.round(r.left + r.width / 2) + 'px';
  el.classList.remove('syns'); void el.offsetWidth; el.classList.add('syns');
  clearTimeout(lappT); lappT = setTimeout(() => el.classList.remove('syns'), 2200);
}

// ---------- tipset om byggnaderna ----------
// Visas när klubbskärmen kommer fram (högst 3 gånger, och bara när guiden är klar och ingen ruta är öppen),
// i 9 sekunder eller tills spelaren trycker på en byggnad. Efter första trycket på en byggnad visas det aldrig mer.
let hudEl = null, tipsEl = null, tipsSlut = 0, tipsVantar = false;
function tipsTick(tipsY) {
  const h = $('#hud');
  if (h !== hudEl) { hudEl = h; tipsVantar = !!h; }          // klubbskärmen monterades (igen)
  if (tipsEl && (performance.now() > tipsSlut || $('#ark.oppen') || !h)) gomTips();
  if (!tipsVantar || !h || $('#ark.oppen') || $('#guide.pa') || !guideKlar()) return;
  tipsVantar = false;
  const T = readTips(); if (T.tryckt || T.n >= 3) return;
  T.n++; saveTips(T);
  visaTips(tipsY);
}
function visaTips(y) {
  const spela = $('#spela'); if (!spela) return;
  const top = spela.getBoundingClientRect().top - 8;
  tipsEl = document.createElement('div'); tipsEl.id = 'byggtips';
  tipsEl.textContent = t('Tryck på en byggnad för att bygga ut den', 'Tap a building to upgrade it');
  document.body.appendChild(tipsEl);
  tipsEl.style.bottom = Math.round(window.innerHeight - Math.min(top, y > 0 ? y : top)) + 'px';
  tipsSlut = performance.now() + 9000;
}
function gomTips() { tipsEl?.remove(); tipsEl = null; }
// main.js: spelaren tryckte på något på ängen
export function trycktPa(hit) {
  if (!hit || hit === 'plan') return;
  const T = readTips(); if (!T.tryckt) { T.tryckt = true; saveTips(T); }
  gomTips();
}
