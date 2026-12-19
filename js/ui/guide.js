// GUIDEN (grundregel 1c: spelaren gör för att komma framåt). Ett steg som pekar på en knapp går vidare först när
// spelaren trycker på just den: resten av skärmen tonas ned och tar inte emot tryck, knappen lyser och en hand pekar.
// Bara steg som enbart förklarar har «Nästa». «Hoppa över» finns alltid, och guiden kan startas igen i Meny.
// Läget sparas för sig (pixelfc.guide). Stegen kontrolleras ur spelets läge (check()), så de kan inte komma i otakt.
import { t } from '../i18n.js';
import { iconUrl } from './gfx.js';

const KEY = 'pixelfc.guide';
const read = () => { try { return { step: 0, done: false, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { return { step: 0, done: false }; } };
let st = read(), G = null, el = null, timer = 0, shownStep = -1;
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch { /* ok */ } };
const $ = (s) => document.querySelector(s);
const sheetName = () => ($('#ark.oppen') ? $('#ark .bladhuvud h2')?.textContent : null);
const sheetIs = (n) => !!$('#ark.oppen') && !!document.querySelector(`#ark .bladkropp`) && window.__pfcSheet === n;

// stegen: target = väljare för knappen (null = bara text), done = när steget är klart, text = vad spelaren ska göra
const STEPS = [
  { text: () => t('Välkommen till {k}! Du tar över en liten byklubb på en lerig äng. Målet: Pixelligan. Jag visar hur det går till.', 'Welcome to {k}! You take over a tiny village club on a muddy meadow. The goal: the Pixel League. I will show you how.', { k: G.S.club.name }), next: true },
  { target: '#f-laget', text: () => t('Tryck på Laget för att se dina spelare.', 'Tap Team to see your players.'), done: () => !!$('#lt-trupp') },
  { target: '#lt-elva', text: () => t('Tryck på Uppställning.', 'Tap Line-up.'), done: () => !!$('#lt-elva.akt') },
  { target: '#ark .stang', text: () => t('Bästa elvan är redan vald. Stäng och spela din första match!', 'Your best XI is already picked. Close and play your first match!'), done: () => !$('#ark.oppen') },
  { target: '#spela', text: () => t('Tryck på Spela match.', 'Tap Play match.'), done: () => G.scene === 'match' },
  { text: () => t('Här ser du matchen! Ditt lag anfaller uppåt. ×1/×2/×4 ändrar farten, Taktik låter dig byta spelare.', 'Here is the match! Your team attacks upwards. ×1/×2/×4 changes speed, Tactics lets you make subs.'), next: true, inMatch: true },
  { wait: true, done: () => G.scene === 'klubb' && !$('#ark.oppen') && G.S.stats.matches > 0 },
  { target: '#f-bygg', text: () => t('Bygg din första läktare så kommer fler åskådare. Tryck på Bygg.', 'Build your first stand to draw more fans. Tap Build.'), done: () => !!$('#by-lang') || G.S.buildings.lang > 0, before: () => { if (G.S.cash < 600 && G.S.buildings.lang === 0) { G.S.cash = 600; G.persist(); } } },
  { target: '#by-lang', text: () => t('Tryck på Långsidestribun för att bygga den.', 'Tap Main Stand to build it.'), done: () => G.S.buildings.lang > 0, before: () => { if (G.S.cash < 600 && G.S.buildings.lang === 0) { G.S.cash = 600; G.persist(); } } },
  { target: '#ark .stang', text: () => t('Fler platser ger mer biljettpengar. Stäng och träna laget.', 'More seats mean more ticket money. Close and train the team.'), done: () => !$('#ark.oppen') },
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
    if (b.dataset.g === 'nasta') advance();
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
  nb.textContent = st.step === STEPS.length - 1 ? t('Kör igång!', "Let's go!") : t('Nästa', 'Next');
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
    const below = r.top < H * 0.45;
    Object.assign(ruta.style, below ? { top: Math.min(H - 150, y + h + 40) + 'px', bottom: 'auto' } : { bottom: Math.max(8, H - y + 40) + 'px', top: 'auto' });
  } else {
    hal.style.display = 'none'; hand.style.display = 'none';
    Object.assign(walls[0].style, { left: 0, top: 0, width: W + 'px', height: H + 'px' });
    for (const w of walls.slice(1)) w.style.width = '0px';
    Object.assign(ruta.style, { top: 'auto', bottom: Math.round(H * 0.32) + 'px' });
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
