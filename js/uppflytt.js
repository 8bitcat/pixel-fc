// Erbjudandet vid uppflyttning (apprapporten 21 dec, p5): när klubben går upp en serie visas Proffstränaren och Allt
// med 10 000 extra i kassan i 48 timmar, en gång per serie. Priserna och innehållet i App Store ändras aldrig:
// bonusen ges av spelet efter köpet (kop.js grantProduct läser samma nyckel). Erbjudandet visas aldrig direkt efter
// en förlust: det väntar tills senaste matchen inte är en förlust och inget ark eller ruta är öppen (klubbmal.js tick).
// pixelfc.upp = { div: { <serie>: tid då det visades }, vantar: serie | null, aktiv: { div, until, kopt } | null }
import { owns, kop } from './kop.js';

export const UPP_KEY = 'pixelfc.upp';
export const UPP_H = 48, UPP_BONUS = 10000;
const H = 3600000;

export function lasUpp() {
  try { return { div: {}, vantar: null, aktiv: null, ...JSON.parse(localStorage.getItem(UPP_KEY) || '{}') }; } catch { return { div: {}, vantar: null, aktiv: null }; }
}
const spara = (U) => { try { localStorage.setItem(UPP_KEY, JSON.stringify(U)); } catch { /* ingen lagring */ } };

// finns det något kvar att köpa? (Allt är köpt, eller tränaren + de två andra var för sig)
export const allaKopta = () => !!kop.own.allt || (owns('coach') && owns('starter') && owns('scout'));
// vilka av de två köpen erbjudandet gäller (Proffstränaren försvinner om den redan är köpt)
export const uppKop = () => 'coach allt'.split(' ').filter((k) => !owns(k));

// säsongsslutet: klubben gick upp till serien div (en gång per serie)
export function uppflyttad(div) {
  const U = lasUpp();
  if (U.div[div] != null || allaKopta()) return false;
  U.vantar = div; spara(U);
  return true;
}
// kan erbjudandet visas nu? Senaste matchen får inte vara en förlust.
export function redo(S) {
  const U = lasUpp();
  if (U.vantar == null) return false;
  if (allaKopta()) { U.vantar = null; spara(U); return false; }
  const R = S?.lastMatch;
  return !(R && !R.win && !R.draw);
}
export function starta(now = Date.now()) {
  const U = lasUpp();
  if (U.vantar == null) return null;
  U.div[U.vantar] = now;
  U.aktiv = { div: U.vantar, until: now + UPP_H * H, kopt: false };
  U.vantar = null; spara(U);
  return U.aktiv;
}
export function uppAktiv(now = Date.now()) {
  const a = lasUpp().aktiv;
  return !!(a && !a.kopt && a.until > now && uppKop().length);
}
export const uppKvar = (now = Date.now()) => Math.max(0, (lasUpp().aktiv?.until || 0) - now);
export const uppDiv = () => lasUpp().aktiv?.div;
