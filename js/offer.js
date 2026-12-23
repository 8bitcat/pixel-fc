// Startpaketet som erbjudande (apprapporten 17 dec, p4): visas en gång, efter första vinsten och från tredje
// speltillfället. Erbjudandet gäller i 72 timmar och är riktigt: köps startpaketet (eller Allt) under tiden följer
// 5 000 extra med i spelet. Priset i App Store ändras aldrig. Butiken får ett märke medan det gäller.
// Ett speltillfälle = en start av appen, eller att appen kommer tillbaka efter minst 15 minuter i bakgrunden.
import { owns } from './kop.js';

export const OFFER_KEY = 'pixelfc.offer';
export const OFFER_H = 72, OFFER_BONUS = 5000;
const H = 3600000;
function read() { try { return { n: 0, at: 0, until: 0, ...JSON.parse(localStorage.getItem(OFFER_KEY) || '{}') }; } catch { return { n: 0, at: 0, until: 0 }; } }
const O = read();
const persist = () => { try { localStorage.setItem(OFFER_KEY, JSON.stringify(O)); } catch { /* ingen lagring */ } };

let hiddenAt = 0;
export function startOffer() {
  O.n++; persist();
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) hiddenAt = Date.now();
    else if (hiddenAt && Date.now() - hiddenAt >= 15 * 60000) { O.n++; persist(); }
  });
}
// högst ett självvisande erbjudande per speltillfälle (balansen 23 dec): startpaketet, uppflyttningen och «Kassan räcker inte»
export const fritt = () => O.visad !== O.n;
export const visat = () => { O.visad = O.n; persist(); };
const bought = () => owns('starter');
export const offerActive = (now = Date.now()) => O.until > now && !bought();
export const offerLeft = (now = Date.now()) => Math.max(0, O.until - now);
export const fmtLeft = (ms) => { const s = Math.floor(ms / 1000); return `${Math.floor(s / 3600)}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };
// ska erbjudandet visas nu? Sätter i så fall nedräkningen (en gång per installation)
export function maybeOffer(save, now = Date.now()) {
  if (!fritt() || O.at || bought() || O.n < 3 || !(save?.stats?.wins >= 1)) return false;
  O.at = now; O.until = now + OFFER_H * H; visat();
  return true;
}
export const _offer = O;
