// Pixel FC – start. En canvas i enhetens egna pixlar ritar klubbens äng eller matchen (×k, heltal), och menyerna är
// HTML ovanpå (css/spel.css) i samma pixelstil. Scenerna: ny klubb → klubben ⇄ matchen. Allt sparas i localStorage.
import { startaAppuppdatering } from './appupdate.js';
import { installCss } from './ui/gfx.js';
import * as G0 from './game/sim.js';
import { makeClubView, pitchLvl } from './view/klubb.js';
import { makeMatchView } from './view/matchvy.js';
import { minute as matchMinute } from './game/match.js';
import { t, num, LANG } from './i18n.js';
import { VERSION, STATS_APP } from './config.js';
import { unlockAudio, play, music } from './sound.js';
import { bindSave, claimPending, owns, kop } from './kop.js';
import { startOffer, maybeOffer } from './offer.js';
import { startShop } from './shop.js';
import { startNotify } from './notify.js';
import { happyMoment } from './rate.js';
import { makePlayer, rng } from './game/data.js';
import * as UI from './ui/skarmar.js';
import { guide } from './ui/guide.js';
import { kompisMatch } from './game/kompis.js';
import { synka as kompisSynka } from './kompisnat.js';
import { startKompisar } from './ui/kompisar.js';
import { valdBoll, valtTema } from './utseende.js';
import * as UTS from './utseende.js';
import * as PASS from './pass.js';
import './ui/kopnya.js';   // p8 klubbpasset och p9 utseendet: butikens nya rader, passet och valet av boll och arena

startaAppuppdatering();   // tidigt: Capgo vill ha notifyAppReady inom 15 s

const SAVE = 'pixelfc.save', PROG = 'pixelfc.prog';
const readJSON = (k, d) => { try { return JSON.parse(localStorage.getItem(k) || 'null') ?? d; } catch { return d; } };
const writeJSON = (k, v) => { try { localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v)); } catch { /* full eller privat */ } };
const prog = readJSON(PROG, { days: [], happy: 0 });

const canvas = document.getElementById('cv');
const ctx = canvas.getContext('2d', { alpha: false });
let dpr = 1, K = 2;
function resize() {
  dpr = window.devicePixelRatio || 1;
  canvas.width = Math.round(window.innerWidth * dpr); canvas.height = Math.round(window.innerHeight * dpr);
  canvas.style.width = window.innerWidth + 'px'; canvas.style.height = window.innerHeight + 'px';
  // 1 bildpunkt = 2 CSS-pixlar (Drömgården-regeln), i hela enhetspixlar; iPad får ×3 så att planen inte blir pytteliten
  const css = window.innerWidth >= 700 ? 3 : 2;
  K = Math.max(1, Math.round(css * dpr));
}
// matchens fria yta i bildpunkter: upptill under resultatrutan (så att hela det övre målet syns), nedtill kommentaren och knapparna
function matchPads() {
  const h = document.getElementById('mhud'), c = document.getElementById('kommentar');
  if (!h || !c) return null;
  const top = h.getBoundingClientRect().bottom + 2;
  const bot = window.innerHeight - c.getBoundingClientRect().top + 4;
  return [top * dpr / K, bot * dpr / K];
}
window.addEventListener('resize', resize);
window.addEventListener('orientationchange', () => setTimeout(resize, 200));
resize();

