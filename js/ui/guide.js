// GUIDEN (grundregel 1c: spelaren gör för att komma framåt). Ett steg som pekar på en knapp går vidare först när
// spelaren trycker på just den: resten av skärmen tonas ned och tar inte emot tryck, knappen lyser och en hand pekar.
// Bara steg som enbart förklarar har «Nästa». «Hoppa över» finns alltid, och guiden kan startas igen i Meny.
// Läget sparas för sig (pixelfc.guide). Stegen kontrolleras ur spelets läge (check()), så de kan inte komma i otakt.
import { t, num } from '../i18n.js';
import { iconUrl } from './gfx.js';
import { giftReady, preview, claim } from '../gavor.js';
import * as MAL from '../game/mal.js';
import { play } from '../sound.js';

const KEY = 'pixelfc.guide';
const read = () => { try { return { step: 0, done: false, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { return { step: 0, done: false }; } };
let st = read(), G = null, el = null, timer = 0, shownStep = -1;
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch { /* ok */ } };
const $ = (s) => document.querySelector(s);
const sheetName = () => ($('#ark.oppen') ? $('#ark .bladhuvud h2')?.textContent : null);
const sheetIs = (n) => !!$('#ark.oppen') && !!document.querySelector(`#ark .bladkropp`) && window.__pfcSheet === n;

// stegen: target = väljare för knappen (null = bara text), done = när steget är klart, text = vad spelaren ska göra
const STEPS = [
  { text: () => t('Välkommen till {k}! Du tar över en liten byklubb på en lerig äng. Målet: Pixelligan. Jag visar hur det går till.', 'Welcome to {k}! You take over a tiny village club on a muddy meadow. The goal: the Pixel League. I will show you how.', { k: G.S.club.name }) + (giftReady() ? ' ' + t('Byn har samlat ihop en första gåva till dig.', 'The village has collected a first gift for you.') : ''), next: true,
    // dagens gåva delas ut redan här (balansen 23 dec): den första belöningen kommer med samma tryck som «Nästa»
    knapp: () => (giftReady() ? t('Ta emot {n}', 'Collect {n}', { n: num(preview(Date.now(), G.S.div).kr) }) : null),
    efter: () => { if (!claim(G.S)) return; MAL.handelse(G.S, 'gava'); play('gift'); G.persist(); G.st8('gava'); G.refresh(); } },
  { target: '#f-laget', text: () => t('Tryck på Laget för att se dina spelare.', 'Tap Team to see your players.'), done: () => !!$('#lt-trupp') },
  { target: '#lt-elva', text: () => t('Tryck på Uppställning.', 'Tap Line-up.'), done: () => !!$('#lt-elva.akt') },
  // m3: guiden förklarar betyget och konditionen innan första matchen
  { target: '#ark .stang', text: () => t('Här står elvan. Siffran är spelarens betyg och stapeln konditionen. Bästa elvan är redan vald, så stäng och spela din första match!', "Here is your XI. The number is the player's rating and the bar is fitness. Your best XI is already picked, so close and play your first match!"), done: () => !$('#ark.oppen') },
  { target: '#spela', text: () => t('Tryck på Spela match.', 'Tap Play match.'), done: () => G.scene === 'match' },
  // m4: vilket lag som är ditt (klubbmärket i resultatrutan)
  { text: () => t('Här ser du matchen! Ditt lag har klubbmärket i resultatrutan och anfaller uppåt. ×1 ×2 ×4 ändrar farten, Taktik låter dig byta spelare.', 'Here is the match! Your team has the club badge in the score box and attacks upwards. ×1 ×2 ×4 changes the speed, Tactics lets you make subs.'), next: true, inMatch: true },
  { wait: true, done: () => G.scene === 'klubb' && !$('#ark.oppen') && G.S.stats.matches > 0 },
  { target: '#f-bygg', text: () => t('Bygg din första läktare så kommer fler åskådare, och du tjänar mer på hemmamatcherna. Tryck på Bygg.', 'Build your first stand to draw more fans and earn more from home games. Tap Build.'), done: () => !!$('#by-lang') || G.S.buildings.lang > 0, before: () => { if (G.S.cash < 600 && G.S.buildings.lang === 0) { G.S.cash = 600; G.persist(); } } },
  { target: '#by-lang', text: () => t('Tryck på Långsidestribun för att bygga den.', 'Tap Main Stand to build it.'), done: () => G.S.buildings.lang > 0, before: () => { if (G.S.cash < 600 && G.S.buildings.lang === 0) { G.S.cash = 600; G.persist(); } } },
  { target: '#ark .stang', text: () => t('Fler platser ger mer biljettpengar. Stäng och träna laget.', 'More seats mean more ticket money. Close and train the team.'), done: () => !$('#ark.oppen') },
  // u11: byggnaderna och planen på ängen går att trycka på (genvägen till Bygg och Laget)
  { text: () => t('Du kan också trycka direkt på en byggnad på ängen för att bygga ut den, och på planen för att se laget.', 'You can also tap a building on the meadow to upgrade it, and the pitch to see your team.'), next: true,
    // har spelaren redan öppnat nästa ark (t.ex. Träning) hoppas tipset över, så att det aldrig stänger in arket
    done: () => shownStep !== st.step && !!$('#ark.oppen') },
  { target: '#f-traning', text: () => t('Tryck på Träning.', 'Tap Training.'), done: () => !!$('#tr-avslut') || !!G.S.training },
  { target: '#tr-avslut', text: () => t('Välj Avslut – då gör laget fler mål.', 'Pick Shooting – your team will score more.'), done: () => !!G.S.training },
  { text: () => t('Träningen tar några minuter, och under tiden vilar laget. Spela nästa match när laget är piggt. Lycka till!', 'Training takes a few minutes, and the team rests meanwhile. Play the next match when they are fresh. Good luck!'), next: true },
];

function mount() {
  if (el) return el;
  el = document.createElement('div'); el.id = 'guide';
  el.innerHTML = `<div class="w1 vagg"></div><div class="w2 vagg"></div><div class="w3 vagg"></div><div class="w4 vagg"></div><div class="hal"></div><img class="hand px" alt=""><div class="ruta panel"><p></p><div class="rad2"><button class="knapp liten" data-g="hoppa"></button><span class="steg"></span><button class="knapp liten gron" data-g="nasta"></button></div></div>`;
  document.body.appendChild(el);
  el.addEventListener('click', (e) => {
    const b = e.target.closest('[data-g]'); if (!b) return;
    if (b.dataset.g === 'hoppa') finish(true);
    if (b.dataset.g === 'nasta') { STEPS[st.step]?.efter?.(); advance(); }
  });
  return el;
}
function hide() { if (el) el.classList.remove('pa'); shownStep = -1; if (G?.match?.V && G.match._guidePaused) { G.match.V.speed = G.match._guidePaused; G.match._guidePaused = 0; } }
function finish(skipped) {
  st.done = true; save(); hide(); clearInterval(timer);
  try { window.stats8?.h(skipped ? 'intro_hoppad' : 'intro_klar'); } catch { /* ok */ }
}
function advance() {
  st.step++; save(); shownStep = -1;
  if (st.step >= STEPS.length) { finish(false); return; }
  check();
}
// var rutan ska stå (apprapporten u11): den får inte täcka det guiden pratar om.
//  · ett ark är öppet: ovanför arket om det får plats (där syns bara ängen), annars längst ner eller längst upp på
//    skärmen, på motsatt sida från knappen – aldrig mitt i arkets lista
//  · knappen ligger på ängen (flikraden, Spela match): strax ovanför knappen, som förut
//  · inget att peka på: ovanför arket om ett ark är öppet, annars en bit upp från botten
function placeBox(ruta, tgt, r, y, h) {
  const H = window.innerHeight, bh = ruta.offsetHeight || 130;
  const safeT = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--safe-t')) || 0;
  const blad = document.querySelector('#ark.oppen .blad');
  const top = (px) => Object.assign(ruta.style, { top: Math.round(px) + 'px', bottom: 'auto' });
  const bottom = (px) => Object.assign(ruta.style, { bottom: Math.round(px) + 'px', top: 'auto' });
  if (blad && (!tgt || blad.contains(tgt))) {
    const bt = blad.getBoundingClientRect().top;
    // ovanför arket, men inte över handen som pekar på stängknappen
    const room = (tgt ? Math.min(bt, y - 36) : bt) - safeT - 12;
    if (room >= bh) { top(Math.max(safeT + 8, (tgt ? Math.min(bt, y - 36) : bt) - bh - 8)); return; }
    if (!tgt) { top(safeT + 8); return; }
    if (r.top < H / 2) bottom(8); else top(safeT + 8);
    return;
  }
  if (!tgt) { bottom(Math.round(H * 0.32)); return; }
  if (r.top < H * 0.45) top(Math.min(H - bh - 8, y + h + 40)); else bottom(Math.max(8, H - y + 40));
}
function layout(s) {
  const E = mount();
  E.classList.add('pa');
  const tgt = s.target ? document.querySelector(s.target) : null;
  const W = window.innerWidth, H = window.innerHeight;
  const ruta = E.querySelector('.ruta'), hal = E.querySelector('.hal'), hand = E.querySelector('.hand');
  const walls = [...E.querySelectorAll('.vagg')];
  E.querySelector('.ruta p').textContent = s.text();
  E.querySelector('[data-g=hoppa]').textContent = t('Hoppa över', 'Skip');
  const nb = E.querySelector('[data-g=nasta]');
  nb.textContent = s.knapp?.() || (st.step === STEPS.length - 1 ? t('Kör igång!', "Let's go!") : t('Nästa', 'Next'));
  nb.style.display = s.next ? '' : 'none';
  const nSteps = STEPS.filter((x) => !x.wait).length, ix = STEPS.slice(0, st.step).filter((x) => !x.wait).length + 1;
  E.querySelector('.steg').textContent = t('Steg {a} av {b}', 'Step {a} of {b}', { a: ix, b: nSteps });
  if (tgt) {
    const r = tgt.getBoundingClientRect(), pad = 4;
    const x = r.left - pad, y = r.top - pad, w = r.width + pad * 2, h = r.height + pad * 2;
    Object.assign(hal.style, { display: '', left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px' });
    // väggarna runt hålet: allt utom knappen är spärrat
    Object.assign(walls[0].style, { left: 0, top: 0, width: W + 'px', height: Math.max(0, y) + 'px' });
    Object.assign(walls[1].style, { left: 0, top: y + h + 'px', width: W + 'px', height: Math.max(0, H - y - h) + 'px' });
    Object.assign(walls[2].style, { left: 0, top: y + 'px', width: Math.max(0, x) + 'px', height: h + 'px' });
    Object.assign(walls[3].style, { left: x + w + 'px', top: y + 'px', width: Math.max(0, W - x - w) + 'px', height: h + 'px' });
    hand.style.display = ''; hand.src = iconUrl('pil_ner', 2);
    Object.assign(hand.style, { left: x + w / 2 - 16 + 'px', top: (r.top > 90 ? y - 34 : y + h + 2) + 'px', transform: r.top > 90 ? '' : 'rotate(180deg)' });
    placeBox(ruta, tgt, r, y, h);
  } else {
    hal.style.display = 'none'; hand.style.display = 'none';
    Object.assign(walls[0].style, { left: 0, top: 0, width: W + 'px', height: H + 'px' });
    for (const w of walls.slice(1)) w.style.width = '0px';
    placeBox(ruta, null);
  }
}
export function check() {
  if (!G || st.done) return;
  const s = STEPS[st.step];
  if (!s) { finish(false); return; }
  if (s.done && s.done()) { advance(); return; }
  if (s.wait) { hide(); return; }
  if (s.inMatch && G.scene !== 'match') { advance(); return; }
  if (!s.inMatch && G.scene === 'match') { hide(); return; }
  // knappen finns inte (än): vänta
  if (s.target && !document.querySelector(s.target)) { hide(); return; }
  // en lapp eller en liten ruta syns: vänta tills den är borta, så att guidens text inte hamnar under den (m9)
  if (!s.inMatch && (document.querySelector('#toast.syns') || document.querySelector('#ruta.oppen'))) { hide(); return; }
  // ett annat ark ligger över knappen (t.ex. notisfrågan efter första vinsten): vänta tills det är stängt
  const ark = document.querySelector('#ark.oppen');
  if (s.target && ark && !ark.contains(document.querySelector(s.target))) { hide(); return; }
  s.before?.();
  if (s.inMatch && G.match && !G.match._guidePaused) { G.match._guidePaused = G.match.V.speed || 1; G.match.V.speed = 0; }
  layout(s);
  shownStep = st.step;
}
export const guide = {
  start(g) { G = g; st = { step: 0, done: false }; save(); clearInterval(timer); timer = setInterval(check, 300); setTimeout(check, 400); },
  resume(g) { G = g; if (st.done) return; clearInterval(timer); timer = setInterval(check, 300); setTimeout(check, 600); },
  restart(g) { G = g; st = { step: 1, done: false }; save(); clearInterval(timer); timer = setInterval(check, 300); setTimeout(check, 200); },
  check: () => setTimeout(check, 0),
  get state() { return st; },
};
window.addEventListener('resize', () => setTimeout(check, 100));
