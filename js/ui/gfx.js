// Grafiken till menyerna och vyerna: hämtar canvasarna från js/art/ (window.PFA, ritade i kod i Drömgården-stilen)
// och gör om dem till bilder för HTML-menyerna. Allt förstoras med heltal utan utjämning.
// Saknas en funktion i PFA (under utvecklingen) ritas en enkel reserv, så att spelet aldrig kraschar på grafiken.
const A = () => window.ARK;
const cache = new Map();

// förstora en canvas ×n med närmaste granne (inga suddiga kanter, även i border-image)
export function up(c, n = 2) {
  if (n === 1) return c;
  const o = document.createElement('canvas'); o.width = c.width * n; o.height = c.height * n;
  const g = o.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(c, 0, 0, o.width, o.height);
  return o;
}
// PFA-anrop med reserv
export function art(fn, ...args) {
  const P = window.PFA;
  try { if (P && typeof P[fn] === 'function') { const c = P[fn](...args); if (c) return c; } } catch (e) { console.warn('PFA.' + fn, e); }
  return stub(fn, ...args);
}
// bild-URL (data:) för HTML, förstorad ×n, cachad på nyckeln
export function url(key, fn, n = 2) {
  const k = key + '@' + n;
  if (cache.has(k)) return cache.get(k);
  const c = up(fn(), n);
  const u = c.toDataURL('image/png');
  cache.set(k, u);
  return u;
}
export const iconUrl = (name, n = 2) => url('ikon:' + name, () => art('ikon', name), n);
export const icon = (name, n = 2, cls = '') => `<img class="ik ${cls}" src="${iconUrl(name, n)}" width="${16 * n}" height="${16 * n}" alt="">`;
export const crestUrl = (kit, crest, n = 2) => url('emblem:' + JSON.stringify([kit, crest]), () => art('emblem', kit, crest?.[0] ?? 0, crest?.[1] ?? 0), n);
export const crest = (kit, cr, n = 2) => `<img class="ik" src="${crestUrl(kit, cr, n)}" width="${16 * n}" height="${16 * n}" alt="">`;
// flaggan: liten (9 × 6 + kontur) i listorna, stor (13 × 9 + kontur) på spelarkortet
export const flagUrl = (kod, stor = false, n = 2) => url('flagga:' + kod + ':' + !!stor, () => art('flagga', kod, stor), n);
export const flag = (kod, stor = false, n = 2) => `<img class="flagga" src="${flagUrl(kod, stor, n)}" width="${(stor ? 15 : 11) * n}" height="${(stor ? 11 : 8) * n}" alt="${kod || ''}">`;
// en spelare i helfigur i dräkten (förhandsvisningen av egen dräkt)
export const playerUrl = (kit, look, n = 2) => url('spelare:' + JSON.stringify([kit, look]), () => art('spelare', kit, look, 'idle', 0, 0), n);
export const portraitUrl = (kit, look, n = 2) => url('portratt:' + JSON.stringify([kit, look]), () => art('portratt', kit, look), n);
// CSS-variablerna för panelerna och knapparna (9-delade bilder, förstorade ×2)
export function installCss() {
  const root = document.documentElement.style;
  root.setProperty('--panel', `url(${url('panel', () => art('panel'))})`);
  root.setProperty('--panelMork', `url(${url('panelMork', () => art('panelMork'))})`);
  for (const f of ['gron', 'gul', 'rod', 'bla', 'tra']) {
    root.setProperty(`--knapp-${f}`, `url(${url('knapp:' + f, () => art('knapp', f, false))})`);
    root.setProperty(`--knapp-${f}-ned`, `url(${url('knapp:' + f + ':ned', () => art('knapp', f, true))})`);
  }
  root.setProperty('--flik', `url(${url('flik:0', () => art('flik', false))})`);
  root.setProperty('--flik-aktiv', `url(${url('flik:1', () => art('flik', true))})`);
}