// ---------- spelets läge ----------
export const G = {
  S: null, scene: 'klubb', club: makeClubView(), match: null, prog,
  owns, kop,
  st8(h, falt) { try { window.stats8?.h(h, falt); } catch { /* ingen statistik */ } },
  persist() { if (G.S) writeJSON(SAVE, G0.serialize(G.S)); },
  scout: () => owns('scout'), coach: () => owns('coach'),
  toast: (s) => UI.toast(s),
  refresh: () => UI.refresh(G),
  days: () => prog.days.length,
  happy(why) { prog.happy = (prog.happy | 0) + 1; writeJSON(PROG, prog); happyMoment(why, prog.days.length); },
  newClub(opt) {
    G.S = G0.newGame(opt);
    claimPending(G.S);
    G.persist();
    G.st8('klubb_skapad');
    G.scene = 'klubb'; G.club.centered = false;
    UI.mountClub(G);
    guide.start(G);
  },
  // spela nästa match: förbered den och visa matchvyn
  playMatch() {
    const S = G.S; G0.tick(S);
    const M = G0.prepareMatch(S);
    if (!M) { UI.seasonEnd(G); return; }
    S._scout = owns('scout');
    G.match = { M, V: makeMatchView(M, { pitchLvl: pitchLvl(S), arena: arenaOf(S, M), boll: valdBoll(), tema: valtTema(), onEvent: (e) => UI.matchEvent(G, e) }) };
    G.scene = 'match';
    play('bell');
    UI.mountMatch(G);
    if (!S.stats.matches) G.st8('forsta_match');
  },
  // kompismatchen (ui/kompisar.js): två klubbars bilder, ett frö. Påverkar inte serien, kassan eller konditionen.
  // K = { hem, bort, seed, mig (0, 1 eller −1), interaktiv (taktik och byten), rubrik, slut(M) }. Läktarna är hemmalagets.
  playKompis(K) {
    const M = kompisMatch(K.hem, K.bort, K.seed);
    M.meta = { type: 'kompis', home: true, oppName: K.bort.name, seed: K.seed };
    // uppspelningen av en ligamatch: servern spelade utan avgörande ögonblick (M.choose), så de får aldrig kopplas in här,
    // oavsett inställningen i Meny. Försök att sätta M.choose ignoreras. Vänmatchen (interaktiv) får ha dem.
    if (!K.interaktiv) Object.defineProperty(M, 'choose', { get: () => null, set: () => {}, configurable: true });
    const a = K.hem.arena || {}, cap = 100 + G0.BUILDINGS.lang.cap[a.lang | 0] + G0.BUILDINGS.kort.cap[a.kort | 0];
    const arena = { lang: a.lang | 0, kort: a.kort | 0, ljus: a.ljus | 0, fyll: Math.min(1, (a.fans || 60) / cap), folk: Math.min(cap, a.fans || 60), kit: K.hem.kit, home: 0 };
    G.match = {
      M, V: makeMatchView(M, { pitchLvl: Math.min(4, ((a.lang | 0) + (a.kort | 0)) >> 1), arena, boll: valdBoll(), tema: valtTema(), onEvent: (e) => UI.matchEvent(G, e) }),
      kompis: { namn: [K.hem.name, K.bort.name], kit: [K.hem.kit, K.bort.kit], crest: [K.hem.crest, K.bort.crest], mig: K.mig ?? 0, interaktiv: !!K.interaktiv, rubrik: K.rubrik || '', slut: K.slut },
    };
    G.scene = 'match';
    play('bell');
    UI.mountMatch(G);
  },
  // matchen är slut (spelad eller hoppad över): in i serien, rapporten
  endMatch() {
    const { M } = G.match;
    const R = G0.applyMatch(G.S, M);
    G.persist();
    G.scene = 'klubb';
    G.match = null;
    if (R.win && G.S.stats.wins === 1) { G.st8('forsta_vinst'); G.notisAsk = true; }
    if (R.win) G.happy('vinst');
    UI.mountClub(G);
    UI.matchReport(G, R);
  },
};
window.__pfc = { G, sim: G0, makeMatchView, arenaOf: (S, M) => arenaOf(S, M), pass: PASS, utseende: UTS };
G0.hooks.ev = (namn, falt) => G.st8(namn, falt);     // säsong klar och kassan räckte inte (sim.js)
// läktarna och publiken runt matchplanen: hemma våra egna byggen och supportrar (fler platser = fler åskådare),
// borta en arena som passar serien
function arenaOf(S, M) {
  if (M.meta?.home) {
    const cap = G0.capacity(S), att = Math.min(cap, S.fans);
    return { lang: S.buildings.lang, kort: S.buildings.kort, ljus: S.buildings.ljus, skarm: S.buildings.skarm | 0, fyll: att / cap, folk: att, kit: S.club.kit, home: 0 };
  }
  // borta: datorlagets arena efter serien (sim.AI_ARENA, s6: Pixelligans klubbar har läktare på nivå 7–8 och en storbildsskärm)
  const d = Math.max(0, Math.min(4, S.div | 0)), AI = G0.AI_ARENA;
  return { lang: AI.lang[d], kort: AI.kort[d], ljus: AI.ljus[d], skarm: [2, 1, 0, 0, 0][d], fyll: 0.75, folk: [6000, 2500, 900, 250, 90][d], kit: M.teams[1].kit, home: 1 };
}
G.S_scoutSync = () => { if (G.S) G.S._scout = owns('scout'); };

