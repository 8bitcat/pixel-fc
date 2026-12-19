// Språket för ES-modulerna: tunn omslutning av js/sprak.js (klassiskt skript som laddas först i index.html).
//   t('svenska', 'English')  ·  t('{n} mål', '{n} goals', { n })  ·  t('färdig text')
export const t = (...a) => window.t(...a);
export const LANG = window.sprak ? window.sprak() : 'en';
export const setLang = (id) => window.sattSprak(id);
export const SPRAK = window.SPRAK || [];
export const rtl = () => !!window.arRtl?.();
const loc = () => window.sprakLokal?.() || 'en-US';
// tal med tusentalsavgränsare på spelarens språk
export const num = (n) => { try { return Math.round(n).toLocaleString(loc()); } catch { return String(Math.round(n)); } };
// pengar: klubbens mynt (ingen riktig valuta)
export const coins = (n) => num(n);
// placeringen som ordningstal på spelarens språk (översättningarna lägger inte till egen ändelse)
export const ordinal = (n) => (LANG === 'sv' ? `${n}:${n === 1 || n === 2 ? 'a' : 'e'}` : LANG === 'en' ? `${n}${[, 'st', 'nd', 'rd'][n % 100 > 10 && n % 100 < 14 ? 0 : n % 10] || 'th'}`
  : LANG === 'fr' ? (n === 1 ? '1er' : `${n}e`) : LANG === 'nl' ? `${n}e` : ['es', 'it', 'pt'].includes(LANG) ? `${n}º` : ['id', 'vi', 'ar'].includes(LANG) ? `${n}` : `${n}.`);
