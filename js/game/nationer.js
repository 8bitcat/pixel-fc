// LÄNDERNA: ett land per språk i spelet. Spelaren väljer land när klubben startas. Spelarna får en nationalitet och
// namn från sitt land. Längre ner i serierna är nästan alla från hemlandet, högre upp blir det blandat, eftersom
// spelare köps mellan länderna. Landslagen tar ut de bästa spelarna (betyg minst CALLUP) i varje landslagsuppehåll.
import { NAMN } from './namn.js';

export const NATIONS = ['SE', 'EN', 'US', 'CA', 'DK', 'NO', 'DE', 'NL', 'FR', 'ES', 'IT', 'PL', 'TR', 'BR', 'EG', 'ID', 'VN'];
// språket → landet som föreslås först
export const LANG_NATION = { sv: 'SE', en: 'EN', da: 'DK', nb: 'NO', de: 'DE', nl: 'NL', fr: 'FR', es: 'ES', it: 'IT', pl: 'PL', tr: 'TR', pt: 'BR', ar: 'EG', id: 'ID', vi: 'VN' };
// namnens land för språket, när en sparfil från före länderna får nationaliteter
// engelska: telefonens region avgör (en-US → USA, en-CA → Kanada, annars England)
export const nationForLang = (lang, locale = '') => {
  if (lang === 'en') { const reg = (locale.split(/[-_]/)[1] || '').toUpperCase(); if (reg === 'US') return 'US'; if (reg === 'CA') return 'CA'; }
  return LANG_NATION[lang] || 'EN';
};

// landslagets gräns: lägsta betyget för att bli uttagen (stora fotbollsländer kräver mer)
export const CALLUP = { SE: 63, EN: 71, US: 66, CA: 62, DK: 64, NO: 62, DE: 71, NL: 69, FR: 72, ES: 72, IT: 70, PL: 64, TR: 65, BR: 73, EG: 61, ID: 55, VN: 54 };
// landslagsuppehållen: efter de här serieomgångarna
export const BREAK_AFTER = [5, 10];

// andel spelare från hemlandet per serie (index = serien, 0 = Pixelligan … 4 = Byserien)
export const HOME_SHARE = [0.4, 0.55, 0.7, 0.85, 0.95];
// hur ofta ett land säljer spelare utomlands (vikt när en utländsk spelare lottas)
const EXPORT = { US: 2, CA: 1, BR: 6, FR: 5, ES: 4, DE: 4, NL: 4, EN: 3, IT: 3, TR: 3, PL: 3, DK: 3, SE: 3, NO: 3, EG: 3, ID: 1, VN: 1 };

// nationaliteten för en ny spelare i en serie
export function pickNation(r, home, div = 4) {
  const share = HOME_SHARE[Math.max(0, Math.min(4, div))] ?? 0.9;
  if (r() < share) return home;
  const pool = NATIONS.filter((n) => n !== home);
  let sum = 0; for (const n of pool) sum += EXPORT[n];
  let x = r() * sum;
  for (const n of pool) { x -= EXPORT[n]; if (x <= 0) return n; }
  return pool[pool.length - 1];
}
// ett namn från landet
export function pickName(r, nat) {
  const N = NAMN[nat] || NAMN.EN;
  return { fn: r.pick(N.fn), ln: r.pick(N.ln) };
}