// stjärnan i startpaketet: anfallaren Zlatko Kvarn, förmåga ~70
function addStar(S) {
  if (!S || S.squad.length >= G0.SQUAD_MAX) return false;
  if (S.squad.some((p) => p.star)) return true;
  const p = makePlayer(rng(4242), 'FW', 70, { age: 27 });
  Object.assign(p, { fn: 'Zlatko', ln: 'Kvarn', star: true, gold: true, pot: 78, att: 74, spd: 70, pas: 64, look: { skin: 2, hair: 3, hairCol: 0, beard: 1 } });
  S.squad.push(p); G0.autoLineup(S);
  return true;
}
bindSave(() => G.S, () => { G.persist(); G.refresh(); }, addStar);

// ---------- ritloopen ----------
let last = performance.now(), hudT = 0;
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  const cw = canvas.width, ch = canvas.height;
  if (G.scene === 'match' && G.match) {
    const { M, V } = G.match;
    V.update(dt);
    const pk = cw + 'x' + ch;   // räknas om när skärmen vrids eller ändrar storlek
    if (G.match.padsKey !== pk || !G.match.pads) { G.match.pads = matchPads(); G.match.padsKey = pk; }
    const pads = G.match.pads || [30, 40];
    V.draw(ctx, cw, ch, K, pads[0], pads[1]);
    UI.matchTick(G);
    if (M.done && !G.match.endT) G.match.endT = now;
    // efter slutsignalen jublar vinnarna och förlorarna sätter sig en stund innan rapporten kommer
    if (G.match?.endT && now - G.match.endT > 3400 && !G.match.ended) { G.match.ended = true; UI.matchFinal(G); }
  } else if (G.S) {
    if (!G.club.centered) { G.club.center(cw / K, ch / K, 60 * dpr / K, 170 * dpr / K); G.club.centered = true; }
    G.club.update(dt, G.S);
    G.club.draw(ctx, cw, ch, K, G.S);
    hudT -= dt;
    if (hudT <= 0) { hudT = 0.5; G0.tick(G.S); UI.refresh(G); }
    G.club.hud();            // kassans uppräkning när mynten landar, tipset om byggnaderna (view/klubbhud.js)
  } else {
    // ingen klubb än: ängen med träd i kanterna
    const w = Math.ceil(cw / K), h = Math.ceil(ch / K); ctx.imageSmoothingEnabled = false;
    ctx.drawImage(window.PFA.omrade(0, 0, w, h), 0, 0, w * K, h * K);
    [[-8, 6, 0], [22, -6, 4], [w - 26, 2, 5], [w - 52, -10, 1], [w / 2 - 16, -4, 9], [-14, h - 48, 8], [w - 22, h - 46, 2]].forEach(([x, y, s]) => ctx.drawImage(window.PFA.natur('trad', s), Math.round(x) * K, Math.round(y) * K, 32 * K, 40 * K));
  }
  requestAnimationFrame(frame);
}

