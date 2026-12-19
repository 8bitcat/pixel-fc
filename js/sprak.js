// Språket (kopierat från Farm Dreams src/sprak.js): all text som spelaren ser finns på 15 språk.
// samma femton som Moon Dust Inc). Kontraktet och hur man skriver text: docs/SPRAK.md.
//
// Svenska och engelska står direkt i koden som ett par:  t('svenska', 'English')  eller  t('{n} kr kvar', '{n} coins left', { n })
// De andra tretton språken ligger i tabeller src/i18n/<id>.js:   I18N.de = { 'English': 'Deutsch', … }
// där den ENGELSKA texten (med platshållarna) är nyckeln. Saknas en nyckel visas engelskan.
//
// Språket bestäms när sidan laddas (inställningen i localStorage 'pixelfc.sprak', annars telefonens språk), och tabellen
// läses in synkront med document.write innan spelets skript körs. Att byta språk i Inställningar sparar och laddar om
// sidan (gården är sparad i localStorage), så att ingen text byter språk mitt i.
//
// Klassiskt skript (inga moduler, som resten av spelet): allt ligger på window.
(function () {
  const SPRAK = [
    { id: 'en', namn: 'English', app: 'en-US' },
    { id: 'sv', namn: 'Svenska', app: 'sv' },
    { id: 'da', namn: 'Dansk', app: 'da' },
    { id: 'de', namn: 'Deutsch', app: 'de-DE' },
    { id: 'es', namn: 'Español', app: 'es-ES' },
    { id: 'fr', namn: 'Français', app: 'fr-FR' },
    { id: 'id', namn: 'Bahasa Indonesia', app: 'id' },
    { id: 'it', namn: 'Italiano', app: 'it' },
    { id: 'nb', namn: 'Norsk', app: 'no' },
    { id: 'nl', namn: 'Nederlands', app: 'nl-NL' },
    { id: 'pl', namn: 'Polski', app: 'pl' },
    { id: 'pt', namn: 'Português', app: 'pt-BR' },
    { id: 'tr', namn: 'Türkçe', app: 'tr' },
    { id: 'vi', namn: 'Tiếng Việt', app: 'vi' },
    { id: 'ar', namn: 'العربية', app: 'ar-SA', rtl: true },
  ];
  const IDN = new Set(SPRAK.map((s) => s.id));
  const NYCKEL = 'pixelfc.sprak';
  window.I18N = window.I18N || {};

  function telefonensSprak() {
    const l = String((navigator.languages && navigator.languages[0]) || navigator.language || 'en').toLowerCase();
    const k = l.slice(0, 2);
    if (k === 'no' || k === 'nn' || k === 'nb') return 'nb';
    return IDN.has(k) ? k : 'en';
  }
  function valtSprak() {
    let s = null; try { s = localStorage.getItem(NYCKEL); } catch (e) { /* privat läge */ }
    // testerna kan tvinga ett språk med ?sprak=de
    try { const q = new URLSearchParams(location.search).get('sprak'); if (q && IDN.has(q)) s = q; } catch (e) { /* ok */ }
    return IDN.has(s) ? s : null;
  }
  const onskat = valtSprak() || telefonensSprak();

  // tabellen in synkront, innan spelets skript körs (sv och en har ingen tabell)
  if (onskat !== 'sv' && onskat !== 'en' && !window.I18N[onskat] && document.readyState === 'loading') { // självuppdateringen har tabellerna inbakade
    document.write('<script src="i18n/' + onskat + '.js"><\/script>');
  }

  const harTabell = (id) => id === 'sv' || id === 'en' || !!window.I18N[id];
  function sprak() { return harTabell(onskat) ? onskat : 'en'; }
  const arRtl = (s) => !!(SPRAK.find((x) => x.id === (s || sprak())) || {}).rtl;

  // Höger till vänster: namn och belopp i en arabisk mening isoleras (FSI … PDI) så att ordningen blir rätt.
  const FSI = '⁨', PDI = '⁩', ORD = /[\p{L}$]/u;
  const iso = (s) => (arRtl() ? FSI + s + PDI : String(s));
  function fyll(text, v) {
    if (!v || typeof v !== 'object') return String(text);
    const rtl = arRtl();
    return String(text).replace(/\{(\w+)\}/g, (m, k) => (!(k in v) ? m : rtl && ORD.test(String(v[k])) ? FSI + v[k] + PDI : String(v[k])));
  }
  function valj(sv, en) {
    const s = sprak();
    if (s === 'sv') return sv != null ? sv : en;
    if (s === 'en' || en == null) return en != null ? en : sv;
    const tab = window.I18N[s];
    return tab && typeof tab[en] === 'string' && tab[en] ? tab[en] : en;
  }
  // t('svenska', 'English'[, värden])  ·  t(par[, värden]) där par = tt('sv', 'en')  ·  t('färdig text') lämnas som den är
  function t(a, b, c) {
    if (a && typeof a === 'object') return fyll(valj(a.sv, a.en) ?? '', b);
    if (b === undefined || (b && typeof b === 'object')) return a == null ? '' : fyll(a, b);
    return fyll(valj(a, b), c);
  }
  const tt = (sv, en) => ({ sv, en });

  // sattSprak('de') sparar valet och laddar om sidan; sattSprak(null) följer telefonen igen
  function sattSprak(id) {
    try { if (IDN.has(id)) localStorage.setItem(NYCKEL, id); else localStorage.removeItem(NYCKEL); } catch (e) { /* ok */ }
    location.reload();
  }
  const foljerTelefonen = () => !valtSprak();

  // talformat och datum på spelarens språk
  const lokal = () => (SPRAK.find((x) => x.id === sprak()) || SPRAK[0]).app;

  function sattSidansSprak() {
    const el = document.documentElement; if (!el) return;
    el.lang = sprak();
    el.dir = arRtl() ? 'rtl' : 'ltr';
  }
  sattSidansSprak();
  // tabellen kommer med document.write efter det här skriptet: sätt dir/lang igen när den har laddats
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', sattSidansSprak);
  window.sattSidansSprak = sattSidansSprak;

  Object.assign(window, { SPRAK, t, tt, iso, sprak, arRtl, sattSprak, telefonensSprak, foljerTelefonen, sprakLokal: lokal });
})();
