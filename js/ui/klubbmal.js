// SÄSONGSMÅLEN OCH DAGENS UPPDRAG på skärmen (apprapporten s1). Knappen «Mål» på klubbskärmen (höger kolumn, under
// Fler spel) öppnar rutan med styrelsens tre mål och dagens tre uppdrag. Klara mål firas med konfetti när klubbskärmen
// syns, klara uppdrag hämtas med ett tryck. Vid säsongsstart visas de nya målen. Logiken står i js/game/mal.js.
import { t, num, ordinal } from '../i18n.js';
import { icon } from './gfx.js';
import * as MAL from '../game/mal.js';
import * as SIM from '../game/sim.js';
import { ikoner } from '../view/pokalart.js';
import { openPokal } from './pokalskap.js';
import * as VCUI from './varldscup.js';   // målet «Topp 2 → Världscupen» (s9)
import { play } from '../sound.js';
import { fritt, visat } from '../offer.js';
import { sheet, closeSheet, ruta, stangRuta, toast, divName, BN, refresh, openShop } from './skarmar.js';
import * as UPP from '../uppflytt.js';
import * as KN from './kopnya.js';    // månadens klubbpass överst i Mål (p8)

ikoner();   // målblocket m.fl. i PFA.ikon innan någon ikon ritas
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const guideKlar = () => { try { return !!JSON.parse(localStorage.getItem('pixelfc.guide') || '{}').done; } catch { return true; } };
const fmtTid = (ms) => { const s = Math.max(0, Math.floor(ms / 1000)); return `${Math.floor(s / 3600)}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };

// ---------- texterna ----------
const MAL_IK = { plac: 'tabell', vinster: 'stjarna', mal: 'boll', cup: 'pokal', bygg: 'hammare', fans: 'hjarta', publik: 'tribun' };
export function malText(S, g, div = S.div) {
  switch (g.typ) {
    case 'plac': return g.need === 1 ? t('Vinn {d}', 'Win {d}', { d: divName(div) }) : g.need === 2 && div > 0 ? t('Gå upp till {d}', 'Get promoted to {d}', { d: divName(div - 1) }) : t('Sluta topp {n}', 'Finish in the top {n}', { n: g.need });
    case 'vinster': return t('Vinn {n} seriematcher', 'Win {n} league games', { n: g.need });
    case 'mal': return t('Gör {n} mål i serien', 'Score {n} league goals', { n: g.need });
    case 'cup': return g.need >= 3 ? t('Vinn cupen', 'Win the cup') : g.need === 2 ? t('Nå cupfinalen', 'Reach the cup final') : t('Nå cupens semifinal', 'Reach the cup semi-final');
    case 'bygg': return t('Bygg ut {b} till nivå {n}', 'Upgrade {b} to level {n}', { b: t(...BN[g.b]), n: g.need });
    case 'fans': return t('Nå {n} supportrar', 'Reach {n} fans', { n: num(g.need) });
    case 'publik': return t('{n} åskådare på en hemmamatch', '{n} fans at a home game', { n: num(g.need) });
    default: return '';
  }
}
const UPP_IK = { match: 'spela', vinst: 'stjarna', traning: 'kon', kassa: 'kassa', varva: 'scout', bygg: 'hammare', malx: 'boll', gava: 'gava', nolla: 'skold' };
export function uppdragText(u) {
  switch (u.typ) {
    case 'match': return u.need > 1 ? t('Spela {n} matcher', 'Play {n} matches', { n: u.need }) : t('Spela en match', 'Play a match');
    case 'vinst': return t('Vinn en match', 'Win a match');
    case 'traning': return u.need > 1 ? t('Träna laget {n} gånger', 'Train the team {n} times', { n: u.need }) : t('Träna laget', 'Train the team');
    case 'kassa': return t('Hämta kassaskåpet', 'Collect the safe');
    case 'varva': return t('Värva en spelare', 'Sign a player');
    case 'bygg': return t('Bygg ut något', 'Upgrade a building');
    case 'malx': return t('Gör {n} mål', 'Score {n} goals', { n: u.need });
    case 'gava': return t('Ta emot dagens gåva', "Collect today's gift");
    case 'nolla': return t('Håll nollan i en match', 'Keep a clean sheet');
    default: return '';
  }
}
const belonTxt = (g) => `${icon('mynt', 1)}<span>+${num(g.belon)}</span>${g.fans ? ` ${icon('hjarta', 1)}<span>+${num(g.fans)}</span>` : ''}`;
const stapel = (cur, need) => `<span class="bar malbar"><i style="width:${Math.round(Math.max(0, Math.min(1, need ? cur / need : 0)) * 100)}%"></i></span>`;

// ett mål som rad: ikon, text, framsteg och belöning; klara med bock, missade bleka
function malRad(S, g) {
  const f = MAL.framsteg(S, g);
  let sub;
  if (g.typ === 'plac') sub = f.klar ? t('Klart!', 'Done!') : f.cur ? t('Just nu: {p} plats', 'Right now: {p} place', { p: ordinal(f.cur) }) : t('Avgörs när säsongen är slut', 'Decided when the season ends');
  else if (f.klar) sub = t('Klart!', 'Done!');
  else if (f.miss) sub = t('Går inte längre i år', 'Out of reach this year');
  else sub = `${stapel(f.cur, f.need)} <span class="hel">${num(Math.min(f.cur, f.need))} / ${num(f.need)}</span>`;
  const hint = g.typ === 'publik' && !f.klar && g.need > SIM.capacity(S) ? `<small class="fel">${t('Kräver fler platser: bygg läktare', 'Needs more seats: build stands')}</small>` : '';
  return `<div class="malrad ${f.klar ? 'klar' : f.miss ? 'miss' : ''}"><span class="malik">${icon(MAL_IK[g.typ] || 'stjarna')}${f.klar ? '<b class="bock">✓</b>' : ''}</span>
    <span class="txt"><b>${malText(S, g)}</b><small>${sub}</small>${hint}</span><span class="belon">${belonTxt(g)}</span></div>`;
}
function uppdragRad(u, i) {
  const knapp = u.hamtad ? `<b class="bock">✓</b>` : u.klar ? `<button class="knapp gron liten" data-act="hamta" data-i="${i}" id="upp-hamta-${i}">${t('Hämta', 'Collect')}<span class="hel">${icon('mynt', 1)}${num(u.belon)}</span></button>` : `<span class="belon">${icon('mynt', 1)}<span>+${num(u.belon)}</span></span>`;
  return `<div class="malrad uppd ${u.hamtad ? 'klar' : ''}"><span class="malik">${icon(UPP_IK[u.typ] || 'stjarna')}</span>
    <span class="txt"><b>${uppdragText(u)}</b><small>${stapel(u.cur, u.need)} <span class="hel">${u.cur} / ${u.need}</span></small></span>${knapp}</div>`;
}

// ---------- rutan «Mål» ----------
export function openMal(G) {
  const S = G.S; if (!S) return;
  MAL.sakerstall(S);
  S.mal.sett = S.season; G.persist();
  let timer = 0, sh = null;
  const cur = () => { const a = $('#ark .bladkropp'), y = a?.scrollTop; sh?.render(); if (a) a.scrollTop = y; };
  sh = sheet(t('Mål och uppdrag', 'Goals and tasks'), 'mal', (acts) => {
    acts.hamta = (el) => {
      const n = MAL.hamta(S, +el.dataset.i); if (!n) return;
      play('cash'); G.persist(); G.st8('uppdrag');
      konfetti(14); toast(t('+{n} till kassan', '+{n} to the bank', { n: num(n) }));
      cur(); refresh(G);
    };
    acts.pokal = () => openPokal(G);
    acts.pass = () => KN.openPass(G);
    acts.vc = () => VCUI.openVarldscup(G, () => openMal(G));   // världscupen (s9)
    clearInterval(timer); timer = setInterval(() => { const el = $('#upp-tid'); if (!el) { clearInterval(timer); return; } el.textContent = fmtTid(MAL.tillMidnatt()); if (MAL.nyDag(S)) { G.persist(); cur(); } }, 1000);
    const klara = S.mal.lista.filter((g) => g.klar).length;
    return KN.malPanel(G) + `<p class="rubrik malrub">${t('Styrelsens mål', "The board's goals")} <small>${t('Säsong {n}', 'Season {n}', { n: S.season })} · ${klara}/3</small></p>
      <div class="mallista">${S.mal.lista.map((g) => malRad(S, g)).join('')}${VCUI.malRad(S)}</div>
      <p class="rubrik malrub">${t('Dagens uppdrag', "Today's tasks")} <small>${t('Nya om', 'New in')} <span id="upp-tid" class="hel">${fmtTid(MAL.tillMidnatt())}</span></small></p>
      <div class="mallista">${(S.uppdrag?.lista || []).map(uppdragRad).join('')}</div>
      <p class="liten">${t('Belöningen för ett mål kommer direkt när det är klart. Missar du något händer inget, och i morgon kommer nya uppdrag.', 'The reward for a goal comes as soon as it is done. Nothing happens if you miss something, and new tasks come tomorrow.')}</p>
      <p><button class="knapp" data-act="pokal" style="width:100%">${icon('pokalskap')} ${t('Pokalskåpet', 'Trophy cabinet')}</button></p>`;
  }, { name: 'mal', onClose: () => clearInterval(timer) });
}

// ---------- säsongsstart: de nya målen ----------
export function nySasong(G) {
  const S = G.S; if (!S?.mal) return;
  S.mal.sett = S.season; G.persist();
  sheet(t('Säsong {n}: styrelsens mål', "Season {n}: the board's goals", { n: S.season }), 'mal', (acts) => {
    acts.ok = () => closeSheet();
    return `<p>${t('Styrelsen har satt tre mål för säsongen i {d}. Varje klart mål ger pengar och supportrar.', 'The board has set three goals for the season in {d}. Every goal you reach gives money and fans.', { d: divName(S.div) })}</p>
      <div class="mallista">${S.mal.lista.map((g) => malRad(S, g)).join('')}</div>
      <p class="liten">${t('Målen och dagens uppdrag finns alltid under Mål på klubbskärmen.', "The goals and today's tasks are always under Goals on the club screen.")}</p>
      <div class="fot"><button class="knapp gron" data-act="ok" id="mal-ok" style="width:100%;min-height:52px">${icon('spela')} ${t('Kör!', "Let's go!")}</button></div>`;
  }, { name: 'nyamal' });
  play('fanfare');
}
// säsongsslutets ruta: hur det gick med målen (r.mal från sim.endSeason)
export function sasongSlutHtml(S, sum, div) {
  if (!sum) return '';
  return `<div class="panel nasta"><p class="rubrik">${t('Styrelsens mål: {a} av {b}', "The board's goals: {a} of {b}", { a: sum.klara, b: sum.lista.length })}</p>
    ${sum.lista.map((g) => `<div class="malrad liten ${g.klar ? 'klar' : 'miss'}"><span class="malik">${icon(MAL_IK[g.typ] || 'stjarna', 1)}</span><span class="txt">${malText(S, g, div)}</span><b class="${g.klar ? 'bock' : 'kryss'}">${g.klar ? '✓' : '✕'}</b></div>`).join('')}
    ${sum.klara ? `<p class="liten">${t('Belöning för målen: {n}', 'Reward for the goals: {n}', { n: num(sum.pengar) })}</p>` : ''}</div>`;
}

// ---------- firandet ----------
// konfetti i spelets färger: rutor om 2 × 2 bildpunkter som faller i steg
export function konfetti(n = 28) {
  const box = document.createElement('div'); box.className = 'konfetti';
  const farg = ['#f6d050', '#e8604c', '#4c8a36', '#5a90dc', '#fff8ec', '#a874d0'];
  for (let i = 0; i < n; i++) {
    const d = document.createElement('i');
    d.style.left = Math.round(Math.random() * 96) + '%'; d.style.background = farg[i % farg.length];
    d.style.animationDelay = Math.round(Math.random() * 500) + 'ms'; d.style.animationDuration = 1400 + Math.round(Math.random() * 900) + 'ms';
    d.style.setProperty('--x', Math.round((Math.random() - 0.5) * 80) + 'px');
    box.appendChild(d);
  }
  document.body.appendChild(box);
  setTimeout(() => box.remove(), 2600);
}
function fira(G, f) {
  const S = G.S;
  if (f.slag === 'uppdrag') {
    const u = (S.uppdrag?.lista || []).find((x) => x.typ === f.typ);
    if (u) { play('coin'); toast(t('Uppdrag klart: {u}. Hämta under Mål.', 'Task done: {u}. Collect it under Goals.', { u: uppdragText(u) })); }
    return;
  }
  const g = S.mal?.lista.find((x) => x.typ === f.typ && x.klar); if (!g) return;
  play('fanfare'); konfetti();
  ruta(`<div class="belon"><p>${icon('mal', 3)}</p><h3>${t('Mål klart!', 'Goal reached!')}</h3><p><b>${malText(S, g)}</b></p>
    <p class="malbelon">${belonTxt(g)}</p></div>
    <p><button class="knapp gron" data-r="stang" id="fira-ok" style="width:100%">${t('Härligt!', 'Great!')}</button></p>`);
}
let lugn = 0;
// varje halvsekund från refresh() på klubbskärmen: firar det som väntar när inget annat syns, och prickar knappen
export function tick(G) {
  const S = G.S; if (!S || G.scene !== 'klubb') return;
  const knapp = document.getElementById('b-mal');
  if (knapp) {
    const prick = MAL.attHamta(S) > 0 || (S.mal && (S.mal.sett || 0) < S.season && guideKlar()) || (guideKlar() && KN.attHamta() > 0);
    const has = knapp.querySelector('.prick');
    if (prick && !has) knapp.insertAdjacentHTML('beforeend', '<i class="prick"></i>'); else if (!prick && has) has.remove();
  }
  // firandet väntar tills inget ark, ingen ruta och ingen guide har synts på 1,2 s (annars stänger nästa ark rutan)
  const nu = performance.now();
  if ($('#ark.oppen') || $('#ruta.oppen') || $('#guide.pa') || !guideKlar() || $('#toast.syns')) { lugn = nu; return; }
  if (nu - lugn < 1200) return;
  // erbjudandet vid uppflyttning (p5) kommer när det är lugnt, efter de nya målen och aldrig direkt efter en förlust
  if (!S.mal?.fira?.length) {
    if (fritt() && UPP.redo(S) && UPP.starta()) { visat(); lugn = nu; G.st8?.('uppflyttning_erbjudande'); openShop(G, 'coach', 'uppflyttning'); play('fanfare'); }
    return;
  }
  lugn = nu;
  const f = S.mal.fira.shift(); G.persist();
  fira(G, f);
}