// ---------- dra i ängen, trycka på byggnaderna ----------
let drag = null;
canvas.addEventListener('pointerdown', (e) => {
  unlockAudio();
  if (G.scene !== 'klubb' || !G.S) return;
  drag = { x: e.clientX, y: e.clientY, cx: G.club.cam.x, cy: G.club.cam.y, moved: false };
  canvas.setPointerCapture?.(e.pointerId);
});
canvas.addEventListener('pointermove', (e) => {
  if (!drag) return;
  const dx = (e.clientX - drag.x) * dpr / K, dy = (e.clientY - drag.y) * dpr / K;
  if (Math.abs(dx) + Math.abs(dy) > 3) drag.moved = true;
  G.club.cam.x = drag.cx - dx; G.club.cam.y = drag.cy - dy;
});
canvas.addEventListener('pointerup', (e) => {
  if (!drag) return;
  const d = drag; drag = null;
  if (d.moved || G.scene !== 'klubb') return;
  const wx = G.club.cam.x + e.clientX * dpr / K, wy = G.club.cam.y + e.clientY * dpr / K;
  const hit = G.club.hit(wx, wy);
  G.club.tapped(hit);      // mynten flyger från byggnaden som trycktes; tipset om byggnaderna försvinner
  if (hit) UI.tapPlace(G, hit, wx, wy);
});
canvas.addEventListener('pointercancel', () => { drag = null; });
// statistiken: «Till slut» i matchen (knappen data-m="slut" i skarmar.js). Fångas före knappens egen hanterare, så att
// minuten är den då spelaren hoppade över. Platsen = kvarten (m0, m15 … m75), en gång per match.
document.addEventListener('click', (e) => {
  const M = G.match?.M;
  if (G.scene !== 'match' || !M || M.done || G.match.hoppad || !e.target.closest?.('[data-m="slut"]')) return;
  G.match.hoppad = true;
  G.st8('match_overhoppad', { plats: 'm' + Math.min(75, Math.floor((matchMinute(M) - 1) / 15) * 15) });
}, true);
document.addEventListener('pointerdown', unlockAudio, { once: true });

// ---------- appen kommer fram / går undan ----------
document.addEventListener('visibilitychange', () => { if (document.hidden) G.persist(); else if (G.S) { G0.tick(G.S); UI.refresh(G); kompisSynka(G); } });
window.addEventListener('pagehide', () => G.persist());
{
  const d = new Date(), k = `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
  if (!prog.days.includes(k)) { prog.days.push(k); if (prog.days.length > 120) prog.days.shift(); writeJSON(PROG, prog); }
}

// ---------- start ----------
installCss();
const raw = localStorage.getItem(SAVE);
G.S = raw ? G0.deserialize(raw, LANG, navigator.language || '') : null;
try { window.stats8?.start(STATS_APP, { version: VERSION, befintlig: false }); } catch { /* ingen statistik */ }
startNotify(G);
startOffer();
startShop(() => { G.persist(); G.refresh(); });
if (G.S) {
  const before = G.S.pending;
  G0.tick(G.S);
  claimPending(G.S);
  G.S._scout = owns('scout');
  UI.mountClub(G);
  // välkommen tillbaka: kassaskåpet har fyllts
  if (G.S.pending - before > 50 && G.S.pending > 200) UI.welcomeBack(G);
  else if (maybeOffer(G.S)) UI.openShop(G, 'starter', 'erbjudande');
  guide.resume(G);
  kompisSynka(G);          // klubbens bild till kompisarna (bara om spelaren har en klubbkod)
} else UI.newClubScreen(G);
startKompisar(G);
music('meny');
requestAnimationFrame((n) => { last = n; frame(n); });
window.__pfc.ready = true;
