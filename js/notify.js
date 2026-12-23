// Notiserna (Carls grundregler: notiser som får folk att komma tillbaka + push från vår egen server).
// - Lokala notiser schemaläggs i telefonen när appen går i bakgrunden: «fabriken väntar» nästa dag, påminnelse
//   om dagens gåva och bonusen på kvällen, «julhandeln närmar sig» och en sista efter 3 dagar.
// - Pushkoden skickas till pixelfc.8bitcat.io (server/), som skickar en «fabriken saknar dig»-push till den som
//   inte öppnat spelet på 6 dagar (högst var 4:e dag, aldrig 21–08 i telefonens tid, inget efter 3 veckor).
// Regler (som Santa Surfer): högst 2 lokala per dag, inga 21–08, lov frågas efter första dagen med vinst (inte vid
// start), efter 14 dagar utan appen kommer inget mer lokalt.
// Läget sparas för sig (pixelfc.notis), så att «Börja om» inte frågar om lov igen.
import { t, LANG } from './i18n.js';
import { streakNow, bonusFor, giftReady, dayKey as dk } from './gavor.js';
import { restedAt, incomePerHour, OFFLINE_CAP_H } from './game/sim.js';

const KEY = 'pixelfc.notis';
export const SERVER = 'https://pixelfc.8bitcat.io';
const plugins = () => { try { return window.Capacitor?.isNativePlatform?.() ? window.Capacitor.Plugins || {} : {}; } catch { return {}; } };
const TESTN = (() => { try { return new URLSearchParams(location.search).has('testnotis'); } catch { return false; } })();
const LN = () => plugins().LocalNotifications || (TESTN ? { checkPermissions: async () => ({ display: 'prompt' }), requestPermissions: async () => ({ display: 'granted' }) } : null);
const PN = () => plugins().PushNotifications || null;
const H = 3600000, DAY = 24 * H;
const IDS = { rested: 401, streak: 402, safe: 403, back3: 404, training: 405 };
const st8 = (h) => { try { window.stats8?.h(h); } catch { /* ingen statistik */ } };

function read() { try { return { asked: false, token: '', days: [], ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { return { asked: false, token: '', days: [] }; } }
const N = read();
function persistN() { try { localStorage.setItem(KEY, JSON.stringify(N)); } catch { /* ingen lagring */ } }

const dayKey = (ms = Date.now()) => { const d = new Date(ms); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
// sviten = antal hämtade gåvor som ger bonus (gavor.js). En missad dag pausar den.
export function streak(now = Date.now()) { return { n: streakNow(), today: !giftReady(now) }; }

function allowed(ms) {
  const d = new Date(ms);
  if (d.getHours() >= 21) { d.setDate(d.getDate() + 1); d.setHours(9, 0, 0, 0); } else if (d.getHours() < 8) d.setHours(9, 0, 0, 0);
  return d.getTime();
}
const at = (daysAhead, h, m = 0) => { const d = new Date(); d.setDate(d.getDate() + daysAhead); d.setHours(h, m, 0, 0); return d.getTime(); };

// alla notiser som borde ligga i kö just nu: [{ id, prio, t, body }]
export function plan(save, now = Date.now()) {
  const out = [];
  if (!save) return out;
  const ss = streak(now);
  // laget är utvilat: nästa match väntar
  const r = restedAt(save, now);
  if (r > now + 5 * 60000) out.push({ id: IDS.rested, prio: 0, t: r, body: t('Laget är utvilat – matchdag! {k} väntar på avspark.', 'The team is rested – match day! {k} is waiting for kick-off.', { k: save.club?.name || '' }) });
  if (save.training) out.push({ id: IDS.training, prio: 1, t: save.training.until, body: t('Träningen är klar. Kom och se vilka som blev bättre!', 'Training is done. Come and see who improved!') });
  // kassaskåpet blir fullt
  const ph = incomePerHour(save);
  if (ph > 0) { const left = (ph * OFFLINE_CAP_H - (save.pending || 0)) / ph; if (left > 0.3) out.push({ id: IDS.safe, prio: 2, t: now + left * H, body: t('Kassaskåpet är fullt! Hämta pengarna innan det slutar fyllas på.', 'The safe is full! Collect the money before it stops filling up.') }); }
  if (ss.today && ss.n >= 2) out.push({ id: IDS.streak, prio: 1, t: at(1, 18, 30), body: t('Dagens gåva väntar på klubben, med {p} % bonus.', 'Today\'s gift is waiting at the club, with a {p}% bonus.', { p: Math.round(bonusFor(ss.n + 1) * 100) }) });
  out.push({ id: IDS.back3, prio: 3, t: at(3, 17), body: t('Supportrarna undrar var du är. Dagens gåva väntar!', 'The fans are wondering where you are. Today\'s gift is waiting!') });
  for (const n of out) { n.t = allowed(n.t); n.title = 'Pixel FC'; }
  const perDay = new Map(), keep = [];
  for (const n of out.sort((a, b) => a.prio - b.prio)) { const d = new Date(n.t).toDateString(), c = perDay.get(d) || 0; if (c < 2) { perDay.set(d, c + 1); keep.push(n); } }
  return keep.filter((n) => n.t > now && n.t < now + 14 * DAY).sort((a, b) => a.t - b.t);
}

async function granted() { const ln = LN(); if (!ln) return false; try { return (await ln.checkPermissions())?.display === 'granted'; } catch { return false; } }
async function schedule(save) {
  const ln = LN(); if (!ln || N.on === false || !(await granted())) return;
  try {
    await ln.cancel({ notifications: Object.values(IDS).map((id) => ({ id })) }).catch(() => {});
    const list = plan(save);
    if (list.length) await ln.schedule({ notifications: list.map((n) => ({ id: n.id, title: n.title, body: n.body, extra: { open: 'spel' }, schedule: { at: new Date(n.t), allowWhileIdle: true } })) });
  } catch (e) { console.warn('notiser:', e?.message || e); }
}
async function clearLocal() { const ln = LN(); if (!ln) return; try { await ln.cancel({ notifications: Object.values(IDS).map((id) => ({ id })) }); } catch { /* ok */ } }

// pushkoden till servern (token, språk, tidszon). Anropas vid start och varje gång appen kommer fram,
// så att servern vet när spelet senast öppnades.
function tellServer() {
  if (!N.token) return;
  try {
    fetch(SERVER + '/token', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ token: N.token, lang: LANG, tz: new Date().getTimezoneOffset(), on: N.on !== false }) }).catch(() => {});
  } catch { /* inget nät */ }
}
async function registerPush() {
  const pn = PN(); if (!pn) return;
  try {
    const p = await pn.checkPermissions();
    if (p?.receive === 'prompt') await pn.requestPermissions();
    if ((await pn.checkPermissions())?.receive === 'granted') await pn.register();
  } catch { /* ok */ }
}