// ---------- reserven (enkla former med paletten, bara tills js/art/ har funktionen) ----------
function pix(w, h, f) { const P = A().Pix(w, h); f(P, A().PAL); return P.canvas(); }
function stub(fn, ...a) {
  if (!A()) { const c = document.createElement('canvas'); c.width = c.height = 16; return c; }
  switch (fn) {
    case 'ikon': return pix(16, 16, (P, PAL) => { P.ellips(8, 8, 6, 6, PAL.gul[1]); P.kontur(); });
    case 'flagga': return pix(a[1] ? 15 : 11, a[1] ? 11 : 8, (P, PAL) => { P.rect(1, 1, a[1] ? 13 : 9, a[1] ? 9 : 6, PAL.vitt[0]); P.kontur(); });
    case 'emblem': return pix(16, 16, (P) => { P.rect(3, 2, 10, 11, a[0]?.shirt ?? 0x888888); P.rect(5, 4, 6, 6, a[0]?.shirt2 ?? 0xffffff); P.kontur(); });
    case 'portratt': return pix(16, 16, (P, PAL) => { P.rect(3, 10, 10, 6, a[0]?.shirt ?? 0x888888); P.ellips(8, 7, 4, 4, PAL.hud[a[1]?.skin ?? 0][1]); P.kontur(); });
    case 'panel': return pix(24, 24, (P, PAL) => { P.rect(0, 0, 24, 24, PAL.papper[3]); P.rect(1, 1, 22, 22, PAL.papper[1]); P.rect(1, 1, 22, 1, PAL.papper[0]); P.rect(1, 22, 22, 1, PAL.papper[2]); });
    case 'panelMork': return pix(24, 24, (P, PAL) => { P.rect(0, 0, 24, 24, PAL.tra[4]); P.rect(1, 1, 22, 22, PAL.tra[2]); P.rect(1, 1, 22, 1, PAL.tra[1]); });
    case 'knapp': return pix(24, 16, (P, PAL) => {
      const r = { gron: PAL.gras, gul: PAL.gul, rod: PAL.rod, bla: PAL.bla, tra: PAL.tra }[a[0]] || PAL.tra, d = a[1] ? 0 : 2;
      P.rect(1, 2, 22, 13, r[3] ?? r[2]); P.rect(1, 2 - (a[1] ? -1 : 0), 22, 13 - d, r[1]); P.rect(2, 2 + (a[1] ? 1 : 0), 20, 1, r[0]); P.kontur();
    });
    case 'flik': return pix(24, 14, (P, PAL) => { P.rect(1, 1, 22, 13, a[0] ? PAL.papper[1] : PAL.tra[2]); P.kontur(); });
    case 'spelare': return pix(16, 22, (P, PAL) => { const k = a[0] || {}; P.ellips(8, 5, 3, 3, PAL.hud[a[1]?.skin ?? 0][1]); P.rect(5, 9, 6, 6, k.shirt ?? 0x888888); P.rect(5, 15, 6, 2, k.shorts ?? 0xffffff); P.rect(5, 17, 2, 3, k.socks ?? 0x888888); P.rect(9, 17, 2, 3, k.socks ?? 0x888888); P.kontur(); });
    case 'boll': return pix(7, 7, (P, PAL) => { P.ellips(3, 3, 3, 3, PAL.vitt[0]); P.px(3, 3, PAL.jord[3]); P.kontur(); });
    case 'skugga': return pix(a[0] || 10, Math.max(2, Math.round((a[0] || 10) / 3)), (P) => { const w = a[0] || 10; P.skugga(w / 2, w / 6, w / 2 - 0.5, w / 6, 0.26); });
    case 'plan': return pix(360, 560, (P, PAL) => { P.rect(0, 0, 360, 560, PAL.gras[2]); for (let y = 17; y < 542; y += 33) P.rect(10, y, 340, 16, PAL.gras[1]); P.ram(10, 17, 340, 525, PAL.vitt[0]); P.rect(10, 279, 340, 1, PAL.vitt[0]); P.ram(92, 17, 176, 82, PAL.vitt[0]); P.ram(92, 460, 176, 82, PAL.vitt[0]); P.rect(161, 13, 38, 4, PAL.vitt[1]); P.rect(161, 542, 38, 4, PAL.vitt[1]); });
    case 'malram': return pix(41, 6, (P, PAL) => { P.rect(0, 0, 41, 2, PAL.vitt[0]); P.rect(0, 0, 2, 6, PAL.vitt[0]); P.rect(39, 0, 2, 6, PAL.vitt[0]); });
    case 'kartplan': return pix(150, 96, (P, PAL) => { P.rect(0, 0, 150, 96, PAL.gras[2]); P.ram(4, 4, 142, 88, PAL.vitt[0]); P.rect(75, 4, 1, 88, PAL.vitt[0]); });
    case 'byggnad': return pix(40, 36, (P, PAL) => { if (!a[1]) { P.rect(18, 14, 2, 20, PAL.tra[3]); P.rect(12, 8, 14, 8, PAL.tra[1]); P.kontur(); return; } P.rect(4, 12, 32, 22, PAL.tra[1]); P.rect(2, 6, 36, 8, PAL.tak[1]); P.kontur(); });
    case 'mark': return pix(a[0] || 64, a[1] || 64, (P, PAL) => { P.rect(0, 0, a[0] || 64, a[1] || 64, PAL.gras[1]); });
    case 'natur': return pix(32, 40, (P, PAL) => { P.rect(14, 26, 4, 12, PAL.tra[3]); P.ellips(16, 16, 12, 12, PAL.gras[2]); P.kontur(); });
    case 'publik': return pix((a[0] || 6) * 6, 8, (P, PAL) => { for (let i = 0; i < (a[0] || 6); i++) { P.rect(i * 6 + 1, 3, 4, 5, [PAL.rod[1], PAL.bla[1], PAL.gul[1]][i % 3]); P.ellips(i * 6 + 3, 2, 1, 1, PAL.hud[i % 5][1]); } });
    case 'tavla': return pix(a[0] || 80, a[1] || 20, (P, PAL) => { P.rect(0, 0, a[0] || 80, a[1] || 20, PAL.tra[4]); P.rect(1, 1, (a[0] || 80) - 2, (a[1] || 20) - 2, 0x2a1c1e); });
    case 'siffra': return pix(5, 7, (P, PAL) => { P.ram(0, 0, 5, 7, PAL.gul[1]); });
    case 'kolon': return pix(1, 7, (P, PAL) => { P.px(0, 2, PAL.gul[1]); P.px(0, 5, PAL.gul[1]); });
    case 'konfetti': return pix(4, 4, (P, PAL) => { P.rect(0, 0, 4, 4, [PAL.rod[1], PAL.gul[1], PAL.bla[1], PAL.gras[0]][(a[0] || 0) % 4]); });
    case 'hornflagga': return pix(5, 12, (P, PAL) => { P.rect(0, 0, 1, 12, PAL.vitt[0]); P.rect(1, 0, 4, 3, PAL.rod[1]); });
    case 'domare': return stub('spelare', { shirt: 0x3a2c2e, shorts: 0x3a2c2e, socks: 0x3a2c2e }, { skin: 1 });
    case 'tranare': return stub('spelare', { shirt: 0x5a4a3a, shorts: 0x3a2c2e, socks: 0x3a2c2e }, { skin: 2 });
    case 'reklam': return pix(a[1] || 40, 8, (P, PAL) => { P.rect(0, 0, a[1] || 40, 8, PAL.vitt[1]); P.kontur(); });
    case 'appikon': return pix(128, 128, (P, PAL) => { P.rect(0, 0, 128, 128, PAL.gras[1]); });
    default: return pix(8, 8, (P, PAL) => P.rect(0, 0, 8, 8, PAL.rod[1]));
  }
}
