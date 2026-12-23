// AVGÖRANDE ÖGONBLICK (s4): vid straff, frispark i skottläge och friläge stannar matchen, och spelaren trycker i målet.
// Anfaller vårt lag väljer spelaren var skottet ska gå; skjuter motståndarna väljer spelaren vart keepern kastar sig.
// Efter 4 sekunder utan tryck väljer datorn. Matchmotorn (js/game/match.js) frågar via M.choose och väntar (WAIT) tills
// answerMoment() har fått valet. Avstängt i Meny (pixelfc.ogonblick = 'av') eller vid «Till slut»: ingen callback,
// och matchen spelas exakt som förut.
// Målet ritas i kod i Drömgården-stilen: 1 bildpunkt = 2 × 2 skärmpixlar, sel-out-kontur, varma toner.
import { t } from '../i18n.js';
import { answerMoment, WAIT } from '../game/match.js';
import { play } from '../sound.js';

const KEY = 'pixelfc.ogonblick', HJALP = 'pixelfc.ogonblick.hjalp';
const TID = 4;                                   // sekunder att välja
const GW = 150, GH = 84;                         // panelens canvas i bildpunkter (visas ×2)
const G0 = { x0: 12, x1: 138, y0: 16, y1: 58 };  // målets innermått: 126 × 42 (7,32 × 2,44 m)

export const ogonPa = () => { try { return localStorage.getItem(KEY) !== 'av'; } catch { return true; } };
export const setOgon = (on) => { try { localStorage.setItem(KEY, on ? 'pa' : 'av'); } catch { /* ok */ } };
const hjalpVisad = (roll) => { try { return (JSON.parse(localStorage.getItem(HJALP) || '{}')[roll] | 0); } catch { return 9; } };
const raknaHjalp = (roll) => { try { const o = JSON.parse(localStorage.getItem(HJALP) || '{}'); o[roll] = (o[roll] | 0) + 1; localStorage.setItem(HJALP, JSON.stringify(o)); } catch { /* ok */ } };

let cur = null;   // { G, M, mo, roll, el, cv, t0, pick, raf, done }

// kopplar in valen i matchen som just visas (anropas från mountMatch)
export function koppla(G) {
  const M = G.match?.M; if (!M) return;
  M.choose = ogonPa() ? (mo) => { visa(G, M, mo); return WAIT; } : null;
}
// «Till slut» och när matchen lämnas: inga fler val, och ett öppet ögonblick avgörs av datorn
export function stang(G) {
  const M = G?.match?.M;
  if (M) { M.choose = null; if (M.state === 'moment' && M.moment && !M.moment.ready) answerMoment(M, null); }
  rensa();
}
function rensa() {
  if (!cur) return;
  cancelAnimationFrame(cur.raf); clearTimeout(cur.slut);
  cur.el?.remove();
  cur = null;
}