// efter första dagen med vinst: iOS-rutan en gång (lokala notiser), sedan push
export async function askOnce() {
  const ln = LN(); if (!ln || N.asked) return;
  N.asked = true; persistN();
  try {
    if ((await ln.checkPermissions())?.display === 'prompt') {
      const r = await ln.requestPermissions();
      st8(r?.display === 'granted' ? 'notis_ja' : 'notis_nej');   // svaret på iOS-rutan (statistiken)
    }
  } catch { /* ok */ }
  registerPush();
}

// vid start: lyssna på tryck, pushkoden till servern, schemalägg när appen göms
export function startNotify(G) {
  // en spelad dag: kalenderdagen räknas till sviten; första dagen med vinst ger frågan om notiser
  G.dayDone = (row) => {
    const k = dayKey();
    if (!N.days.includes(k)) { N.days.push(k); if (N.days.length > 60) N.days.splice(0, N.days.length - 60); persistN(); }
    // först spelets egen ruta (varför), sedan Apples ruta (askOnce) om spelaren säger ja
    if (row?.profit > 0 && !N.asked && LN()) G.notisAsk = true;
  };
  const ln = LN(), pn = PN();
  if (ln) ln.addListener?.('localNotificationActionPerformed', () => st8('notis_oppnad'));
  if (pn) {
    pn.addListener?.('registration', (tok) => { if (tok?.value) { N.token = tok.value; persistN(); tellServer(); } });
    // tryck på en push: kompisarnas pushar (vänmatch, kompisligan) öppnar rätt ruta (ui/kompisar.js lyssnar)
    pn.addListener?.('pushNotificationActionPerformed', (a) => { st8('notis_oppnad'); const d = a?.notification?.data; if (d?.typ === 'van' || d?.typ === 'liga') { try { window.dispatchEvent(new CustomEvent('pfc-push', { detail: d })); } catch { /* ok */ } } });
    if (N.asked) registerPush();
  }
  if (!ln && !pn) return;
  document.addEventListener('visibilitychange', () => { if (document.hidden) schedule(G.S); else { clearLocal(); tellServer(); } });
  clearLocal();
  tellServer();
}
// «Inte nu» i spelets ruta: frågan ställs inte igen (kan slås på i inställningarna)
export function declineAsk() { N.asked = true; persistN(); st8('notis_nej'); }
export const notisOn = () => N.asked && N.on !== false;
// inställningarna: notiser på/av (av = inga lokala och servern skickar inget)
export function setNotis(on) {
  N.on = !!on; persistN();
  if (on && !N.asked) askOnce(); else if (on) registerPush();
  if (!on) clearLocal();
  tellServer();
}
// pushkoden (kompisarnas pushar skickas till samma kod), tom om notiserna är av
export const pushToken = () => (N.on !== false ? N.token || '' : '');
export const _notis = { N, plan, streak, askOnce };
