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
  // läktaren bakom målet: mörk med publik i prickar
  P.rect(0, 0, GW, 30, 0x3c3242);
  for (let y = 2; y < 28; y += 3) for (let x = (y % 2) * 2; x < GW; x += 4) {
    const h = A().hash(x, y, 7); if (h < 0.55) P.px(x, y, h < 0.18 ? 0xc23e3a : h < 0.3 ? 0xf6d050 : h < 0.42 ? 0xfff8ec : 0x8a8278);
  }
  // gräset med klippränder
  for (let y = 30; y < GH; y++) P.rect(0, y, GW, 1, Math.floor((y - 30) / 9) % 2 ? PAL.gras[2] : PAL.gras[1]);
  // nätet: bakvägg och maskor
  P.rect(G0.x0, G0.y0, G0.x1 - G0.x0, G0.y1 - G0.y0, PAL.gras[3], 0.55);
  for (let y = G0.y0 + 3; y < G0.y1; y += 4) for (let x = G0.x0; x < G0.x1; x++) P.px(x, y, PAL.vitt[1], 0.45);
  for (let x = G0.x0 + 3; x < G0.x1; x += 4) for (let y = G0.y0; y < G0.y1; y++) P.px(x, y, PAL.vitt[1], 0.45);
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
    bp.ellips(4, 4, 3, 3, PAL.vitt[0]); bp.px(4, 4, 0x3c3242); bp.px(3, 3, 0x3c3242); bp.px(5, 2, 0x5a4a5a); bp.px(2, 5, 0x5a4a5a); bp.px(6, 5, PAL.vitt[2]); bp.px(5, 6, PAL.vitt[2]); bp.kontur();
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
const HAR = [[0x6a5c70, 0x3c3242], [0x7c5236, 0x5a3820], [0xc09060, 0x8e5e36], [0xffe9a0, 0xf2c860], [0xffb85c, 0xe8822e], [0xf2f0ec, 0xcfccd4]];
function keeper(kit, look, K) {
  const { Pix, PAL, mul } = K, P = Pix(22, 33);
  const hud = PAL.hud[look.skin | 0] || PAL.hud[0], har = HAR[look.hairCol | 0] || HAR[0];
  const sh = kit.shirt ?? 0x86c04a, sh2 = kit.shirt2 ?? mul(sh, 0.6), sb = kit.shorts ?? 0x3a2c2e, so = kit.socks ?? sh;
  const cx = 11;
  // ben, strumpor och skor
  for (const lx of [cx - 4, cx + 1]) { P.rect(lx, 22, 3, 3, hud[1]); P.rect(lx, 25, 3, 5, so); P.rect(lx + 2, 25, 1, 5, mul(so, 0.78)); P.rect(lx - (lx < cx ? 1 : 0), 30, 4, 2, 0x3c3242); }
  // byxor
  P.rect(cx - 5, 18, 10, 5, sb); P.rect(cx + 3, 18, 2, 5, mul(sb, 0.78)); P.px(cx - 1, 22, mul(sb, 0.7)); P.px(cx, 22, mul(sb, 0.7));
  // tröjan med andra färgen på axlarna
  P.rect(cx - 6, 9, 12, 10, sh); P.rect(cx + 3, 10, 3, 9, mul(sh, 0.8)); P.rect(cx - 6, 9, 12, 2, sh2); P.rect(cx - 2, 9, 4, 1, hud[1]);
  // armarna ut och ner, handskarna öppna
  P.rect(cx - 9, 10, 3, 3, sh); P.rect(cx - 10, 13, 3, 3, sh); P.rect(cx + 6, 10, 3, 3, mul(sh, 0.9)); P.rect(cx + 7, 13, 3, 3, mul(sh, 0.85));
  P.rect(cx - 11, 16, 4, 3, PAL.vitt[0]); P.px(cx - 11, 18, PAL.vitt[2]); P.rect(cx + 7, 16, 4, 3, PAL.vitt[0]); P.px(cx + 10, 18, PAL.vitt[2]);
  // huvudet med hår
  P.ellips(cx, 4, 3, 4, hud[1]); P.rect(cx + 2, 2, 1, 5, hud[2]);
  P.rect(cx - 3, 0, 7, 2, har[0]); P.rect(cx - 3, 2, 1, 2, har[0]); P.rect(cx + 2, 0, 2, 3, har[1]);
  P.px(cx - 1, 4, 0x3c3242); P.px(cx + 1, 4, 0x3c3242);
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