// ---------- panelen ----------
function visa(G, M, mo) {
  rensa();
  const roll = mo.team === 0 ? 'skott' : 'keeper';
  const el = document.createElement('div');
  el.id = 'ogon';
  el.className = roll;
  const rubrik = mo.kind === 'pen' ? t('Straff!', 'Penalty!') : mo.kind === 'fk' ? t('Frispark!', 'Free kick!') : t('Friläge!', 'One on one!');
  const instr = roll === 'skott'
    ? t('Tryck i målet där {n} ska skjuta', 'Tap the goal where {n} should shoot', { n: esc(mo.shooterName) })
    : t('{n} skjuter. Tryck där keepern ska kasta sig', '{n} shoots. Tap where the keeper should dive', { n: esc(mo.shooterName) });
  const visHjalp = hjalpVisad(roll) < 2;
  const hjalp = roll === 'skott'
    ? t('Ett hörn är svårt att rädda men lätt att missa. Ju bättre skytt, desto närmare siktet går bollen.', 'A corner is hard to save but easy to miss. The better the shooter, the closer the ball goes to your aim.')
    : t('Vänster, mitten eller höger: gissa rätt så räddar keepern oftare.', 'Left, middle or right: guess right and the keeper saves more often.');
  el.innerHTML = `<div class="og-ram"><b class="og-rubrik">${rubrik}</b><span class="og-instr">${instr}</span>
    <canvas width="${GW}" height="${GH}" aria-label="${esc(instr)}"></canvas>
    <div class="og-tid"><i></i></div>
    ${visHjalp ? `<small class="og-hjalp">${hjalp} ${t('Trycker du inte väljer datorn.', 'If you don\'t tap, the computer chooses.')}</small>` : ''}</div>`;
  document.body.appendChild(el);
  if (visHjalp) raknaHjalp(roll);
  const cv = el.querySelector('canvas');
  cur = { G, M, mo, roll, el, cv, t0: performance.now(), pick: null, raf: 0, slut: 0 };
  // keepern och skytten i matchen (dräkt och utseende)
  const kTeam = 1 - mo.team, kp = M.pl.find((s) => s.keeper && s.team === kTeam);
  cur.kit = M.teams[kTeam].keeperKit || { shirt: 0x86c04a, shirt2: 0x3a2c2e, shorts: 0x3a2c2e, socks: 0x86c04a };
  cur.look = kp?.p?.look || { skin: 0, hair: 0, hairCol: 1 };
  play('whistle');
  cv.addEventListener('pointerdown', (e) => {
    e.preventDefault(); e.stopPropagation();
    if (!cur || cur.pick) return;
    const r = cv.getBoundingClientRect(), px = (e.clientX - r.left) / r.width * GW, py = (e.clientY - r.top) / r.height * GH;
    valj(roll === 'skott' ? sikte(px, py) : kast(px));
  });
  const loop = () => {
    if (!cur || cur.el !== el) return;
    // matchen har lämnats (Till slut, ny match): stäng
    if (!G.match || G.match.M !== M || M.state !== 'moment') { rensa(); return; }
    const k = Math.max(0, 1 - (performance.now() - cur.t0) / 1000 / TID);
    const bar = el.querySelector('.og-tid i'); if (bar) bar.style.width = `${Math.round(k * 50) * 2}%`;
    rita();
    if (k <= 0 && !cur.pick) { valj(null); return; }
    cur.raf = requestAnimationFrame(loop);
  };
  rita();
  cur.raf = requestAnimationFrame(loop);
}
// trycket i målet → sikte (x −1…1 över målet, y 0 = marken … 1 = ribban); utanför målet går också (det blir en miss)
function sikte(px, py) {
  const cx = (G0.x0 + G0.x1) / 2, hw = (G0.x1 - G0.x0) / 2;
  return { x: Math.max(-1.3, Math.min(1.3, (px - cx) / hw)), y: Math.max(0, Math.min(1.3, (G0.y1 - py) / (G0.y1 - G0.y0))) };
}
// keepern: vänster tredjedel, mitten eller höger
function kast(px) {
  const w = (G0.x1 - G0.x0) / 3;
  return { dive: px < G0.x0 + w ? -1 : px > G0.x1 - w ? 1 : 0 };
}
function valj(pick) {
  if (!cur || cur.pick) return;
  const { M, el } = cur;
  cur.pick = pick || { dator: true };
  if (pick) play('click');
  rita();
  // valet syns en kort stund, sedan går skottet (i slow motion i matchvyn)
  cur.slut = setTimeout(() => {
    if (M.state === 'moment') answerMoment(M, pick);
    if (cur?.el === el) rensa();
  }, pick ? 380 : 200);
}

// ---------- ritningen ----------
const A = () => window.ARK;
function rita() {
  if (!cur || !A()) return;
  const { cv, roll, pick } = cur, { Pix, PAL } = A();
  const P = Pix(GW, GH), T = (performance.now() - cur.t0) / 1000;
  // läktaren bakom målet: tre rader publik som gungar, och en sarg
  P.rect(0, 0, GW, 30, 0x3e2c40);
  const PUB = [PAL.rod, PAL.gul, PAL.vitt, PAL.bla, [0xd2ec78, 0x78be4a, 0x3f8e48]], mix = A().mix, H = A().hash;
  for (let r = 0; r < 4; r++) for (let k = -1; k < 26; k++) {
    const h = H(k, r, 7); if (h < 0.08) continue;
    const x = k * 6 + (r & 1) * 3, y = r * 6 - 1 + (H(k, r, 8) < 0.5 && Math.floor(T * 3 + k) % 2 ? -1 : 0), f = PUB[(h * 97 | 0) % 5], hu = PAL.hud[(h * 5) | 0], q = (c) => mix(c, 0x3e2c40, 0.42 - r * 0.08);
    P.rect(x, y + 1, 4, 3, q(hu[1])); P.rect(x + 3, y + 2, 1, 2, q(hu[2])); P.rect(x, y, 4, 1, q([0x643c28, 0xf6cc58, 0x40344c, 0xec8432][(h * 53 | 0) % 4])); P.rect(x - 1, y + 4, 6, 4, q(f[1])); P.rect(x - 1, y + 4, 6, 1, q(f[0]));
  }
  P.rect(0, 24, GW, 6, PAL.vitt[1]); P.rect(0, 24, GW, 1, PAL.vitt[0]); P.rect(0, 29, GW, 1, PAL.vitt[2]); for (let x = 2; x < GW; x += 14) { P.rect(x, 26, 7, 2, PAL.rod[1]); P.rect(x, 27, 7, 1, PAL.rod[2]); }
  // gräset med klippränder (bredare närmast) och klippta strån
  for (let y = 30; y < GH; y++) for (let x = 0; x < GW; x++) {
    const b = (y < 36 ? 0 : y < 44 ? 1 : y < 54 ? 0 : y < 66 ? 1 : 0), c = b ? mix(PAL.gras[1], PAL.gras[2], 0.5) : mix(PAL.gras[1], PAL.gras[0], 0.3);
    P.px(x, y, H(x, (y + (x % 3) * 2) >> 2, 93) < 0.12 ? mix(c, b ? PAL.gras[3] : PAL.gras[0], 0.3) : c);
  }
  P.rect(0, 30, GW, 1, PAL.gras[4], 0.55);
  // nätet: skuggan innanför målet, bakre stången och maskorna (tätare i sidorna, där nätet går bakåt)
  P.rect(G0.x0, G0.y0, G0.x1 - G0.x0, G0.y1 - G0.y0, 0x2a1c3a, 0.34);
  P.rect(G0.x0, G0.y1 - 6, G0.x1 - G0.x0, 6, PAL.gras[4], 0.35);
  for (let y = G0.y0; y < G0.y1; y++) for (let x = G0.x0; x < G0.x1; x++) {
    const sida = Math.min(x - G0.x0, G0.x1 - 1 - x), m = sida < 9 ? 3 : 5, hang = Math.round(Math.sin(x / 9) * 0.8);
    if ((y - G0.y0 + hang + 50) % 5 === 0 || (sida < 9 ? sida % m === 2 : (x - G0.x0) % m === 0)) P.px(x, y, PAL.vitt[0], y < G0.y0 + 3 ? 0.25 : 0.5);
  }
  // mållinjen
  P.rect(0, G0.y1, GW, 1, PAL.vitt[0]);
  // keeperns val: tredjedelarna syns som svaga fält, det valda lyser
  if (roll === 'keeper') {
    const w = (G0.x1 - G0.x0) / 3, puls = Math.floor(T * 3) % 2;
    for (let i = 0; i < 3; i++) {
      const x = Math.round(G0.x0 + i * w), val = pick && !pick.dator && pick.dive === i - 1;
      P.rect(x + 1, G0.y0 + 1, Math.round(w) - 2, G0.y1 - G0.y0 - 2, val ? PAL.gul[1] : PAL.vitt[0], val ? 0.4 : puls ? 0.1 : 0.06);
      pil(P, x + Math.round(w / 2), G0.y0 + 8, i - 1, val ? PAL.gul[1] : PAL.vitt[0], PAL);
    }
  }
  // stolparna och ribban: gräddvita med skugga, konturen läggs efteråt
  const ram = Pix(GW, GH);
  ram.rect(G0.x0 - 3, G0.y0 - 3, 3, G0.y1 - G0.y0 + 4, PAL.vitt[0]); ram.rect(G0.x0 - 1, G0.y0, 1, G0.y1 - G0.y0 + 1, PAL.vitt[2]);
  ram.rect(G0.x1, G0.y0 - 3, 3, G0.y1 - G0.y0 + 4, PAL.vitt[0]); ram.rect(G0.x1 + 2, G0.y0, 1, G0.y1 - G0.y0 + 1, PAL.vitt[2]);
  ram.rect(G0.x0 - 3, G0.y0 - 3, G0.x1 - G0.x0 + 6, 3, PAL.vitt[0]); ram.rect(G0.x0, G0.y0 - 1, G0.x1 - G0.x0, 1, PAL.vitt[2]);
  ram.kontur();
  over(P, ram);
  // keepern: står mitt i målet, eller kastar sig åt det valda hållet
  const dv = roll === 'keeper' && pick && !pick.dator ? pick.dive : 0;
  const kp = keeper(cur.kit, cur.look, A());
  if (dv) {
    // liggande i luften (vriden 90°, så att pixlarna förblir hela)
    const rot = vrid(kp, dv);
    over(P, rot, Math.round((G0.x0 + G0.x1) / 2 + dv * 30 - rot.w / 2), G0.y1 - 22 - rot.h / 2 | 0);
  } else {
    P.skugga((G0.x0 + G0.x1) / 2, G0.y1, 9, 2);
    over(P, kp, Math.round((G0.x0 + G0.x1) / 2 - kp.w / 2), G0.y1 - kp.h + 1 + (Math.floor(T * 2.5) % 2));
  }
  // bollen på straffpunkten (skytten väljer)
  if (roll === 'skott') {
    const bp = Pix(9, 9);
    const v = PAL.vitt, m = 0x463650;
    for (const [y, a, b] of [[1, 3, 5], [2, 2, 6], [3, 1, 7], [4, 1, 7], [5, 1, 7], [6, 2, 6], [7, 3, 5]]) for (let x = a; x <= b; x++) bp.px(x, y, x + y > 10 ? v[2] : x + y > 6 ? v[1] : v[0]);
    for (const [x, y] of [[4, 3], [3, 4], [4, 4], [5, 4], [4, 5], [1, 3], [7, 3], [2, 6], [6, 6], [4, 1]]) bp.px(x, y, m);
    bp.kontur();
    P.skugga(GW / 2, 77, 4, 1);
    over(P, bp, GW / 2 - 4 | 0, 69);
    // siktet där spelaren tryckte
    if (pick && !pick.dator) {
      const cx = (G0.x0 + G0.x1) / 2, hw = (G0.x1 - G0.x0) / 2;
      sikteRing(P, Math.round(cx + pick.x * hw), Math.round(G0.y1 - pick.y * (G0.y1 - G0.y0)), PAL);
    }
  }
  if (pick?.dator) P.rect(0, 0, GW, GH, 0x2a1c1e, 0.25);
  const g = cv.getContext('2d');
  g.clearRect(0, 0, GW, GH);
  g.drawImage(P.canvas(), 0, 0);
}
// lägg en buffert ovanpå en annan (bara ritade punkter)
function over(P, Q, ox = 0, oy = 0) {
  for (let y = 0; y < Q.h; y++) for (let x = 0; x < Q.w; x++) { const c = Q.get(x, y); if (c >= 0) P.px(ox + x, oy + y, c); }
}
// pil åt sidan (eller en prick för «stå kvar»)
function pil(P, x, y, d, c, PAL) {
  const k = PAL.kontur;
  if (!d) { P.rect(x - 2, y - 2, 5, 5, k); P.rect(x - 1, y - 1, 3, 3, c); return; }
  // en triangel som pekar åt d, med kontur
  for (let i = 0; i < 5; i++) { const h = 4 - i; P.rect(x + d * (i - 2), y - h - 1, 1, 2 * h + 3, k); }
  for (let i = 0; i < 4; i++) { const h = 3 - i; P.rect(x + d * (i - 2), y - h, 1, 2 * h + 1, c); }
}
// siktet: en guldring med kors och mörk kontur
function sikteRing(P, x, y, PAL) {
  const k = PAL.kontur, g = PAL.gul[1], l = PAL.gul[0];
  for (let a = 0; a < 32; a++) { const v = a / 32 * Math.PI * 2, px = Math.round(x + Math.cos(v) * 5), py = Math.round(y + Math.sin(v) * 5); P.px(px, py, k); }
  for (let a = 0; a < 32; a++) { const v = a / 32 * Math.PI * 2, px = Math.round(x + Math.cos(v) * 4), py = Math.round(y + Math.sin(v) * 4); P.px(px, py, g); }
  P.rect(x - 7, y, 3, 1, g); P.rect(x + 5, y, 3, 1, g); P.rect(x, y - 7, 1, 3, g); P.rect(x, y + 5, 1, 3, g); P.px(x, y, l);
}
// keepern i helfigur, ritad i kod (16 × 32): dräktens färger, hud och hår från spelaren, gräddvita handskar
const HAR = [[0x6e6484, 0x40344c, 0x281e34], [0x96603c, 0x643c28, 0x422424], [0xd09a5c, 0x986038, 0x68402e], [0xfff0a0, 0xf6cc58, 0xcc8e3a], [0xffc05c, 0xec8432, 0xb84e2c], [0xfaf6f0, 0xd4d0dc, 0xa29eb8]];
function keeper(kit, look, K) {
  const { Pix, PAL } = K, P = Pix(22, 33), ramp = window.PFA._.ramp;
  const hud = PAL.hud[look.skin | 0] || PAL.hud[0], har = HAR[look.hairCol | 0] || HAR[0];
  const s = ramp(kit.shirt ?? 0x86c04a), s2 = ramp(kit.shirt2 ?? 0x3a2c2e), b = ramp(kit.shorts ?? 0x3a2c2e), so = ramp(kit.socks ?? kit.shirt ?? 0x86c04a), sk = ramp(0x463650), v = PAL.vitt, cx = 11;
  // ett block med ljus vänsterkant och skugga till höger och nertill
  const bl = (x, y, w, h, r) => { P.rect(x, y, w, h, r[1]); P.rect(x, y, 1, h, r[0]); P.rect(x + w - 1, y, 1, h, r[2]); if (h > 3) P.rect(x + 1, y + h - 1, w - 1, 1, r[2]); };
  for (const lx of [cx - 5, cx + 2]) { P.rect(lx, 22, 3, 3, hud[1]); P.px(lx + 2, 23, hud[2]); P.px(lx + 2, 24, hud[2]); P.px(lx, 23, hud[0]); bl(lx, 25, 3, 5, so); P.rect(lx, 25, 3, 1, s2[1]); bl(lx - (lx < cx ? 1 : 0), 30, 4, 2, sk); P.rect(lx - (lx < cx ? 1 : 0), 31, 4, 1, v[0]); }
  bl(cx - 5, 18, 10, 5, b); P.rect(cx - 1, 20, 2, 3, b[3]); P.rect(cx - 5, 18, 10, 1, b[3]);
  bl(cx - 6, 9, 12, 9, s); P.rect(cx - 6, 9, 12, 1, s2[0]); P.rect(cx - 6, 10, 12, 1, s2[1]); P.rect(cx - 2, 9, 4, 1, hud[2]); P.rect(cx - 5, 11, 2, 3, s[0]); P.rect(cx + 3, 12, 2, 5, s[2]); P.px(cx - 1, 13, s2[1]); P.px(cx, 13, s2[1]); P.px(cx, 14, s2[1]); P.px(cx, 15, s2[1]);
  bl(cx - 9, 10, 3, 4, s); bl(cx - 10, 13, 3, 3, s); bl(cx + 6, 10, 3, 4, s); bl(cx + 7, 13, 3, 3, s); P.rect(cx - 10, 15, 3, 1, s2[1]); P.rect(cx + 7, 15, 3, 1, s2[1]);
  for (const x of [cx - 11, cx + 7]) { P.rect(x, 16, 4, 4, v[0]); P.rect(x, 19, 4, 1, v[2]); P.px(x + 3, 17, v[1]); P.px(x + 3, 18, v[2]); P.px(x + 1, 19, 0xb0a4b0); }
  // huvudet: hår med glans, ögon, bryn och mun
  P.rect(cx - 4, 1, 8, 7, hud[1]); P.rect(cx - 3, 8, 6, 1, hud[2]); P.rect(cx - 4, 3, 1, 4, hud[0]); P.rect(cx + 3, 3, 1, 5, hud[2]); P.px(cx - 5, 4, hud[1]); P.px(cx - 5, 5, hud[2]); P.px(cx + 4, 4, hud[2]); P.px(cx + 4, 5, hud[2]);
  P.rect(cx - 3, 0, 6, 1, har[0]); P.rect(cx - 4, 1, 8, 2, har[1]); P.rect(cx - 2, 1, 3, 1, har[0]); P.px(cx - 4, 3, har[1]); P.px(cx + 3, 3, har[2]); P.rect(cx + 2, 1, 2, 2, har[2]);
  for (const x of [cx - 2, cx + 1]) { P.px(x, 4, 0x3a2038); P.px(x, 5, 0x3a2038); } P.px(cx - 1, 7, hud[2]); P.px(cx, 7, hud[2]);
  P.kontur();
  return P;
}
// vrid en buffert 90° (d = −1 åt vänster, 1 åt höger), huvudet åt kastets håll
function vrid(Q, d) {
  const R = A().Pix(Q.h, Q.w);
  for (let y = 0; y < Q.h; y++) for (let x = 0; x < Q.w; x++) {
    const c = Q.get(x, y); if (c < 0) continue;
    if (d < 0) R.px(y, Q.w - 1 - x, c); else R.px(Q.h - 1 - y, x, c);
  }
  return R;
}
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
