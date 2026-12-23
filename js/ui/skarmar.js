// MENYERNA (HTML ovanpå canvasen, css/spel.css). Allt text går genom t('svenska', 'English').
// Startskärmen: HUD överst, sidoknappar (Gåva, Butik / Inställningar, Fler spel), «Spela match» och flikraden
// Laget · Träning · Värva · Bygg · Tabell. Varje flik öppnar ett ark som glider upp.
import { t, num, ordinal, SPRAK, setLang, LANG } from '../i18n.js';
import { icon, crest, portraitUrl, iconUrl, flag, playerUrl } from './gfx.js';
import * as G0 from '../game/sim.js';
import * as MAL from '../game/mal.js';
import { DIVS, FORMATION_IDS, MY_KITS, MY_NAMES, ovr, ovrAt, posFit, value, wage, slots, fullName, shortName, PATTERNS, KIT_COLORS, CREST_FORMS, CREST_SYMBOLS, makeKit, C as KC } from '../game/data.js';
import { NATIONS, CALLUP, BREAK_AFTER, HOME_SHARE, nationForLang } from '../game/nationer.js';
import { minute as matchMinute, playAll, substitute, DUR } from '../game/match.js';
import { play, loop, music, setMuted, isMuted, setMusicOff, isMusicOff } from '../sound.js';
import { PRODUCTS, ORDER, owns, kassaBelopp, kassaMul } from '../kop.js';
import { buy, restore, priceText, canBuy, sold } from '../shop.js';
import { giftReady, preview, claim, CARDS, streakNow, gv } from '../gavor.js';
import { offerActive, offerLeft, fmtLeft, maybeOffer, fritt, visat } from '../offer.js';
import * as UPP from '../uppflytt.js';
import { askOnce, declineAsk, notisOn, setNotis } from '../notify.js';
import { APP_STORE_ID, BUNDLE, VERSION } from '../config.js';
import { guide } from './guide.js';
import { clearCache as clearClubArt } from '../view/klubb.js';
import * as MV from '../view/matchvy.js';
import * as Ogon from './ogonblick.js';
import { serieNamn } from '../game/lagnamn.js';
import { openKompisar } from './kompisar.js';
import { openLagkort } from './lagkort.js';
import * as KM from './klubbmal.js';     // säsongsmålen och dagens uppdrag (s1)
import { openPokal } from './pokalskap.js';   // pokalskåpet och klubbens historia (s3)
import * as BUD from './bud.js';               // transfermarknaden: bud, lån och kontrakt (s7)
import * as AKUI from './akademi.js';          // akademins talanger, inriktning och årets kull (s8)
import * as VCUI from './varldscup.js';        // världscupen efter Pixelligan (s9)
import * as KN from './kopnya.js';             // klubbpasset (p8) och utseendet (p9)

const $ = (s, el = document) => el.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ui = () => document.getElementById('ui');
const DIVN = { pixelligan: ['Pixelligan', 'Pixel League'], riksettan: ['Riksettan', 'National One'], regionen: ['Regionen', 'Regional League'], distriktet: ['Distriktet', 'District League'], byserien: ['Byserien', 'Village League'] };
// seriens namn: på klubbens lands språk när spelet går på det språket (Byserien, Dorfliga, Hometown League …, s5), annars översatt
export const divName = (d) => serieNamn(d, window.__pfc?.G?.S?.club?.nat, LANG) || t(...DIVN[DIVS[d].id]);
const POSN = { GK: ['MV', 'GK'], DF: ['B', 'DF'], MF: ['M', 'MF'], FW: ['A', 'FW'] };
const posName = (p) => t(...POSN[p]);
const POSL = { GK: ['målvakt', 'goalkeeper'], DF: ['back', 'defender'], MF: ['mittfältare', 'midfielder'], FW: ['anfallare', 'forward'] };
const posLong = (p) => t(...POSL[p]);
export const BN = {
  lang: ['Långsidestribun', 'Main Stand'], kort: ['Kortsidesläktare', 'End Stands'], kiosk: ['Kiosk', 'Snack Kiosk'], klubbhus: ['Klubbhus', 'Clubhouse'],
  traning: ['Träningsplan', 'Training Ground'], akademi: ['Ungdomsakademi', 'Youth Academy'], ljus: ['Strålkastare', 'Floodlights'], parkering: ['Parkering', 'Car Park'], butik: ['Fanshop', 'Fan Shop'],
  vip: ['VIP-loge', 'VIP Lounge'], skarm: ['Storbildsskärm', 'Big Screen'], museum: ['Klubbmuseum', 'Club Museum'], hotell: ['Spelarhotell', 'Team Hotel'],
};
const BD = {
  lang: ['Fler åskådare på hemmamatcherna', 'More fans at home games'], kort: ['Ståplats bakom målen: fler åskådare', 'Terraces behind the goals: more fans'],
  kiosk: ['Korv och saft: intäkt per åskådare och varje timme', 'Hot dogs and juice: money per fan and every hour'], klubbhus: ['Sponsorerna betalar varje timme', 'Sponsors pay every hour'],
  traning: ['Snabbare träning som ger mer', 'Faster training that gives more'], akademi: ['En talang om dagen och en ny kull varje säsong', 'A talent every day and a new intake every season'],
  ljus: ['Kvällsmatcher lockar fler åskådare', 'Evening games draw bigger crowds'], parkering: ['Biljetterna kan kosta mer', 'Tickets can cost more'],
  butik: ['Halsdukar och tröjor: intäkt varje timme', 'Scarves and shirts: money every hour'],
  vip: ['Gäster betalar varje hemmamatch', 'Guests pay every home game'],
  skarm: ['Fler supportrar och reklam varje hemmamatch', 'More fans and ad money every home game'],
  museum: ['Pokalerna lockar besökare varje timme', 'The trophies draw visitors every hour'],
  hotell: ['Utvilade spelare och gäster som betalar', 'Rested players and paying guests'],
};
// ---------- s6: arenan växer vidare ----------
// stjärnorna: fem för nivå 1–5 och, när de är fulla, fem röda till för nivå 6–10.
function arenaStjarnor(I) {
  const top = I.top || 5, a = Math.min(I.lvl, 5);
  let h = `<span style="color:#a87020">${'★'.repeat(a)}${'☆'.repeat(Math.min(5, top) - a)}</span>`;
  if (top > 5 && I.lvl >= 5) h += ` <span class="arena-st6">${'★'.repeat(I.lvl - 5)}${'☆'.repeat(top - I.lvl)}</span>`;
  return h;
}
// vad nästa nivå ger, med siffror (läktarnas nivå 6–10 och de nya byggnaderna)
function arenaNasta(S, k, I) {
  if (I.max) return '';
  const B = G0.BUILDINGS[k], l = I.lvl, n = l + 1;
  if ((k === 'lang' || k === 'kort') && n >= 6) return t('Nästa nivå: +{n} platser', 'Next level: +{n} seats', { n: num(B.cap[n] - B.cap[l]) });
  if (k === 'vip') return t('Nästa nivå: +{n} per hemmamatch', 'Next level: +{n} per home game', { n: num(B.perMatch[n] - B.perMatch[l]) });
  if (k === 'skarm') return t('Nästa nivå: +{n} per hemmamatch, supportertak +{p} %', 'Next level: +{n} per home game, fan cap +{p}%', { n: num(B.perMatch[n] - B.perMatch[l]), p: Math.round((B.fansTak[n] - B.fansTak[l]) * 100) });
  if (k === 'museum') { const p = G0.pokalAntal(S); return t('Nästa nivå: +{n} per timme ({k} pokaler)', 'Next level: +{n} per hour ({k} trophies)', { n: num(B.perHour[n] - B.perHour[l] + (B.perPokal[n] - B.perPokal[l]) * p), k: p }); }
  if (k === 'hotell') return t('Nästa nivå: kondition +{p} % fortare, +{n} per timme', 'Next level: fitness +{p}% faster, +{n} per hour', { p: Math.round((B.fys[n] - B.fys[l]) * 100), n: num(B.perHour[n] - B.perHour[l]) });
  return '';
}
const TN = { kondition: ['Kondition', 'Fitness'], teknik: ['Teknik', 'Passing'], avslut: ['Avslut', 'Shooting'], forsvar: ['Försvar', 'Defending'], malvakt: ['Målvakt', 'Goalkeeping'] };
const TD = { kondition: ['Snabbare spelare', 'Faster players'], teknik: ['Säkrare passningar', 'Safer passes'], avslut: ['Fler mål', 'More goals'], forsvar: ['Fler brytningar', 'More tackles won'], malvakt: ['Fler räddningar (bara målvakter)', 'More saves (keepers only)'] };
const TACN = { def: ['Försvar', 'Defend'], bal: ['Balans', 'Balanced'], att: ['Anfall', 'Attack'] };
const TKN = { safe: ['Försiktiga', 'Careful'], norm: ['Normala', 'Normal'], hard: ['Hårda', 'Hard'] };
const TKD = { safe: ['Färre frisparkar och kort, men laget vinner bollen mer sällan.', 'Fewer fouls and cards, but the team wins the ball less often.'],
  norm: ['Som vanligt.', 'The usual.'],
  hard: ['Vinner bollen oftare, men ger fler frisparkar, gula och röda kort och skador.', 'Wins the ball more often, but gives away more free kicks, yellow and red cards and injuries.'] };
// små pixelkort och skadekors i text
const KORT = (c) => `<i class="kortik ${c === 'r' ? 'rodk' : 'gulk'}"></i>`;
const SKADA = '<i class="skadekors"></i>';
// varför en spelare inte kan spela: avstängd eller skadad
function outTxt(p) {
  if ((p.ban || 0) > 0) return `${KORT('r')} ${t('Avstängd {n} match', 'Suspended for {n} match', { n: p.ban })}`;
  if ((p.inj || 0) > 0) return `${SKADA} ${p.inj === 1 ? t('Skadad 1 match till', 'Injured for 1 more match') : t('Skadad {n} matcher till', 'Injured for {n} more matches', { n: p.inj })}`;
  return '';
}
const TACI = { def: 'skold', bal: 'vag', att: 'svard' };
// landets namn på spelarens språk (Intl), England för hand eftersom det inte är en egen region i Intl
const ENG = { sv: 'England', en: 'England', da: 'England', nb: 'England', de: 'England', nl: 'Engeland', fr: 'Angleterre', es: 'Inglaterra', it: 'Inghilterra', pl: 'Anglia', tr: 'İngiltere', pt: 'Inglaterra', ar: 'إنجلترا', id: 'Inggris', vi: 'Anh' };
let dnames = null;
export function natName(c) {
  if (!c) return '';
  if (c === 'EN') return ENG[LANG] || 'England';
  try { dnames = dnames || new Intl.DisplayNames([LANG], { type: 'region' }); return dnames.of(c) || c; } catch { return c; }
}
const PATN = { plain: ['Enfärgad', 'Plain'], stripes: ['Ränder', 'Stripes'], tunna: ['Tunna ränder', 'Pinstripes'], hoops: ['Tvärränder', 'Hoops'], band: ['Bröstband', 'Chest band'],
  halves: ['Halvor', 'Halves'], kvartar: ['Rutor', 'Quarters'], sash: ['Diagonal', 'Sash'], mittrand: ['Mittrand', 'Centre stripe'], v: ['V-märke', 'Chevron'], axlar: ['Axlar', 'Shoulders'] };
const LOOK0 = { skin: 1, hair: 0, hairCol: 1, beard: 0 };
const fmtTime = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)); return s >= 3600 ? `${Math.floor(s / 3600)}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}` : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const st8 = (h) => { try { window.stats8?.h(h); } catch { /* ok */ } };

// ---------- små delar ----------
function ensureLayers() {
  if (!$('#ark')) { const a = document.createElement('div'); a.id = 'ark'; document.body.appendChild(a); a.addEventListener('pointerdown', (e) => { if (e.target === a && !a.dataset.las) closeSheet(); }); }
  if (!$('#toast')) { const d = document.createElement('div'); d.id = 'toast'; d.className = 'panel'; document.body.appendChild(d); }
}
let toastT = 0;
export function toast(s) {
  ensureLayers();
  const el = $('#toast'); el.textContent = s; el.classList.add('syns');
  clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('syns'), 2200);
}
const pct = (f) => Math.round(Math.max(0, Math.min(1, f)) * 100);
const fitBar = (f) => `<span class="bar ${f < 0.6 ? 'low' : f < 0.85 ? 'mid' : ''}"><i style="width:${pct(f)}%"></i></span>`;
const formTxt = (f) => (f >= 1 ? '▲▲' : f >= 0.4 ? '▲' : f <= -1 ? '▼▼' : f <= -0.4 ? '▼' : '–');

// ---------- arket ----------
let cur = null, closeT = 0;
export function sheet(title, ic, render, opts = {}) {
  ensureLayers();
  const a = $('#ark');
  clearTimeout(closeT); a.classList.remove('stanger'); stangRuta();
  a.innerHTML = `<div class="blad panel"><div class="bladhuvud">${ic ? icon(ic) : ''}<h2>${esc(title)}</h2>${opts.noClose ? '' : `<button class="knapp liten stang" data-act="stang" aria-label="${t('Stäng', 'Close')}">✕</button>`}</div><div class="bladkropp"></div></div>`;
  a.classList.add('oppen');
  if (opts.noClose) a.dataset.las = '1'; else delete a.dataset.las;
  const body = $('.bladkropp', a);
  const acts = {};
  const S = { el: a, body, acts, render: () => { body.innerHTML = render(acts) || ''; guide.check(); }, opts, name: opts.name || title };
  a.onclick = (e) => {
    const el = e.target.closest('[data-act]'); if (!el) return;
    const k = el.dataset.act;
    if (k === 'stang') { play('click'); closeSheet(); return; }
    if (acts[k]) { acts[k](el); }
  };
  cur = S;
  S.render();
  play('open');
  return S;
}
// arket glider ner när det stängs (apprapporten a12). Innehållet ligger kvar under glidningen men utan id:n och tryck,
// så att guiden och koden ser arket som stängt direkt. Öppnas ett nytt ark under tiden avbryts glidningen.
export function closeSheet() {
  const a = $('#ark'); if (!a) return;
  const was = cur; cur = null;
  stangRuta();
  if (a.classList.contains('oppen')) {
    a.classList.remove('oppen'); a.classList.add('stanger');
    for (const e of a.querySelectorAll('[id]')) e.removeAttribute('id');
    clearTimeout(closeT); closeT = setTimeout(() => { a.classList.remove('stanger'); a.innerHTML = ''; }, 200);
  } else a.innerHTML = '';
  was?.opts.onClose?.();
  guide.check();
}
export const sheetOpen = (name) => !!cur && (!name || cur.name === name);
const rerender = () => cur?.render();

// en liten ruta mitt på skärmen ovanpå arket (fråga före Sälj, «Sätt in i elvan?», «Kassan räcker inte»).
// acts[k] körs för knappar med data-r="k". Ett tryck utanför rutan stänger den.
export function ruta(html, acts = {}) {
  ensureLayers();
  let d = $('#ruta');
  if (!d) { d = document.createElement('div'); d.id = 'ruta'; document.body.appendChild(d); }
  d.innerHTML = `<div class="panel">${html}</div>`;
  d.classList.add('oppen');
  d.onclick = (e) => {
    const el = e.target.closest('[data-r]');
    if (!el) { if (e.target === d) { play('click'); stangRuta(); } return; }
    play('click');
    if (el.dataset.r === 'stang') { stangRuta(); return; }
    acts[el.dataset.r]?.(el);
  };
  guide.check();
}
export function stangRuta() { const d = $('#ruta'); if (d) { d.classList.remove('oppen'); d.innerHTML = ''; } }

// ---------- ny klubb: land och namn → tröja och färger → klubbmärke ----------
// st = { nat, name, c1, c2, pat, form, sym }. Samma redigerare används från Meny (utan landet) för att byta dräkt.
function kitOf(st) { return makeKit(st.c1, st.c2, st.pat); }
function clubPreview(st) {
  const k = kitOf(st);
  return `<div class="forhand">${crest(k, [st.form, st.sym], 4)}<img class="px" src="${playerUrl(k, LOOK0, 3)}" width="48" height="66" alt=""><span>${st.nat ? flag(st.nat, true) : ''}<b>${esc(st.name || '')}</b></span></div>`;
}
function kitSteps(st, step, acts, done) {
  const swatch = (k, c) => `<button class="farg ${st[k] === c ? 'akt' : ''}" data-act="farg" data-k="${k}" data-c="${c}" style="background:#${c.toString(16).padStart(6, '0')}" aria-label="#${c.toString(16)}"></button>`;
  acts.farg = (el) => { st[el.dataset.k] = +el.dataset.c; if (st.c1 === st.c2 && st.pat !== 'plain') st.c2 = st.c1 === KC.white ? KC.black : KC.white; play('click'); rerender(); };
  acts.pat = (el) => { st.pat = el.dataset.p; play('click'); rerender(); };
  acts.form = (el) => { st.form = +el.dataset.i; play('click'); rerender(); };
  acts.sym = (el) => { st.sym = +el.dataset.i; play('click'); rerender(); };
  if (step === 'utseende') return KN.utseendeDel(window.__pfc.G, acts, rerender);   // bollen och arenatemat (p9)
  if (step === 'troja') {
    return (st.meny ? KN.sarskildaDrakter(window.__pfc.G, st, acts, rerender) : '') + `<p><b>${t('Tröjans mönster', 'Shirt pattern')}</b></p>
      <div class="valgrid">${PATTERNS.map((pt) => `<button class="kort ${st.pat === pt ? 'akt' : ''}" data-act="pat" data-p="${pt}"><img class="px" src="${playerUrl(makeKit(st.c1, st.c2, pt), LOOK0, 2)}" width="32" height="44" alt=""><small>${t(...PATN[pt])}</small></button>`).join('')}</div>
      <p><b>${t('Huvudfärg', 'Main colour')}</b></p><div class="farger">${KIT_COLORS.map((c) => swatch('c1', c)).join('')}</div>
      <p><b>${t('Andra färg', 'Second colour')}</b></p><div class="farger">${KIT_COLORS.map((c) => swatch('c2', c)).join('')}</div>`;
  }
  const k = kitOf(st);
  return `<p><b>${t('Märkets form', 'Badge shape')}</b></p>
    <div class="valgrid sma">${Array.from({ length: CREST_FORMS }, (_, i) => `<button class="kort ${st.form === i ? 'akt' : ''}" data-act="form" data-i="${i}">${crest(k, [i, st.sym], 2)}</button>`).join('')}</div>
    <p><b>${t('Symbol', 'Symbol')}</b></p>
    <div class="valgrid sma">${Array.from({ length: CREST_SYMBOLS }, (_, i) => `<button class="kort ${st.sym === i ? 'akt' : ''}" data-act="sym" data-i="${i}">${crest(k, [st.form, i], 2)}</button>`).join('')}</div>`;
}
// namnförslaget på spelarens språk (apprapporten m2: «Meadow FC» föreslogs även på svenska). Ängen = klubbens äng.
const KLUBBNAMN = { sv: 'Ängsby IF', en: MY_NAMES[0], da: 'Engby BK', nb: 'Engvik IL', de: 'SV Wiesental', nl: 'VV De Weide', fr: 'AS Les Prés', es: 'CD Praderas',
  it: 'US Prato Verde', pt: 'EC Campina', pl: 'LKS Polana', tr: 'Çayırköy SK', id: 'PS Padang Hijau', vi: 'FC Dong Co', ar: 'نادي المرج' };
export function newClubScreen(G) {
  const nat0 = nationForLang(LANG, navigator.language || '');
  const k0 = MY_KITS[0];
  const st = { nat: nat0, name: KLUBBNAMN[LANG] || MY_NAMES[0], c1: k0.shirt, c2: k0.shirt2, pat: k0.pattern, form: 0, sym: 0 };
  let step = 0;
  const root = ui();
  root.innerHTML = '';
  const steps = [t('Land och namn', 'Country and name'), t('Tröja', 'Shirt'), t('Klubbmärke', 'Badge')];
  sheet(t('Din nya klubb', 'Your new club'), 'boll', (acts) => {
    const keepName = () => { const v = $('#klubbnamn')?.value; if (v != null) st.name = v; };
    acts.nat = (el) => { keepName(); st.nat = el.dataset.n; play('click'); rerender(); };
    acts.nasta = () => { keepName(); step = Math.min(2, step + 1); play('click'); rerender(); $('#ark .bladkropp')?.scrollTo?.(0, 0); };
    acts.bak = () => { keepName(); step = Math.max(0, step - 1); play('click'); rerender(); };
    acts.start = () => {
      keepName();
      const v = (st.name || '').trim().slice(0, 18) || 'Pixel FC';
      play('star'); closeSheet();
      G.newClub({ name: v, kit: kitOf(st), crest: [st.form, st.sym], nat: st.nat });
    };
    const head = `<div class="stegrad">${steps.map((n, i) => `<span class="${i === step ? 'akt' : i < step ? 'klar' : ''}">${i + 1}. ${n}</span>`).join('')}</div>` + clubPreview(st);
    let body;
    if (step === 0) {
      body = `<p>${t('Du tar över en liten byklubb som spelar på en lerig äng. Bygg arenan, träna laget och se varje match – hela vägen till Pixelligan!', 'You take over a tiny village club playing on a muddy meadow. Build the stadium, train the team and watch every match – all the way to the Pixel League!')}</p>
        <p><b>${t('Klubbens namn', 'Club name')}</b><br><input id="klubbnamn" maxlength="18" value="${esc(st.name)}" style="font:inherit;font-size:18px;width:100%;padding:8px;border:3px solid #7c4a2a;background:#fff8ec;color:#4a2c1e;user-select:text;-webkit-user-select:text"></p>
        <p><b>${t('Vilket land spelar klubben i?', 'Which country does the club play in?')}</b><br><small class="liten">${t('Spelarna får namn från landet. Högre upp i serierna blir det fler utländska spelare.', 'Players get names from the country. Higher up the leagues there are more foreign players.')}</small></p>
        <div class="valgrid land">${NATIONS.map((n) => `<button class="kort ${st.nat === n ? 'akt' : ''}" data-act="nat" data-n="${n}">${flag(n, true)}<small>${esc(natName(n))}</small></button>`).join('')}</div>`;
    } else body = kitSteps(st, step === 1 ? 'troja' : 'marke', acts);
    // Nästa står fast längst ner, så att den alltid syns (apprapporten u1)
    const nav = step < 2
      ? `<div class="fot grid2">${step ? `<button class="knapp" data-act="bak">${t('Tillbaka', 'Back')}</button>` : '<span></span>'}<button class="knapp gron" data-act="nasta" id="ny-nasta">${t('Nästa', 'Next')} ▶</button></div>`
      : `<div class="fot grid2"><button class="knapp" data-act="bak">${t('Tillbaka', 'Back')}</button><button class="knapp gron" data-act="start" style="min-height:56px">${icon('boll')} ${t('Starta klubben', 'Start the club')}</button></div>`;
    return head + body + nav;
  }, { noClose: true, name: 'ny' });
}
// Meny → Dräkt och märke: byt tröja, färger och märke när som helst. Fliken «Boll och arena» väljer bollen och
// arenatemat (p9), och Tröja visar de särskilda dräkterna (Dräktpaketet och månadens dräkter ur klubbpasset).
export function openKitEditor(G, step = 'troja') {
  const S = G.S, k = S.club.kit || MY_KITS[0];
  const st = { nat: S.club.nat, name: S.club.name, c1: k.shirt, c2: k.shirt2 ?? k.shirt, pat: k.pattern || 'plain', form: S.club.crest?.[0] ?? 0, sym: S.club.crest?.[1] ?? 0, meny: true };
  sheet(t('Dräkt och märke', 'Kit and badge'), 'troja', (acts) => {
    acts.steg = (el) => { step = el.dataset.s; play('click'); rerender(); };
    acts.spara = () => {
      S.club.kit = kitOf(st); S.club.crest = [st.form, st.sym];
      const me = G0.myTeam(S); if (me) { me.kit = S.club.kit; me.crest = S.club.crest; }
      G.persist(); clearClubArt(); play('star'); toast(t('Ny dräkt!', 'New kit!')); closeSheet(); refresh(G);
    };
    return clubPreview(st) + `<div class="flikar"><button class="${step === 'troja' ? 'akt' : ''}" data-act="steg" data-s="troja">${t('Tröja', 'Shirt')}</button><button class="${step === 'marke' ? 'akt' : ''}" data-act="steg" data-s="marke">${t('Klubbmärke', 'Badge')}</button><button class="${step === 'utseende' ? 'akt' : ''}" data-act="steg" data-s="utseende" id="drakt-utseende">${t('Boll och arena', 'Ball and stadium')}</button></div>` +
      kitSteps(st, step, acts) + `<div class="fot"><button class="knapp gron" data-act="spara" style="width:100%;min-height:52px">${icon('stjarna')} ${t('Spara', 'Save')}</button></div>`;
  }, { name: 'drakt' });
}

// ---------- startskärmen ----------
export function mountClub(G) {
  ensureLayers();
  const root = ui();
  root.innerHTML = `
  <div id="hud">
    <div class="chip klubbrad" data-g="klubb"><span id="h-crest"></span><span style="min-width:0"><div class="namn" id="h-namn"></div><div class="serie" id="h-serie"></div></span><i class="pil"></i></div>
    <div class="chip" id="h-kassa" data-g="mynt">${icon('mynt')}<span></span></div>
    <div class="chip" id="h-fans">${icon('hjarta')}<span></span></div>
  </div>
  <div id="sidoknappar" class="v">
    <button class="rund" id="b-gava" data-g="gava">${icon('gava')}<span>${t('Gåva', 'Gift')}</span></button>
    <button class="rund" id="b-butik" data-g="butik">${icon('butik')}<span>${t('Butik', 'Shop')}</span></button>
    <button class="rund" id="b-kassa" data-g="kassaskap">${icon('kassa')}<span>${t('Hämta', 'Collect')}</span><b id="b-kassa-n"></b></button>
  </div>
  <div id="sidoknappar" class="h">
    <button class="rund" id="b-inst" data-g="inst">${icon('kugghjul')}<span>${t('Meny', 'Menu')}</span></button>
    <button class="rund" id="b-fler" data-g="fler">${icon('fler')}<span>${t('Fler spel', 'More games')}</span></button>
    <button class="rund" id="b-kompis" data-g="kompis">${icon('kompis')}<span>${t('Kompisar', 'Friends')}</span></button>
    <button class="rund" id="b-mal" data-g="mal">${icon('mal')}<span>${t('Mål', 'Goals')}</span></button>
  </div>
  <div id="bott">
    <button class="knapp gron" id="spela" data-g="spela"><span id="spela-t">${t('Spela match', 'Play match')}</span><small id="spela-s"></small><span class="kondbar"><i id="spela-k"></i></span><small id="spela-f" class="kondtxt"></small></button>
    <div class="flikrad">
      <button id="f-laget" data-g="laget">${icon('troja')}<span>${t('Laget', 'Team')}</span></button>
      <button id="f-traning" data-g="traning">${icon('kon')}<span>${t('Träning', 'Training')}</span></button>
      <button id="f-varva" data-g="varva">${icon('scout')}<span>${t('Värva', 'Transfers')}</span></button>
      <button id="f-bygg" data-g="bygg">${icon('hammare')}<span>${t('Bygg', 'Build')}</span></button>
      <button id="f-tabell" data-g="tabell">${icon('tabell')}<span>${t('Tabell', 'Table')}</span></button>
    </div>
  </div>`;
  root.onclick = (e) => {
    const el = e.target.closest('[data-g]'); if (!el) return;
    play('click');
    const k = el.dataset.g;
    ({ spela: () => playPressed(G), laget: () => openLaget(G), traning: () => openTraning(G), varva: () => openVarva(G), bygg: () => openBygg(G),
      tabell: () => openTabell(G), gava: () => openGava(G), butik: () => openShop(G, null, 'hud'), inst: () => openSettings(G), fler: () => openFler(G), kompis: () => openKompisar(G),
      kassaskap: () => collect(G), klubb: () => openTabell(G), mynt: () => openShop(G, null, 'mynt', true), mal: () => KM.openMal(G) })[k]?.();
  };
  refresh(G);
  fitLabels(root);
  music('meny');
}
// långa etiketter på de runda knapparna (t.ex. «More games», tyskans «Weitere Spiele») krymps tills de ryms
function fitLabels(root) {
  requestAnimationFrame(() => {
    for (const s of root.querySelectorAll('.rund span')) {
      s.style.fontSize = '';
      const max = s.parentElement.clientWidth + 6;
      for (let f = 11; f > 7 && s.scrollWidth > max; f -= 0.5) s.style.fontSize = f + 'px';
    }
  });
}
// en rad som ska rymmas på en rad: krymp texten (högst till min) tills den får plats
function fitText(el, max, min) {
  if (!el) return;
  requestAnimationFrame(() => { el.style.fontSize = ''; for (let f = max; f >= min && el.scrollWidth > el.clientWidth + 1; f -= 0.5) el.style.fontSize = f + 'px'; });
}
function playPressed(G) {
  const nm = G0.nextMatch(G.S);
  if (nm.type === 'seasonEnd') { seasonEnd(G); return; }
  if (nm.type === 'vc' && VCUI.foreMatch(G, () => playPressed(G))) return;   // inbjudan till världscupen först (s9)
  const fit = G0.teamFit(G.S);
  if (fit < 0.8 && !G._tiredOk) {
    let timer = 0;
    // medan laget vilar: vad spelaren kan göra under tiden (m10) – värva någon som gör laget bättre, dagens gåva, träning
    const underTiden = () => {
      const S = G.S; G0.refreshDaily(S);
      const rader = [];
      const kand = S.transfers.list.map((p) => ({ p, w: svagastIElvan(S, p.pos) })).filter((x) => x.w && ovr(x.p) > x.w.o).sort((a, b) => value(a.p) - value(b.p))[0];
      if (kand) rader.push(`<button class="knapp" data-act="u-varva" style="width:100%">${icon('scout', 1)} ${t('Värva: {n} ({a}) är bättre än {m} ({b})', 'Transfers: {n} ({a}) is better than {m} ({b})', { n: esc(shortName(kand.p)), a: ovr(kand.p), m: esc(shortName(kand.w.p)), b: kand.w.o })}</button>`);
      else rader.push(`<button class="knapp" data-act="u-varva" style="width:100%">${icon('scout', 1)} ${t('Titta på dagens spelare i Värva', "See today's players in Transfers")}</button>`);
      if (giftReady()) rader.push(`<button class="knapp" data-act="u-gava" style="width:100%">${icon('gava', 1)} ${t('Dagens gåva väntar', "Today's gift is waiting")}</button>`);
      if (!S.training) rader.push(`<button class="knapp" data-act="u-traning" style="width:100%">${icon('kon', 1)} ${t('Träna laget under tiden', 'Train the team meanwhile')}</button>`);
      return `<p class="rubrik">${t('Under tiden', 'Meanwhile')}</p><div class="undertiden">${rader.join('')}</div>`;
    };
    sheet(t('Laget är trött', 'The team is tired'), 'blixt', (acts) => {
      acts['u-varva'] = () => openVarva(G);
      acts['u-gava'] = () => openGava(G);
      acts['u-traning'] = () => openTraning(G);
      acts.ja = () => { closeSheet(); G._tiredOk = true; G.playMatch(); G._tiredOk = false; };
      acts.byt = () => { G0.autoLineup(G.S); G.persist(); closeSheet(); G.playMatch(); };
      acts.spela = () => { closeSheet(); G.playMatch(); };
      G0.tick(G.S);
      const f = G0.teamFit(G.S), left = G0.restedAt(G.S) - Date.now(), rested = left <= 0;
      clearInterval(timer); if (!rested) timer = setInterval(() => { if (!sheetOpen('trott')) { clearInterval(timer); return; } rerender(); }, 1000);
      // mätaren: från dagens kondition till utvilat (95 %), med en markering där laget räknas som utvilat
      return `<div class="vila"><div class="vila-bar ${f < 0.6 ? 'low' : f < 0.85 ? 'mid' : ''}"><i style="width:${pct(f)}%"></i><b style="left:95%"></b></div>
          <p class="mitt"><b class="stor">${pct(f)} %</b> ${rested ? '' : `→ 95 %`}</p>
          <p class="mitt stor">${rested ? t('Laget är utvilat!', 'The team is rested!') : t('Utvilat om {tid}', 'Rested in {tid}', { tid: fmtTime(left) })}</p></div>
        <p>${t('Trötta spelare springer långsammare och tappar bollen. Konditionen kommer tillbaka av sig själv, även när appen är stängd.', 'Tired players run slower and lose the ball. Fitness comes back by itself, even when the app is closed.')}</p>
        ${rested ? `<p><button class="knapp gron" data-act="spela" style="width:100%;min-height:52px">${icon('spela')} ${t('Spela match', 'Play match')}</button></p>` : `<p><button class="knapp gul" data-act="byt" style="width:100%">${icon('troja')} ${t('Ställ upp de piggaste och spela', 'Pick the freshest and play')}</button></p>
        <p><button class="knapp" data-act="ja" style="width:100%">${icon('spela')} ${t('Spela ändå', 'Play anyway')}</button></p>${underTiden()}`}`;
    }, { name: 'trott', onClose: () => clearInterval(timer) });
    return;
  }
  G.playMatch();
}
function collect(G) {
  const n = G0.collectPending(G.S);
  if (n > 0) { play('cash'); G.club.puff(107, 270, n, t('+{n} till kassan', '+{n} to the bank', { n: num(n) })); G.persist(); refresh(G); }   // rutan visas under kassan när mynten landar (u3)
  else toast(G0.incomePerHour(G.S) > 0 ? t('Kassaskåpet fylls på varje timme', 'The safe fills up every hour') : t('Bygg kiosk, klubbhus eller fanshop för att tjäna pengar varje timme', 'Build a kiosk, clubhouse or fan shop to earn money every hour'));
}
export function tapPlace(G, hit, wx, wy) {
  play('click');
  if (hit === 'plan') { openLaget(G); return; }
  if (hit === 'pokal') { openPokal(G); return; }
  if (hit === 'akademi' && G.S.buildings.akademi > 0) { AKUI.openAkademi(G); return; }
  if ((hit === 'kiosk' || hit === 'klubbhus' || hit === 'butik' || ((hit === 'museum' || hit === 'hotell') && G.S.buildings[hit] > 0)) && G.S.pending >= 1) { collect(G); return; }
  openBygg(G, hit);
}
export function refresh(G) {
  const S = G.S; if (!S || !$('#hud')) return;
  const set = (id, v) => { const el = document.getElementById(id); if (el && el.dataset.v !== v) { el.innerHTML = v; el.dataset.v = v; return true; } return false; };
  set('h-crest', crest(S.club.kit, S.club.crest, 2) + KN.senasteMarke());   // månadens märke ur klubbpasset (p8)
  set('h-namn', esc(S.club.name));
  // före första omgången: «Ny säsong» i stället för en placering som ingen match har gett (m15)
  const ny = S.round === 0 && !(S.cup?.playedAt?.length);
  if (set('h-serie', `${divName(S.div)} · ${ny ? t('Ny säsong', 'New season') : ordinal(G0.myPos(S))}`)) fitText(document.getElementById('h-serie'), 13, 9);
  // bollmynten öppnar butiken med kassorna först (p4)
  set('h-kassa', `${icon('mynt')}<span>${num(S.cash)}</span><b class="plus">+</b>`);
  set('h-fans', `${icon('hjarta')}<span>${num(S.fans)}</span>`);
  const nm = G0.nextMatch(S);
  if (nm.type === 'seasonEnd') { set('spela-t', t('Säsongen är slut', 'Season over')); set('spela-s', t('Se tabellen och starta nästa säsong', 'See the table and start next season')); }
  else {
    const opp = G0.teamById(S, nm.opp);
    set('spela-t', nm.type === 'vc' ? t('Spela i Världscupen', 'Play in the World Cup') : nm.type === 'cup' ? t('Spela cupmatch', 'Play cup match') : t('Spela match', 'Play match'));
    set('spela-s', `${nm.type === 'vc' ? VCUI.matchRubrik(nm) : nm.type === 'cup' ? t('Cupen', 'Cup') + ' · ' + [t('kvartsfinal', 'quarter-final'), t('semifinal', 'semi-final'), t('final', 'final')][nm.cupRound] : t('Omgång {n}/{m}', 'Round {n}/{m}', { n: S.round + 1, m: G0.ROUNDS })} · ${nm.home ? t('hemma mot', 'home vs') : t('borta mot', 'away at')} ${esc(opp?.name)}`);
  }
  const tf = G0.teamFit(S), k = document.getElementById('spela-k'); if (k) k.style.width = pct(tf) + '%';
  const left = G0.restedAt(S) - Date.now();
  set('spela-f', left > 1000 ? t('Kondition {p} % · utvilat om {tid}', 'Fitness {p}% · rested in {tid}', { p: pct(tf), tid: fmtTime(left) }) : t('Laget är utvilat', 'The team is rested'));
  const dot = (id, on) => { const el = document.getElementById(id); if (!el) return; const has = el.querySelector('.prick'); if (on && !has) el.insertAdjacentHTML('beforeend', '<i class="prick"></i>'); if (!on && has) has.remove(); };
  dot('b-gava', giftReady());
  dot('f-traning', !S.training || G0.trainingDone(S));
  dot('f-varva', S.youth.list.length > 0 || BUD.prick(S));
  dot('f-bygg', G0.BUILD_ORDER.some((b) => { const I = G0.buildInfo(S, b); return !I.max && !I.locked && I.canAfford && I.lvl < 1; }));
  dot('b-butik', offerActive() || UPP.uppAktiv());
  const kas = document.getElementById('b-kassa');
  if (kas) { kas.style.display = G0.incomePerHour(S) > 0 ? '' : 'none'; set('b-kassa-n', num(Math.floor(S.pending))); dot('b-kassa', G0.pendingFull(S) || S.pending > G0.incomePerHour(S)); }
  KM.tick(G);   // firar klara mål och prickar Mål (s1)
  BUD.tick(G);  // datorlagens bud och påminnelsen om kontrakten (s7)
  VCUI.tick(G); // skylten «Topp 2 → Världscupen» i Pixelligan (s9)
}

// ---------- Laget ----------
// rubriken över en spellista: vad stapeln och siffran är (apprapporten u5: «Kondition» vid stapeln)
const kolHuvud = (rub) => `<div class="kolhuvud"><b>${rub}</b><span class="kh-k">${t('Kondition', 'Fitness')}</span><span class="kh-b">${t('Betyg', 'Rating')}</span></div>`;
// taktikvalen ser likadana ut under Laget och i matchen (u4): tre rutor, guld för det valda, och vad valet gör under
const TACD = { def: ['Djupare försvar, färre skott emot – och färre egna.', 'Deeper defence, fewer shots against – and fewer of your own.'], bal: ['Som vanligt.', 'The usual.'], att: ['Högt upp, fler skott – men öppet bakåt.', 'High up, more shots – but open at the back.'] };
function taktikVal(tactic, tackling) {
  const val = (act, keys, names, now, ik) => `<div class="valrad">${keys.map((k) => `<button class="valk ${now === k ? 'akt' : ''}" data-act="${act}" data-t="${k}" id="${act}-${k}">${ik(k)}<span>${t(...names[k])}</span></button>`).join('')}</div>`;
  const tk = tackling || 'norm';
  return `<p class="rubrik">${t('Taktik', 'Tactics')}</p>` + val('tac', ['def', 'bal', 'att'], TACN, tactic, (k) => icon(TACI[k], 1)) + `<p class="liten valtxt">${t(...TACD[tactic] || TACD.bal)}</p>` +
    `<p class="rubrik">${t('Tacklingar', 'Tackling')}</p>` + val('tk', ['safe', 'norm', 'hard'], TKN, tk, (k) => (k === 'hard' ? KORT('y') : k === 'safe' ? icon('skold', 1) : icon('vag', 1))) + `<p class="liten valtxt">${t(...TKD[tk])}</p>`;
}
// ett ansikte på den lilla planen i Uppställning: porträtt, betyg, efternamn och konditionsstapel
function planSpelare(S, s, p, i, pick) {
  const top = 88 - ((s.y - 0.04) / 0.58) * 76, left = 2 + s.x * 96;
  if (!p) return `<button class="ps" data-act="slot" data-i="${i}" style="left:${left}%;top:${top}%"><span class="pos ${s.pos}">${posName(s.pos)}</span></button>`;
  const bad = p.pos !== s.pos, out = G0.unavailable(p);
  return `<button class="ps ${pick === i ? 'akt' : ''} ${bad || out ? 'fel' : ''}" data-act="slot" data-i="${i}" style="left:${left}%;top:${top}%"><img class="px" src="${portraitUrl(S.club.kit, p.look)}" width="32" height="32" alt=""><span class="ovr ${p.gold ? 'guld' : ''} ${bad ? 'rod' : ''}">${ovrAt(p, s.pos)}</span><span class="nm">${out ? (p.ban > 0 ? KORT('r') : SKADA) + ' ' : ''}${esc(p.ln)}</span>${fitBar(p.fit ?? 1)}</button>`;
}
export function openLaget(G, tab = 'trupp') {
  const S = G.S;
  let pickSlot = -1, allBench = false;
  sheet(t('Laget', 'Team'), 'troja', (acts) => {
    acts.tab = (el) => { tab = el.dataset.t; pickSlot = -1; play('click'); rerender(); };
    acts.hela = () => { allBench = true; play('click'); rerender(); };
    acts.spelare = (el) => openPlayer(G, +el.dataset.id, () => openLaget(G, tab));
    acts.form = (el) => { G0.setFormation(S, el.dataset.f); G.persist(); play('click'); rerender(); };
    acts.tac = (el) => { S.tactic = el.dataset.t; G.persist(); play('click'); rerender(); };
    acts.tk = (el) => { S.tackling = el.dataset.t; G.persist(); play('click'); rerender(); };
    acts.auto = () => { G0.autoLineup(S); G.persist(); play('place'); toast(t('Bästa elvan är vald', 'Best XI picked')); rerender(); };
    acts.slot = (el) => {
      pickSlot = +el.dataset.i === pickSlot ? -1 : +el.dataset.i; allBench = false; play('click'); rerender();
      // bytena står direkt under planen: rulla dit så att de syns utan att leta (u5)
      if (pickSlot >= 0) requestAnimationFrame(() => $('#ark .bytbank')?.scrollIntoView?.({ block: 'nearest' }));
    };
    acts.in = (el) => {
      if (pickSlot < 0) return;
      const pos = slots(S.formation)[pickSlot].pos, p = S.squad.find((q) => q.id === +el.dataset.id);
      if (p && G0.unavailable(p)) { play('fel'); toast(outTxt(p).replace(/<[^>]+>/g, '').trim()); return; }
      G0.swapLineup(S, pickSlot, +el.dataset.id); pickSlot = -1; G.persist(); play('place');
      if (p && p.pos !== pos) toast(t('{n} är {a} och spelar {d} % sämre som {b}', '{n} is a {a} and plays {d}% worse as a {b}', { n: shortName(p), a: posLong(p.pos), b: posLong(pos), d: Math.round((1 - posFit(p.pos, pos)) * 100) }));
      rerender();
    };
    const tabs = `<div class="flikar">${[['trupp', t('Trupp', 'Squad')], ['elva', t('Uppställning', 'Line-up')], ['taktik', t('Taktik', 'Tactics')]].map(([k, n]) => `<button id="lt-${k}" class="${tab === k ? 'akt' : ''}" data-act="tab" data-t="${k}">${n}</button>`).join('')}</div>`;
    if (tab === 'trupp') {
      // elvan och bänken under var sin rubrik (u5)
      const byPos = (a, b) => 'GDMF'.indexOf(a.pos[0]) - 'GDMF'.indexOf(b.pos[0]) || ovr(b) - ovr(a);
      const xi = S.squad.filter((p) => S.lineup.includes(p.id)).sort(byPos), bench = S.squad.filter((p) => !S.lineup.includes(p.id)).sort(byPos);
      return tabs + `<p class="liten">${t('{n} spelare · styrka {s} · löner {w} per match', '{n} players · rating {s} · wages {w} per match', { n: S.squad.length, s: G0.squadStr(S), w: num(G0.wageBill(S)) })}</p>` +
        kolHuvud(t('Elvan', 'Starting XI')) + xi.map((p) => playerRow(S, p, `data-act="spelare" data-id="${p.id}"`)).join('') +
        (bench.length ? kolHuvud(t('Bänken', 'Bench')) + bench.map((p) => playerRow(S, p, `data-act="spelare" data-id="${p.id}"`)).join('') : '');
    }
    if (tab === 'elva') {
      // uppställningen som en liten plan (u5): tryck på en spelare så kommer de bästa bytena direkt under planen
      const sl = slots(S.formation), xi = G0.lineupPlayers(S);
      const wrong = G0.wrongPlaces(S), pickPos = pickSlot >= 0 ? sl[pickSlot].pos : null;
      let byt = '';
      if (pickSlot >= 0) {
        const ut = xi[pickSlot];
        const bench = S.squad.filter((p) => !S.lineup.includes(p.id)).sort((a, b) => (G0.unavailable(a) - G0.unavailable(b)) || ovrAt(b, pickPos) - ovrAt(a, pickPos));
        const visa = allBench ? bench : bench.slice(0, 3);
        byt = `<div class="bytbank"><p class="rubrik">${ut ? t('Byt ut {n} ({p}) mot:', 'Replace {n} ({p}) with:', { n: esc(shortName(ut)), p: posName(pickPos) }) : t('Välj vem som ska in:', 'Choose who comes in:')}</p>` +
          (visa.length ? visa.map((p) => playerRow(S, p, `data-act="in" data-id="${p.id}"`, pickPos)).join('') : `<p class="tom">${t('Bänken är tom.', 'The bench is empty.')}</p>`) +
          (!allBench && bench.length > visa.length ? `<p class="mitt"><button class="knapp liten" data-act="hela">${t('Visa hela bänken ({n})', 'Show the whole bench ({n})', { n: bench.length })}</button></p>` : '') + '</div>';
      }
      return tabs + `<div class="flikar">${FORMATION_IDS.map((f) => `<button class="${S.formation === f ? 'akt' : ''}" data-act="form" data-f="${f}">${f}</button>`).join('')}</div>` +
        `<div class="elvarad"><span class="liten">${pickSlot < 0 ? t('Tryck på en spelare för att byta.', 'Tap a player to swap.') : t('Siffran är betyget på den här platsen.', 'The number is the rating in this position.')}</span><button class="knapp liten gul" data-act="auto">${icon('stjarna', 1)} ${t('Bästa elvan', 'Best XI')}</button></div>` +
        (wrong.length ? `<div class="varning">⚠ ${t('{n} spelare står på fel plats och spelar sämre:', '{n} players are out of position and play worse:', { n: wrong.length })} ${wrong.map((w) => `<b>${esc(shortName(w.p))}</b> (${posName(w.p.pos)} → ${posName(w.slot)}, −${Math.round((1 - w.fit) * 100)} %)`).join(', ')}</div>` : '') +
        `<div class="plan"><i class="pl-mitt"></i><i class="pl-box"></i>${sl.map((s, i) => planSpelare(S, s, xi[i], i, pickSlot)).join('')}</div>` + byt;
    }
    // taktik
    return tabs + `<p>${t('Taktiken gäller från avspark. I halvtid kan du ändra den.', 'Tactics apply from kick-off. You can change them at half-time.')}</p>` + taktikVal(S.tactic, S.tackling);
  }, { name: 'laget' });
}
function playerRow(S, p, attr, atPos = null) {
  const bad = atPos && p.pos !== atPos;
  return `<div class="rad" ${attr}><span class="pos ${p.pos}">${posName(p.pos)}</span><img class="px" src="${portraitUrl(S.club.kit, p.look)}" width="32" height="32"><span class="txt"><b>${p.gold ? icon('guld', 1) + ' ' : ''}${esc(fullName(p))}</b><small>${flag(p.nat)} ${G0.unavailable(p) ? `<span class="fel">${outTxt(p)}</span> · ` : ''}${bad ? `<span class="fel">⚠ ${t('som {b}: −{d} %', 'as {b}: −{d}%', { b: posLong(atPos), d: Math.round((1 - posFit(p.pos, atPos)) * 100) })}</span> · ` : ''}${t('{a} år', 'age {a}', { a: p.age })} · ${t('form', 'form')} ${formTxt(p.form)}${(p.caps || 0) > 0 ? ' · ' + t('{n} landskamper', '{n} caps', { n: p.caps }) : ''}</small></span>${fitBar(p.fit ?? 1)}<span class="ovr ${p.gold ? 'guld' : ''} ${bad ? 'rod' : ''}">${atPos ? ovrAt(p, atPos) : ovr(p)}</span></div>`;
}
const ATTRN = { att: ['Avslut', 'Shooting'], pas: ['Passning', 'Passing'], def: ['Försvar', 'Defending'], spd: ['Fart', 'Pace'], gk: ['Målvakt', 'Goalkeeping'] };
const dec = (n) => (Math.round(n * 10) / 10).toLocaleString(LANG === 'ar' ? 'ar' : LANG, { maximumFractionDigits: 1 });
// förmågorna med staplar; den senaste träningens ökning syns i grönt ett dygn
function attrBars(p) {
  const keys = p.pos === 'GK' ? ['gk', 'def', 'pas', 'spd', 'att'] : ['att', 'pas', 'def', 'spd', 'gk'];
  const up = p.lastUp && Date.now() - p.lastUp.t < 86400000 ? p.lastUp.g : {};
  return keys.map((k) => `<div class="rad" style="padding:3px 4px"><span class="txt">${t(...ATTRN[k])}</span>${up[k] > 0 ? `<small class="upp">+${dec(up[k])}</small>` : ''}<span class="bar" style="width:110px"><i style="width:${Math.round(p[k])}%"></i></span><b style="min-width:30px;text-align:right">${Math.round(p[k])}</b></div>`).join('');
}
// spelarkortet: allt om spelaren. from = 'squad' (egen trupp: döp om, sälj) eller 'transfers'/'youth' (värva)
export function openPlayer(G, id, back, from = 'squad') {
  const S = G.S;
  const list = from === 'squad' ? S.squad : S[from]?.list || [];
  const p = list.find((q) => q.id === id); if (!p) return;
  let rename = false;
  sheet(fullName(p), null, (acts) => {
    // Sälj frågar först, med priset och vad laget förlorar (apprapporten u6)
    acts.salj = () => {
      if (p.lan) { play('fel'); toast(BUD.hinderText('lanad', S)); return; }
      const keepers = S.squad.filter((q) => q.pos === 'GK');
      if (S.squad.length <= G0.SQUAD_MIN || (p.pos === 'GK' && keepers.length <= 1)) { play('fel'); toast(S.squad.length <= G0.SQUAD_MIN ? t('Truppen behöver minst {n} spelare', 'The squad needs at least {n} players', { n: G0.SQUAD_MIN }) : t('Klubben behöver en målvakt', 'The club needs a keeper')); return; }
      const price = G0.sellPrice(p), inXI = S.lineup.includes(p.id);
      const best = S.squad.filter((q) => q.pos === p.pos).sort((a, b) => ovr(b) - ovr(a))[0] === p;
      const loss = [];
      if (inXI) loss.push(t('{n} spelar i elvan.', '{n} is in the starting XI.', { n: esc(p.fn) }));
      if (best) loss.push(t('{n} är din bästa {p}.', '{n} is your best {p}.', { n: esc(p.fn), p: posLong(p.pos) }));
      if (p.pos === 'GK') { const k = keepers.filter((q) => q !== p); loss.push(k.length === 1 ? t('Kvar efter försäljningen: 1 målvakt ({n}, {o}).', 'Left after the sale: 1 keeper ({n}, {o}).', { n: esc(fullName(k[0])), o: ovr(k[0]) }) : t('Kvar efter försäljningen: {n} målvakter.', 'Left after the sale: {n} keepers.', { n: k.length })); }
      ruta(`<h3>${t('Sälja {n}?', 'Sell {n}?', { n: esc(p.fn) })}</h3><p>${t('Du får {n}.', 'You get {n}.', { n: `${icon('mynt', 1)} <b>${num(price)}</b>` })}</p>${loss.map((s) => `<p class="liten">${s}</p>`).join('')}
        <p class="grid2"><button class="knapp" data-r="stang">${t('Behåll', 'Keep')}</button><button class="knapp rod" data-r="ja" id="salj-ja">${t('Sälj för {n}', 'Sell for {n}', { n: num(price) })}</button></p>`, {
        ja: () => {
          stangRuta();
          if (!G0.sell(S, id)) { play('fel'); return; }
          play('cash'); G.persist(); toast(t('Såld för {n}', 'Sold for {n}', { n: num(price) })); refresh(G); back();
        },
      });
    };
    acts.kop = () => {
      if (S.squad.length >= G0.SQUAD_MAX) { play('fel'); toast(t('Truppen är full ({n}). Sälj någon först.', 'Squad is full ({n}). Sell someone first.', { n: G0.SQUAD_MAX })); return; }
      if (!G0.sign(S, id, from)) { play('fel'); bristRuta(G, value(p) - S.cash); return; }
      play('buy'); G.persist(); G.st8('varvning'); toast(t('Välkommen till klubben!', 'Welcome to the club!')); refresh(G); back(); efterKop(G, p);
    };
    acts.dop = () => { rename = true; play('click'); rerender(); setTimeout(() => $('#fn-in')?.focus?.(), 0); };
    acts.sparanamn = () => {
      const fn = ($('#fn-in')?.value || '').trim().slice(0, 14), ln = ($('#ln-in')?.value || '').trim().slice(0, 16);
      if (fn) p.fn = fn; if (ln) p.ln = ln;
      rename = false; G.persist(); play('star'); toast(t('Nytt namn: {n}', 'New name: {n}', { n: fullName(p) }));
      $('#ark .bladhuvud h2').textContent = fullName(p); rerender();
    };
    acts.tillbaka = () => back();
    acts.bud = () => BUD.budRuta(G, { kalla: 'lista', p, pris: value(p) }, (np) => { back(); efterKop(G, np); });
    const own = from === 'squad', o = ovr(p), line = CALLUP[p.nat] ?? 99, called = o >= line;
    const kitP = own ? S.club.kit : { shirt: 0xd8c8ac, shirt2: 0xfff8ec, shorts: 0xfff8ec, socks: 0xd8c8ac, pattern: 'plain' };
    const fitLeft = Math.max(0, 0.95 - (p.fit ?? 1)) * G0.FIT_FULL_MIN * 60000;
    const posRow = ['GK', 'DF', 'MF', 'FW'].map((ps) => `<span class="platsbetyg ${ps === p.pos ? 'egen' : ''}"><span class="pos ${ps}">${posName(ps)}</span><b>${ovrAt(p, ps)}</b></span>`).join('');
    const price = from === 'youth' ? 0 : value(p);
    return `<div class="rad"><img class="px" src="${portraitUrl(kitP, p.look, 4)}" width="64" height="64"><span class="txt"><b>${flag(p.nat, true)} ${esc(natName(p.nat))}</b><small>${posLong(p.pos)} · ${t('{a} år', 'age {a}', { a: p.age })}${p.gold ? ' · ' + t('guldspelare', 'gold player') : ''}</small><small>${t('Form', 'Form')} ${formTxt(p.form)} · ${t('mål', 'goals')} ${p.goals} · ${t('matcher', 'games')} ${p.apps}</small></span><span class="ovr ${p.gold ? 'guld' : ''}" style="font-size:22px;height:40px">${o}</span></div>
      ${rename ? `<div class="panel" style="margin:4px 0"><p><b>${t('Förnamn', 'First name')}</b><br><input id="fn-in" maxlength="14" value="${esc(p.fn)}" class="textin"></p><p><b>${t('Efternamn', 'Last name')}</b><br><input id="ln-in" maxlength="16" value="${esc(p.ln)}" class="textin"></p><p><button class="knapp gron" data-act="sparanamn" style="width:100%">${t('Spara namnet', 'Save the name')}</button></p></div>` : ''}
      <p class="rubrik">${t('Förmågor', 'Skills')}</p>${attrBars(p)}
      <div class="rad" style="padding:3px 4px"><span class="txt">${t('Potential', 'Potential')} <small style="display:inline">${t('(högsta möjliga betyg)', '(highest possible rating)')}</small></span><span class="bar pot" style="width:110px"><i style="width:${Math.round(p.pot)}%"></i><em style="width:${o}%"></em></span><b style="min-width:30px;text-align:right">${Math.round(p.pot)}</b></div>
      <p class="rubrik">${t('Betyg på varje plats', 'Rating in each position')}</p><div class="platser">${posRow}</div>
      <p class="liten">${t('På en annan plats än sin egen spelar man sämre: grannplats −15 %, längre bort −30 %, i mål −60 %.', 'Out of position a player plays worse: next position −15%, further away −30%, in goal −60%.')}</p>
      ${own ? `<div class="rad"><span class="txt">${t('Kondition', 'Fitness')}${fitLeft > 1000 ? `<small>${t('Utvilad om {tid}', 'Rested in {tid}', { tid: fmtTime(fitLeft) })}</small>` : ''}</span>${fitBar(p.fit ?? 1)}<b>${pct(p.fit ?? 1)} %</b></div>` : ''}
      ${own && G0.unavailable(p) ? `<div class="varning">${outTxt(p)}</div>` : ''}
      ${own ? `<div class="rad"><span>${KORT('y')}</span><span class="txt"><b>${t('Kort', 'Cards')}: ${t('{y} gula · {r} röda', '{y} yellow · {r} red', { y: p.cy || 0, r: p.cr || 0 })}</b><small>${t('{n} gula i år. Fem gula ger en match avstängning.', '{n} yellows this season. Five yellows mean a one-match ban.', { n: p.yc || 0 })}</small></span></div>` : ''}
      <div class="rad"><span>${flag(p.nat)}</span><span class="txt"><b>${t('Landslaget', 'National team')}: ${t('{n} landskamper', '{n} caps', { n: p.caps || 0 })}</b><small>${called ? t('Bland de bästa i {land} – tas ut i nästa landslagsuppehåll.', 'Among the best in {land} – called up at the next international break.', { land: natName(p.nat) }) : t('{land} tar ut spelare med betyg {g} eller mer. {n} har {o}.', '{land} calls up players rated {g} or more. {n} has {o}.', { land: natName(p.nat), g: line, n: p.fn, o })}</small></span></div>
      ${own ? BUD.kortRader(G, p, acts, rerender, back) : ''}
      <div class="rad"><span class="txt">${t('Värde', 'Value')} ${icon('mynt', 1)} ${num(value(p))}<small>${t('Lön {w} per match', 'Wage {w} per match', { w: num(wage(p)) })}</small></span></div>
      ${own ? `<div class="fot grid3"><button class="knapp" data-act="tillbaka">${t('Tillbaka', 'Back')}</button><button class="knapp" data-act="dop">✎ ${t('Döp om', 'Rename')}</button><button class="knapp" data-act="salj" id="pk-salj">${icon('mynt', 1)} ${t('Sälj', 'Sell')}</button></div>`
      : `<div class="fot ${from === 'transfers' ? 'grid3' : 'grid2'}"><button class="knapp" data-act="tillbaka">${t('Tillbaka', 'Back')}</button>${from === 'transfers' ? `<button class="knapp gul" data-act="bud" id="pk-bud">${t('Lägg bud', 'Make offer')}</button>` : ''}<button class="knapp ${S.cash >= price ? 'gron' : 'av'}" data-act="kop">${price ? `${t('Köp', 'Buy')} ${icon('mynt', 1)} ${num(price)}` : t('Gratis', 'Free')}</button></div>`}`;
  }, { name: 'spelare' });
}

// ---------- Träning ----------
export function openTraning(G) {
  const S = G.S;
  let timer = 0;
  const s = sheet(t('Träning', 'Training'), 'kon', (acts) => {
    acts.start = (el) => {
      const k = el.dataset.k;
      if (G0.startTraining(S, k, G.coach())) { play('place'); G.persist(); G.st8('traning'); if (S.stats.trained === 0) G.st8('forsta_traning'); rerender(); }
    };
    acts.klar = () => {
      const r = G0.finishTraining(S, G.coach());
      if (!r) return;
      play('star'); G.persist();
      trainingResult(G, r);
    };
    acts.coach = () => openShop(G, 'coach', 'traning');
    if (S.training) {
      const left = S.training.until - Date.now(), done = left <= 0;
      clearInterval(timer); if (!done) timer = setInterval(() => { if (!sheetOpen('traning')) { clearInterval(timer); return; } rerender(); }, 1000);
      return `<div class="mitt">${icon(G0.TRAININGS[S.training.k].icon, 4)}<p class="stor">${t(...TN[S.training.k])}</p>
        ${done ? `<button class="knapp gron" id="tr-klar" data-act="klar" style="width:100%;min-height:56px">${icon('stjarna')} ${t('Träningen är klar – ta emot', 'Training done – collect')}</button>` : `<p>${t('Klar om {tid}', 'Done in {tid}', { tid: fmtTime(left) })}</p><div class="kondbar" style="margin:0 auto;width:80%"><i style="width:${pct(1 - left / (S.training.until - S.training.start))}%"></i></div>`}</div>
        ${!G.coach() ? `<p class="mitt liten"><button class="knapp liten gul" data-act="coach">${icon('tranare')} ${t('Proffstränaren: dubbelt så fort', 'Pro Coach: twice as fast')}</button></p>` : ''}`;
    }
    const lvl = S.buildings.traning;
    return `<p>${t('Välj vad laget ska träna. Alla spelare blir bättre, mest de unga.', 'Choose what the team trains. Every player improves, the young ones most.')}</p>` +
      Object.keys(G0.TRAININGS).map((k) => `<div class="rad"><span>${icon(G0.TRAININGS[k].icon)}</span><span class="txt"><b>${t(...TN[k])}</b><small>${t(...TD[k])} · ${fmtTime(G0.trainingMs(S, k, G.coach()))}</small></span><button class="knapp gron liten" id="tr-${k}" data-act="start" data-k="${k}">${t('Träna', 'Train')}</button></div>`).join('') +
      `<p class="liten">${lvl ? t('Träningsplanen nivå {n}: snabbare och mer.', 'Training ground level {n}: faster and more.', { n: lvl }) : t('Bygg en träningsplan så går träningen fortare.', 'Build a training ground to train faster.')}</p>`;
  }, { name: 'traning', onClose: () => clearInterval(timer) });
  return s;
}

// resultatet av träningen: vilka som blev bättre, i vad och hur mycket
function trainingResult(G, r) {
  const S = G.S;
  sheet(t('Träningen är klar', 'Training done'), r.k.icon, (acts) => {
    acts.ok = () => openTraning(G);
    // «Träna igen» startar samma träning direkt, eftersom det oftast är nästa sak spelaren vill göra (u9)
    acts.igen = () => { if (G0.startTraining(S, r.key, G.coach())) { play('place'); G.persist(); G.st8('traning'); refresh(G); } openTraning(G); };
    acts.spelare = (el) => openPlayer(G, +el.dataset.id, () => trainingResult(G, r));
    const total = r.up.reduce((a, x) => a + Object.values(x.gains).reduce((b, g) => b + g.d, 0), 0);
    const best = r.up[0] && S.squad.find((p) => p.id === r.up[0].id);
    const ups = r.up.filter((x) => x.after > x.before), ratingUp = ups.length;
    // de som fick högre betyg står överst, både i en egen rad och först i listan
    const rows = [...ups, ...r.up.filter((x) => !(x.after > x.before))];
    const namn = (x) => { const p = S.squad.find((q) => q.id === x.id); return p ? `${esc(shortName(p))} ${x.before} → <b>${x.after}</b>` : ''; };
    // ett värde som avrundas till samma heltal visas med decimal, så att +0,7 syns
    const fr = (v) => (Math.round(v.from) === Math.round(v.to) ? `${dec(v.from)} → ${dec(v.to)}` : `${Math.round(v.from)} → ${Math.round(v.to)}`);
    return `<div class="belon"><p class="stor">${icon(r.k.icon, 2)} ${t(...TN[r.key])}</p>
        <p>${t('{n} spelare blev bättre, sammanlagt +{s}.', '{n} players improved, +{s} in total.', { n: r.up.length, s: dec(total) })} ${ratingUp ? t('{n} fick högre betyg.', '{n} got a higher rating.', { n: ratingUp }) : ''}</p>
        ${best ? `<p><b>${t('Mest: {n}', 'Most: {n}', { n: esc(fullName(best)) })}</b></p>` : ''}</div>` +
      (ratingUp ? `<div class="hogre">${icon('stjarna', 1)} <b>${t('Högre betyg:', 'Higher rating:')}</b> ${ups.map(namn).join(' · ')}</div>` : '') +
      rows.map((x) => {
        const p = S.squad.find((q) => q.id === x.id); if (!p) return '';
        const g = Object.entries(x.gains).map(([a, v]) => `${t(...ATTRN[a])} ${fr(v)} <span class="upp">+${dec(v.d)}</span>`).join(' · ');
        return `<div class="rad ${x.after > x.before ? 'hojd' : ''}" data-act="spelare" data-id="${p.id}"><img class="px" src="${portraitUrl(S.club.kit, p.look)}" width="32" height="32"><span class="txt"><b>${flag(p.nat)} ${esc(shortName(p))}</b><small>${g}</small></span>${x.after > x.before ? `<span class="liten">${x.before} → </span><span class="ovr">${x.after}</span>` : `<span class="ovr">${x.after}</span>`}</div>`;
      }).join('') +
      `<p class="liten">${t('Unga spelare och de som har långt kvar till sin potential blir mest bättre.', 'Young players and those far from their potential improve the most.')}</p>
      <div class="fot grid2"><button class="knapp" data-act="igen" id="tr-igen">${icon(r.k.icon, 1)} ${t('Träna igen', 'Train again')}</button><button class="knapp gron" data-act="ok" style="min-height:52px">${t('Fortsätt', 'Continue')}</button></div>`;
  }, { name: 'tranresultat' });
}

// ---------- Värva ----------
// den sämsta i elvan på en position (platsen i, spelaren och betyget där)
function svagastIElvan(S, pos) {
  const sl = slots(S.formation), xi = G0.lineupPlayers(S);
  let w = null;
  sl.forEach((s, i) => { if (s.pos !== pos || !xi[i]) return; const o = ovrAt(xi[i], pos); if (!w || o < w.o) w = { i, p: xi[i], o }; });
  return w;
}
// efter ett köp: är den nya bättre än den sämsta på samma plats i elvan, frågar spelet om den ska in (m11).
// Annars börjar nya spelare på bänken, och det märks inte i nästa match.
export function efterKop(G, p) {
  const S = G.S, w = svagastIElvan(S, p.pos);
  if (!w || ovr(p) <= w.o || G0.unavailable(p)) return;
  ruta(`<h3>${t('Sätt in {n} i elvan?', 'Put {n} in the starting XI?', { n: esc(p.fn) })}</h3>
    <p>${t('{n} ({a}) är bättre än {m} ({b}), som spelar {p} i dag.', '{n} ({a}) is better than {m} ({b}), who plays {p} today.', { n: esc(shortName(p)), a: ovr(p), m: esc(shortName(w.p)), b: w.o, p: posLong(p.pos) })}</p>
    <p class="liten">${t('Nya spelare börjar annars på bänken.', 'New players otherwise start on the bench.')}</p>
    <p class="grid2"><button class="knapp" data-r="stang">${t('Inte nu', 'Not now')}</button><button class="knapp gron" data-r="ja" id="elva-ja">${t('Ja, sätt in', 'Yes, put in')}</button></p>`, {
    ja: () => { G0.swapLineup(S, w.i, p.id); G.persist(); play('place'); stangRuta(); toast(t('{n} spelar nästa match', '{n} plays the next match', { n: shortName(p) })); rerender(); },
  });
}
// «Kassan räcker inte» (p2): från tredje speltillfället och högst en gång om dagen en liten ruta med vad som saknas och
// vilken kassa som räcker, med en knapp till butiken. Annars, och om ingen kassa räcker, bara lappen som förut.
const BRIST = 'pixelfc.brist';
export function bristRuta(G, need) {
  const lapp = () => toast(t('Kassan räcker inte', 'Not enough money'));
  need = Math.ceil(need);
  let n = 0; try { n = JSON.parse(localStorage.getItem('pixelfc.offer') || '{}').n || 0; } catch { /* ok */ }
  const idag = new Date().toDateString();
  let senast = ''; try { senast = localStorage.getItem(BRIST) || ''; } catch { /* ok */ }
  const k = ['kassa1', 'kassa2', 'kassa3'].find((x) => sold(x) && kassaBelopp(x, G.S) >= need);
  if (!fritt() || n < 3 || senast === idag || need <= 0 || !k) { lapp(); return; }
  try { localStorage.setItem(BRIST, idag); } catch { /* ok */ }
  visat();
  ruta(`<h3>${icon('mynt')} ${t('Kassan räcker inte', 'Not enough money')}</h3>
    <p>${t('Du behöver {n} till.', 'You need {n} more.', { n: `<b>${num(need)}</b>` })}</p>
    <p>${t('{k} ger {n} direkt.', '{k} gives {n} right away.', { k: `<b>${t(...PRODUCTS[k].name)}</b>`, n: num(kassaBelopp(k, G.S)) })}</p>
    <p class="grid2"><button class="knapp" data-r="stang">${t('Inte nu', 'Not now')}</button><button class="knapp gron" data-r="butik" id="brist-butik">${icon('butik', 1)} ${t('Till butiken', 'To the shop')}</button></p>`, {
    butik: () => openShop(G, k, 'brist', true),
  });
}
export function openVarva(G, tab = 'lista') {
  const S = G.S;
  S._scout = G.scout(); G0.refreshDaily(S);
  sheet(t('Värva', 'Transfers'), 'scout', (acts) => {
    acts.tab = (el) => { tab = el.dataset.t; play('click'); rerender(); };
    acts.kop = (el) => {
      const id = +el.dataset.id, from = el.dataset.from;
      const p = S[from]?.list.find((q) => q.id === id);
      if (S.squad.length >= G0.SQUAD_MAX) { play('fel'); toast(t('Truppen är full ({n}). Sälj någon först.', 'Squad is full ({n}). Sell someone first.', { n: G0.SQUAD_MAX })); return; }
      if (!G0.sign(S, id, from)) { play('fel'); bristRuta(G, (p && from !== 'youth' ? value(p) : 0) - S.cash); return; }
      play('buy'); G.persist(); G.st8('varvning'); if (S.stats.signed === 1) G.st8('forsta_varvning');
      toast(t('Välkommen till klubben!', 'Welcome to the club!')); rerender(); refresh(G);
      if (p) efterKop(G, p);
    };
    acts.scout = () => openShop(G, 'scout', 'varva');
    acts['ak-oppna'] = () => AKUI.openAkademi(G, { efter: null });
    acts.visa = (el) => { if (el.closest('[data-act=kop]')) return; openPlayer(G, +el.dataset.id, () => openVarva(G, tab), el.dataset.from); };
    const tabs = `<div class="flikar fyra"><button class="${tab === 'lista' ? 'akt' : ''}" data-act="tab" data-t="lista">${t('Transferlistan', 'Transfer list')}</button><button class="${tab === 'lan' ? 'akt' : ''}" data-act="tab" data-t="lan" id="varv-lan">${t('Lån', 'Loans')}</button><button class="${tab === 'kontrakt' ? 'akt' : ''}" data-act="tab" data-t="kontrakt" id="varv-kontrakt">${t('Kontrakt', 'Contracts')}${BUD.prick(S) ? ' •' : ''}</button><button class="${tab === 'akademi' ? 'akt' : ''}" data-act="tab" data-t="akademi">${t('Akademin', 'Academy')}${S.youth.list.length ? ' •' : ''}</button></div>`;
    if (tab === 'lan') return tabs + BUD.lanFlik(G, acts, rerender);            // lån in och ut (s7)
    if (tab === 'kontrakt') return tabs + BUD.kontraktFlik(G, acts, rerender);  // bud på dina spelare och kontrakten (s7)
    // varje rad: namnet med en pil till spelarkortet, ett märke när spelaren är bättre än någon på samma plats i elvan,
    // och «Köp» med bollmyntet på prisknappen (apprapporten u7, m11)
    const card = (p, from) => {
      const price = from === 'youth' ? 0 : value(p), w = svagastIElvan(S, p.pos), battre = w && ovr(p) > w.o;
      return `<div class="rad varvrad ${battre ? 'battre' : ''}"><span class="pos ${p.pos}">${posName(p.pos)}</span><img class="px" src="${portraitUrl({ shirt: 0xd8c8ac, shirt2: 0xfff8ec, shorts: 0xfff8ec, socks: 0xd8c8ac, pattern: 'plain' }, p.look)}" width="32" height="32" data-act="visa" data-id="${p.id}" data-from="${from}"><span class="txt" data-act="visa" data-id="${p.id}" data-from="${from}"><b>${p.gold ? icon('guld', 1) + ' ' : ''}${esc(fullName(p))}&nbsp;<span class="pil">›</span></b><small>${flag(p.nat)} ${t('{a} år', 'age {a}', { a: p.age })} · ${t('potential', 'potential')} ${Math.round(p.pot)} · ${t('lön', 'wage')} ${num(wage(p))}</small>${battre ? `<small class="upp">▲ ${t('bättre än {n} ({o})', 'better than {n} ({o})', { n: esc(shortName(w.p)), o: w.o })}</small>` : ''}</span><span class="ovr ${p.gold ? 'guld' : ''}">${ovr(p)}</span><button class="knapp ${S.cash >= price ? 'gron' : 'av'} liten kopk" data-act="kop" data-id="${p.id}" data-from="${from}">${price ? `<span>${t('Köp', 'Buy')}</span><span>${icon('mynt', 1)}${num(price)}</span>` : t('Gratis', 'Free')}</button></div>`;
    };
    if (tab === 'lista') {
      return tabs + `<p class="liten">${t('Nya spelare varje dag. Din sämsta i elvan har {o}.', 'New players every day. Your weakest starter is rated {o}.', { o: Math.min(...G0.lineupPlayers(S).map(ovr)) })} ${t('▲ = bättre än någon på samma plats i elvan.', '▲ = better than someone in the same position in your XI.')} ${t('Tryck på en spelare för att lägga ett bud under priset.', 'Tap a player to make an offer below the price.')}</p>` +
        (S.transfers.list.length ? S.transfers.list.map((p) => card(p, 'transfers')).join('') : `<p class="tom">${t('Alla är värvade. Nya spelare kommer i morgon.', 'All signed. New players arrive tomorrow.')}</p>`) +
        (!G.scout() ? `<p class="mitt"><button class="knapp gul liten" data-act="scout">${icon('scout')} ${t('Scoutnätverket: 9 spelare och en guldspelare varje dag', 'Scout Network: 9 players and a gold player every day')}</button></p>` : '');
    }
    if (!S.buildings.akademi) return tabs + `<p class="tom">${icon('akademi', 3)}<br>${t('Bygg en ungdomsakademi så kommer en ny talang varje dag – gratis.', 'Build a youth academy and a new talent arrives every day – for free.')}</p>`;
    return tabs + (S.youth.list.length ? S.youth.list.map((p) => card(p, 'youth')).join('') : `<p class="tom">${t('Dagens talang är redan värvad. En ny kommer i morgon.', "Today's talent is signed. A new one arrives tomorrow.")}</p>`) + AKUI.varvaKnapp(S);
  }, { name: 'varva' });
}

// ---------- Bygg ----------
// personalen (s2): namn och vad nivån ger
const PN = { tranare: ['Tränare', 'Coach'], fys: ['Fystränare', 'Fitness coach'], scout: ['Scoutchef', 'Chief scout'] };
function personalEffekt(k, lvl) {
  if (!lvl) return t('Ingen anställd', 'Nobody hired');
  if (k === 'tranare') return t('Träningen ger {p} % mer', 'Training gives {p}% more', { p: G0.tranarPct(lvl) });
  if (k === 'fys') return lvl >= 2 ? t('Konditionen {p} % fortare, skador {n} kortare', 'Fitness {p}% faster, injuries {n} shorter', { p: G0.fysPct(lvl), n: Math.floor(Math.min(5, lvl) / 2) }) : t('Konditionen {p} % fortare', 'Fitness {p}% faster', { p: G0.fysPct(lvl) });
  const n = Math.floor(Math.min(5, lvl) / 2);
  return n ? t('Transferlistan +{b} i betyg, {n} spelare till', 'Transfer list +{b} rating, {n} more players', { b: Math.round(G0.scoutBetyg(lvl)), n }) : t('Transferlistan +{b} i betyg', 'Transfer list +{b} rating', { b: Math.round(G0.scoutBetyg(lvl)) });
}
function personalRad(S, k) {
  const I = G0.personalInfo(S, k);
  const stars = arenaStjarnor({ lvl: I.lvl, top: G0.PERS_TOPP });
  const btn = I.max ? `<span class="liten">${t('Max', 'Max')}</span>` : I.locked ? `<span class="lasrad">${icon('las', 1)} ${esc(divName(I.need))}</span>` : `<button class="knapp ${I.canAfford ? 'gron' : 'av'} liten" id="pe-${k}" data-act="anstall" data-k="${k}">${icon('mynt', 1)} ${num(I.cost)}</button>`;
  const nasta = I.max ? '' : `<small class="upp">${t('Nivå {n}: {e}', 'Level {n}: {e}', { n: I.lvl + 1, e: personalEffekt(k, I.lvl + 1) })} · ${t('lön {w} per match', 'wage {w} per match', { w: num(I.lonNy) })}</small>`;
  return `<div class="rad"><span>${icon(G0.PERSONAL[k].icon)}</span><span class="txt"><b>${t(...PN[k])} ${stars}</b><small>${personalEffekt(k, I.lvl)}${I.lvl ? ' · ' + t('lön {w} per match', 'wage {w} per match', { w: num(I.lon) }) : ''}</small>${nasta}</span>${btn}</div>`;
}
export function openBygg(G, focus = null, tab = 'bygg') {
  const S = G.S;
  sheet(t('Bygg', 'Build'), 'hammare', (acts) => {
    acts.tab = (el) => { tab = el.dataset.t; play('click'); rerender(); };
    acts.anstall = (el) => {
      const k = el.dataset.k;
      if (!G0.anstall(S, k)) { play('fel'); const I = G0.personalInfo(S, k); if (I.locked) toast(t('Kräver {d}', 'Requires {d}', { d: divName(I.need) })); else if (!I.max) bristRuta(G, I.cost - S.cash); return; }
      play('build'); G.persist(); G.st8('personal', { plats: k });
      toast(t('{b} nivå {n}!', '{b} level {n}!', { b: t(...PN[k]), n: G0.personal(S, k) }));
      rerender(); refresh(G);
    };
    acts.bygg = (el) => {
      const k = el.dataset.k;
      if (!G0.build(S, k)) { play('fel'); const I = G0.buildInfo(S, k); if (I.locked) toast(t('Kräver {d}', 'Requires {d}', { d: divName(I.need) })); else if (!I.max) bristRuta(G, I.cost - S.cash); return; }
      play('build'); G.persist(); G.st8('bygge'); if (S.stats.built === 1) G.st8('forsta_bygge');
      if (S.stats.built === 1 || S.buildings[k] >= 3) G.happy('bygge');
      toast(t('{b} nivå {n}!', '{b} level {n}!', { b: t(...BN[k]), n: S.buildings[k] }));
      rerender(); refresh(G);
    };
    const tabs = `<div class="flikar">${[['bygg', t('Anläggningen', 'Facilities')], ['personal', t('Personal', 'Staff')]].map(([k, n]) => `<button class="${tab === k ? 'akt' : ''}" data-act="tab" data-t="${k}" id="byggflik-${k}">${n}</button>`).join('')}</div>`;
    if (tab === 'personal') {
      return tabs + `<p class="liten">${t('Kassa {c} · personalens lön {w} per match', 'Bank {c} · staff wages {w} per match', { c: num(S.cash), w: num(G0.personalLon(S)) })}</p>` +
        G0.PERSONAL_ORDER.map((k) => personalRad(S, k)).join('') +
        `<p class="liten">${t('Personalen får lön efter varje match, som spelarna. Nivå 3–10 kräver en högre serie.', 'Staff are paid after every match, like the players. Levels 3–10 need a higher league.')}</p>`;
    }
    const order = focus ? [focus, ...G0.BUILD_ORDER.filter((k) => k !== focus)] : G0.BUILD_ORDER;
    return tabs + `<p class="liten">${t('Kassa {c} · intäkt {h} per timme · {a} platser', 'Bank {c} · income {h} per hour · {a} seats', { c: num(S.cash), h: num(G0.incomePerHour(S)), a: num(G0.capacity(S)) })}</p>` +
      order.map((k) => {
        const I = G0.buildInfo(S, k);
        const btn = I.max ? `<span class="liten">${t('Max', 'Max')}</span>` : I.locked ? `<span class="lasrad krav">${icon('las', 1)} ${t('Kräver {d}', 'Requires {d}', { d: esc(divName(I.need)) })}</span>` : `<button class="knapp ${I.canAfford ? 'gron' : 'av'} liten" id="by-${k}" data-act="bygg" data-k="${k}">${icon('mynt', 1)} ${num(I.cost)}</button>`;
        const nasta = arenaNasta(S, k, I);
        return `<div class="rad${G0.NYA.includes(k) ? ' arena-ny' : ''}" id="byrad-${k}" style="${focus === k ? 'background:rgba(246,208,80,.4)' : ''}"><span>${icon(G0.BUILDINGS[k].icon)}</span><span class="txt"><b>${t(...BN[k])} ${arenaStjarnor(I)}</b><small>${t(...BD[k])}</small>${nasta ? `<small class="arena-nasta">${nasta}</small>` : ''}</span>${btn}</div>`;
      }).join('');
  }, { name: 'bygg' });
}

// ---------- Tabell ----------
export function openTabell(G, tab = 'tabell') {
  const S = G.S;
  let oppen = S.div;   // under Serier står den egna serien öppen och de andra som korta rader (u8)
  sheet(divName(S.div), 'tabell', (acts) => {
    acts.tab = (el) => { tab = el.dataset.t; play('click'); rerender(); };
    acts.serie = (el) => { oppen = +el.dataset.d === oppen ? S.div : +el.dataset.d; play('click'); rerender(); };
    acts.slut = () => { closeSheet(); seasonEnd(G); };
    acts.spelare = (el) => openPlayer(G, +el.dataset.id, () => openTabell(G, tab));
    // lagkortet (s11): tryck på ett lag i tabellen, under Serier, i Matcher eller Cupen
    acts.lag = (el) => { play('click'); openLagkort(G, el.dataset.id === 'me' ? 'me' : +el.dataset.id, () => openTabell(G, tab)); };
    acts.vc = () => { play('click'); VCUI.openVarldscup(G, () => openTabell(G, tab)); };   // världscupen (s9)
    const tabs = `<div class="flikar fem">${[['tabell', t('Tabell', 'Table')], ['serier', t('Serier', 'Leagues')], ['schema', t('Matcher', 'Fixtures')], ['cup', t('Cupen', 'Cup')], ['hist', t('Historik', 'History')]].map(([k, n]) => `<button class="${tab === k ? 'akt' : ''}" data-act="tab" data-t="${k}">${n}</button>`).join('')}</div>`;
    const name = (id) => esc(G0.teamById(S, id)?.name ?? '?');
    if (tab === 'tabell') {
      const tb = G0.sortedTable(S);
      return tabs + `<table class="tabell"><tr><th>#</th><th style="text-align:left">${t('Lag', 'Team')}</th><th>${t('S', 'P')}</th><th>${t('+/-', 'GD')}</th><th>${t('P', 'Pts')}</th></tr>` +
        tb.map((r, i) => `<tr data-act="lag" data-id="${r.id}" class="${r.id === 'me' ? 'jag' : ''} ${i < 2 ? (S.div > 0 ? 'upp' : 'vc') : ''} ${i === tb.length - 1 && S.div < 4 ? 'ner' : ''}"><td>${i + 1}</td><td class="lag">${name(r.id)}</td><td>${r.p}</td><td>${r.gf - r.ga > 0 ? '+' : ''}${r.gf - r.ga}</td><td><b>${r.pts}</b></td></tr>`).join('') + '</table>' +
        `<p class="liten">${S.div > 0 ? t('Topp 2 går upp till {d}.', 'Top 2 go up to {d}.', { d: divName(S.div - 1) }) : VCUI.tabellText()} ${S.div < 4 ? t('Sist åker ur.', 'Bottom goes down.') : ''}</p>` +
        (G0.nextMatch(S).type === 'seasonEnd' ? `<p><button class="knapp gron" data-act="slut" style="width:100%">${icon('pokal')} ${t('Avsluta säsongen', 'Finish the season')}</button></p>` : '');
    }
    if (tab === 'serier') return tabs + leagueLadder(S, oppen);
    if (tab === 'schema') {
      return tabs + S.fixtures.map((rd, i) => { const f = rd.find((m) => m.h === 'me' || m.a === 'me'); const me = f.h === 'me'; const s = f.s; const res = s ? (me ? s : [s[1], s[0]]) : null; const col = res ? (res[0] > res[1] ? '#4c8a36' : res[0] < res[1] ? '#c23e3a' : '#a87020') : ''; return `<div class="rad" style="${i === S.round ? 'background:rgba(246,208,80,.4)' : ''}"><span class="liten" style="min-width:26px">${i + 1}</span><span class="txt" data-act="lag" data-id="${me ? f.a : f.h}">${me ? t('Hemma', 'Home') : t('Borta', 'Away')} · <u>${name(me ? f.a : f.h)}</u></span><b style="color:${col}">${res ? `${res[0]}–${res[1]}` : ''}</b></div>`; }).join('');
    }
    if (tab === 'cup') {
      const c = S.cup;
      return tabs + `<p>${t('Bycupen: tre matcher till pokalen. Spelas efter omgång 4, 8 och 12.', 'The Village Cup: three games to the trophy. Played after rounds 4, 8 and 12.')}</p>` +
        [t('Kvartsfinal', 'Quarter-final'), t('Semifinal', 'Semi-final'), t('Final', 'Final')].map((n, i) => `<div class="rad"><span>${icon(i === 2 ? 'pokal' : 'boll')}</span><span class="txt"><b>${n}</b><small>${t('Efter omgång {n}', 'After round {n}', { n: G0.CUP_AFTER[i] })}</small></span><b>${c.round > i ? '✓' : !c.alive && c.round === i ? '✕' : ''}</b></div>`).join('') +
        `<p class="mitt">${c.won ? t('Du vann cupen!', 'You won the cup!') : c.alive ? t('Nästa: {l}', 'Next: {l}', { l: `<u data-act="lag" data-id="${c.opp}">${name(c.opp)}</u>` }) : t('Utslagna i år.', 'Knocked out this year.')}</p>` + VCUI.cupFlik(S);
    }
    acts.pokal = () => openPokal(G);
    return tabs + `<p><button class="knapp" data-act="pokal" id="hist-pokal" style="width:100%">${icon('pokalskap')} ${t('Pokalskåpet', 'Trophy cabinet')}</button></p>` + (S.history.length ? S.history.slice().reverse().map((h) => `<div class="rad"><span class="txt"><b>${t('Säsong {n}', 'Season {n}', { n: h.season })}</b><small>${divName(h.div)}</small></span><b>${ordinal(h.pos)}</b>${h.cup ? icon('pokal') : ''}</div>`).join('') : `<p class="tom">${t('Första säsongen pågår.', 'First season in progress.')}</p>`) +
      `<p class="liten">${t('Vinster {w} · oavgjorda {d} · förluster {l} · mål {gf}–{ga}', 'Wins {w} · draws {d} · losses {l} · goals {gf}–{ga}', { w: S.stats.wins, d: S.stats.draws, l: S.stats.losses, gf: S.stats.gf, ga: S.stats.ga })}</p>`;
  }, { name: 'tabell' });
}

// seriesystemet: vägen från Byserien till Pixelligan, vem som spelar var och landslaget
function leagueLadder(S, oppen = S.div) {
  const land = natName(S.club.nat), left = S.div;
  const unlock = { 3: '6–9', 2: '10' };   // serien → byggnadsnivån den låser upp (sim.levelNeedsDiv)
  const cards = DIVS.map((D, d) => {
    const teams = G0.divTeams(S, d), here = d === S.div, done = d > S.div, locked = d < S.div;
    const status = here ? `<span class="hartag">${icon('stjarna', 1)} ${t('Du är här: {p} plats', 'You are here: {p} place', { p: ordinal(G0.myPos(S)) })}</span>` : locked ? `<span class="lasrad">${icon('las', 1)} ${d < S.bestDiv ? t('Klättra hit', 'Climb here') : t('Här har ni spelat', 'You have played here')}</span>` : `<span class="klarad">✓ ${t('Klarad', 'Done')}</span>`;
    const pil = d < 4 ? `<div class="sk-pil">▲ ${t('topp 2 upp', 'top 2 up')} · ▼ ${t('sist ner', 'bottom down')}</div>` : '';
    // de andra serierna: en kort rad som går att trycka upp
    if (d !== oppen) return `<button class="serierad ${here ? 'har' : ''} ${done ? 'under' : ''}" data-act="serie" data-d="${d}">${icon(d === 0 ? 'pokal' : 'tabell', 1)}<b>${divName(d)}</b><small>${t('nivå {n}', 'level {n}', { n: 5 - d })}${d > 0 ? ' · +' + num(DIVS[d].promo) : ''}</small>${status}</button>${pil}`;
    const nm = here ? G0.nextMatch(S) : null, opp = nm && nm.type !== 'seasonEnd' ? G0.teamById(S, nm.opp) : null;
    const oppPos = opp ? G0.sortedTable(S).findIndex((r) => r.id === opp.id) + 1 : 0;
    return `<div class="seriekort ${here ? 'har' : ''} ${locked ? 'over' : ''} ${done ? 'under' : ''}" ${here ? '' : `data-act="serie" data-d="${d}"`}>
      <div class="sk-huvud">${icon(d === 0 ? 'pokal' : 'tabell')}<span class="txt"><b>${divName(d)}</b><small>${t('Nivå {n} av 5', 'Level {n} of 5', { n: 5 - d })}</small></span>${status}</div>
      ${opp ? `<small data-act="lag" data-id="${opp.id}"><b>${nm.home ? t('Nästa match: hemma mot {l} ({p})', 'Next match: home vs {l} ({p})', { l: esc(opp.name), p: ordinal(oppPos) }) : t('Nästa match: borta mot {l} ({p})', 'Next match: away at {l} ({p})', { l: esc(opp.name), p: ordinal(oppPos) })}</b></small>` : ''}
      <div class="sk-lag">${teams.map((tm) => `<span title="${esc(tm.name)}" class="${tm.id === 'me' ? 'jag' : ''}" data-act="lag" data-id="${tm.id}">${crest(tm.kit, tm.crest, 2)}</span>`).join('')}</div>
      <small>${t('Lagens styrka ca {s} · biljett {b} · seger {v}', 'Team strength ~{s} · ticket {b} · win {v}', { s: G0.serieStyrka(S, d), b: num(D.ticket), v: num(D.prize) })}</small>
      <small>${t('{p} % av spelarna kommer från {land}', '{p}% of the players are from {land}', { p: Math.round(HOME_SHARE[d] * 100), land })}</small>
      ${d > 0 ? `<small>${t('Topp 2 går upp till {u} och får {b} i belöning.', 'Top 2 go up to {u} and get {b} as a reward.', { u: divName(d - 1), b: num(DIVS[d].promo) })}${d < 4 ? ' ' + t('Sist åker ur.', 'Bottom goes down.') : ''}</small>` : `<small>${t('Seriesegern är spelets största pokal.', 'The title is the biggest trophy in the game.')} ${t('Topp 2 spelar Världscupen.', 'The top 2 play the World Cup.')} ${t('Sist åker ur.', 'Bottom goes down.')}</small>`}
      ${unlock[d] ? `<small>${icon('hammare', 1)} ${t('Låser upp byggnadernas nivå {n}', 'Unlocks building level {n}', { n: unlock[d] })}</small>` : ''}
      ${d === 2 ? `<small>${icon('tribun', 1)} ${t('Låser upp fyra nya byggnader', 'Unlocks four new buildings')}</small>` : d < 2 ? `<small>${icon('tribun', 1)} ${t('Låser upp de nya byggnadernas nivå {n}', 'Unlocks levels {n} of the new buildings', { n: d === 1 ? '3–7' : '8–10' })}</small>` : ''}
      ${!here ? `<small class="mitt">${t('Tryck för att stänga', 'Tap to close')}</small>` : ''}
    </div>${pil}`;
  }).join('');
  const line = CALLUP[S.club.nat];
  const called = S.squad.filter((p) => ovr(p) >= (CALLUP[p.nat] ?? 99));
  const near = G0.nearCallup(S, 3);
  const nextBreak = BREAK_AFTER.find((r) => r > S.round);
  // landslaget visas fullt först när någon är uttagen eller inom 10 från gränsen (m12); dessförinnan en kort rad
  const nara = called.length || near.some((x) => x.line - x.o <= 10);
  const bast = S.squad.slice().sort((a, b) => ovr(b) - ovr(a))[0];
  const landslag = nara
    ? `<div class="panel" style="margin-top:8px"><div class="sk-huvud">${flag(S.club.nat, true)}<span class="txt"><b>${t('Landslaget', 'National team')}</b><small>${t('{land} tar ut spelare med betyg {g} eller mer.', '{land} calls up players rated {g} or more.', { land, g: line })}</small></span></div>
      <p class="liten">${t('Landslagsuppehåll efter omgång {a} och {b}. Utländska spelare tas ut av sina egna landslag. Uttagna spelare ger klubben pengar och supportrar, men kommer hem lite trötta.', 'International breaks after rounds {a} and {b}. Foreign players are called up by their own national teams. Called-up players earn the club money and fans, but come back a little tired.', { a: BREAK_AFTER[0], b: BREAK_AFTER[1] })}${nextBreak ? ' ' + t('Nästa: efter omgång {n}.', 'Next: after round {n}.', { n: nextBreak }) : ''}</p>
      ${called.length ? `<p><b>${t('Uttagna:', 'Called up:')}</b></p>` + called.map((p) => `<div class="rad" data-act="spelare" data-id="${p.id}">${flag(p.nat)}<span class="txt"><b>${esc(fullName(p))}</b><small>${t('{n} landskamper', '{n} caps', { n: p.caps || 0 })}</small></span><span class="ovr">${ovr(p)}</span></div>`).join('') : `<p class="tom">${t('Ingen i truppen är uttagen än.', 'Nobody in the squad is called up yet.')}</p>`}
      ${near.length ? `<p><b>${t('Närmast:', 'Closest:')}</b></p>` + near.map((x) => `<div class="rad" data-act="spelare" data-id="${x.p.id}">${flag(x.p.nat)}<span class="txt"><b>${esc(fullName(x.p))}</b><small>${t('{o} av {g} till {land}', '{o} of {g} for {land}', { o: x.o, g: x.line, land: natName(x.p.nat) })}</small></span><span class="bar" style="width:70px"><i style="width:${Math.round(100 * x.o / x.line)}%"></i></span></div>`).join('') : ''}
    </div>`
    : `<div class="serierad landrad">${flag(S.club.nat, true)}<span class="txt"><b>${t('Landslaget', 'National team')}</b><small>${t('{land} tar ut spelare med betyg {g}. Din bästa har {o}. Träna och värva, så blir någon uttagen.', '{land} calls up players rated {g}. Your best is rated {o}. Train and sign players, and someone will be called up.', { land, g: line, o: bast ? ovr(bast) : 0 })}</small></span></div>`;
  return `<p class="mitt"><b>${left ? t('{n} uppflyttningar kvar till Pixelligan', '{n} promotions to go to the Pixel League', { n: left }) : t('Ni spelar i Pixelligan!', 'You play in the Pixel League!')}</b><br><small class="liten">${t('Högst hittills: {d}', 'Highest so far: {d}', { d: divName(S.bestDiv) })} · ${t('Tryck på en serie för att se mer.', 'Tap a league to see more.')}</small></p>` + cards + landslag;
}

// ---------- Butik ----------
// ett pris från StoreKit som tal ("$3.99", "39,00 kr", "3,99 €", "1.290 Ft") → [tal, decimaltecken, antal decimaler]
function prisTal(s) {
  const m = String(s || '').match(/\d[\d\s.,'’\u00a0\u202f]*/); if (!m) return null;
  const raw = m[0].replace(/[\s'’\u00a0\u202f]/g, '').replace(/[.,]$/, '');
  const d = raw.match(/[.,](\d{1,2})$/);
  const sep = d ? raw[raw.length - d[1].length - 1] : '', dec = d ? d[1].length : 0;
  const n = parseFloat(d ? raw.slice(0, -d[0].length).replace(/[.,]/g, '') + '.' + d[1] : raw.replace(/[.,]/g, ''));
  return Number.isFinite(n) ? { n, sep, dec, m: m[0].trim() } : null;
}
// «Spara X» på Allt: vad de tre köpen kostar var för sig minus Allt, i samma valuta som App Store visar (p6)
export function sparaPa(pris = priceText) {
  const a = prisTal(pris('allt')), dela = ['starter', 'coach', 'scout'].map((k) => prisTal(pris(k)));
  if (!a || dela.some((x) => !x)) return '';
  const diff = dela.reduce((s, x) => s + x.n, 0) - a.n;
  if (!(diff > 0)) return '';
  const txt = a.dec ? diff.toFixed(a.dec).replace('.', a.sep || '.') : String(Math.round(diff));
  return String(pris('allt')).replace(a.m, txt + (/\s$/.test(a.m) ? ' ' : ''));
}
const decimal = (x) => { try { return x.toLocaleString(window.sprakLokal?.() || 'en-US'); } catch { return String(x); } };
// vad en kassa räcker till just nu: antal utbyggnader som går att göra i Bygg, billigast först (p6)
function kassaRacker(S, cash) {
  const steps = [];
  for (const b of G0.BUILD_ORDER) {
    const lv = S.buildings[b] || 0;
    for (let l = lv + 1; l <= G0.maxLevel(b); l++) {
      if (G0.needDiv(b, l) < G0.hogst(S)) break;   // nivån kräver en högre serie
      const c = G0.BUILDINGS[b].cost[l - 1];
      if (!(c > 0)) break;
      steps.push(c);
    }
  }
  // personalen står också under Bygg (s2)
  for (const k of G0.PERSONAL_ORDER) for (let l = G0.personal(S, k) + 1; l <= G0.PERS_TOPP && G0.personalNeedsDiv(l) >= G0.hogst(S); l++) steps.push(G0.PERSONAL[k].cost[l - 1]);
  steps.sort((a, b) => a - b);
  let n = 0, s = 0; for (const c of steps) { if (s + c > cash) break; s += c; n++; }
  return { n, all: steps.length > 0 && n === steps.length };
}
export function openShop(G, focus = null, from = 'annat', kassorForst = false) {
  try { window.stats8?.butik(from); } catch { /* ingen statistik */ }   // butik_oppnad + plats (stats8 v2, klubb-agenten p1)
  let timer = 0;
  sheet(t('Butik', 'Shop'), 'butik', (acts) => {
    acts.kop = async (el) => {
      const k = el.dataset.k;
      const r = await buy(k);
      if (r === 'ok') { play('buy'); G.S._scout = owns('scout'); G.persist(); toast(t('Tack! {p} är ditt.', 'Thanks! {p} is yours.', { p: t(...PRODUCTS[k].name) })); rerender(); refresh(G); }
      else if (r === 'web') toast(t('Köp finns i appen', 'Purchases are in the app'));
      else if (r === 'error') { play('fel'); toast(t('Köpet gick inte igenom', 'The purchase did not go through')); }
    };
    acts.aterstall = async () => { const n = await restore(); toast(n === 'web' ? t('Köp finns i appen', 'Purchases are in the app') : n === 'error' ? t('Kunde inte återställa', 'Could not restore') : t('{n} köp återställda', '{n} purchases restored', { n })); rerender(); };
    const erbj = offerActive(), upp = UPP.uppAktiv();
    clearInterval(timer); if (erbj || upp) timer = setInterval(() => { if (!sheetOpen('butik')) return clearInterval(timer); const el = $('#erbj-tid'); if (el) el.textContent = fmtLeft(offerLeft()); const u = $('#upp-tid'); if (u) u.textContent = fmtLeft(UPP.uppKvar()); }, 1000);
    const row = (k) => {
      const P = PRODUCTS[k], own = P.once && owns(k);
      // Allt: vad den sparar mot de tre köpen var för sig. Startpaketet: «Bäst för nya klubbar», eftersom ingen har köpt
      // något än (p6), och «+5 000 just nu» medan erbjudandet gäller (u10). Kassorna: vad de räcker till i Bygg.
      const spara = k === 'allt' ? sparaPa() : '';
      const badge = upp && (k === 'allt' || k === 'coach') && !own ? `<small class="bricka rod">${t('+{n} just nu', '+{n} right now', { n: num(UPP.UPP_BONUS) })}</small>` : k === 'allt' ? `<small class="bricka guld">${spara ? t('Spara {p}', 'Save {p}', { p: esc(spara) }) : t('Bästa köp', 'Best value')}</small>` : k === 'starter' ? (erbj ? `<small class="bricka rod">${t('+{n} just nu', '+{n} right now', { n: num(5000) })}</small>` : `<small class="bricka gron">${t('Bäst för nya klubbar', 'Best for new clubs')}</small>`) : '';
      let racker = '';
      // kassorna växer med serien (p7): beloppet för klubbens serie och vad det blir högre upp
      const belopp = kassaBelopp(k, G.S), mul = kassaMul(G.S?.div ?? 4);
      const desc = P.cash && !P.once ? `${t('{n} i kassan', '{n} in the bank', { n: `<span class="hel">${num(belopp)}</span>` })}</small><small class="vaxer">${mul > 1 ? t('×{m} i {d} · växer med serien', '×{m} in {d} · grows with your league', { m: decimal(mul), d: esc(divName(G.S.div)) }) : t('Växer med serien, upp till ×6', 'Grows with your league, up to ×6')}` : t(...P.desc);
      if (P.cash && !P.once) { const r = kassaRacker(G.S, belopp); racker = r.all ? t('Räcker till allt som går att bygga just nu', 'Enough for everything you can build right now') : r.n ? t('Räcker till {n} utbyggnader i Bygg just nu', 'Enough for {n} upgrades in Build right now', { n: r.n }) : ''; }
      return `<div class="rad" id="bu-${k}" style="${focus === k ? 'background:rgba(246,208,80,.45)' : ''}${k === 'allt' ? ';padding:10px 4px' : ''}"><span>${icon(P.icon, k === 'allt' ? 3 : 2)}</span><span class="txt"><b>${t(...P.name)} ${badge}</b><small>${desc}</small>${racker ? `<small class="upp">= ${racker}</small>` : ''}</span>${own ? `<b style="color:#4c8a36">✓ ${t('Ditt', 'Owned')}</b>` : `<button class="knapp gron liten" data-act="kop" data-k="${k}">${esc(priceText(k))}</button>`}</div>`;
    };
    // kassorna först när butiken öppnas från bollmynten eller från «Kassan räcker inte» (p2, p4)
    const kas = ['kassa1', 'kassa2', 'kassa3'], ord = kassorForst ? [...kas, ...ORDER.filter((k) => !kas.includes(k))] : ORDER;
    // erbjudandet har en egen köpknapp med priset, och siffrorna bryts aldrig mitt i (u10)
    // erbjudandet vid uppflyttning (p5): Proffstränaren och Allt med 10 000 extra i 48 timmar, samma pris
    const uk = upp ? UPP.uppKop() : [];
    const uppPanel = upp ? `<div class="panel mork erbj uppe" id="upp-erbj"><span>${icon('pokal', 2)}</span><span class="txt"><b>${t('Uppflyttningserbjudande: +{n} i kassan', 'Promotion offer: +{n} in the bank', { n: `<span class="hel">${num(UPP.UPP_BONUS)}</span>` })}</b><small>${t('Grattis till {d}! Köp Proffstränaren eller Allt så följer {n} extra med. Samma pris.', 'Congratulations on {d}! Buy the Pro Coach or Everything and get {n} extra. Same price.', { d: esc(divName(UPP.uppDiv() ?? G.S.div)), n: `<span class="hel">${num(UPP.UPP_BONUS)}</span>` })}</small><small>${t('Gäller i', 'Ends in')} <span id="upp-tid">${fmtLeft(UPP.uppKvar())}</span></small>
      <span class="uppknappar">${uk.map((k) => `<button class="knapp gron liten" data-act="kop" data-k="${k}" id="upp-kop-${k}">${t(...PRODUCTS[k].name)} · ${esc(priceText(k))}</button>`).join('')}</span></span></div>` : '';
    return uppPanel + (erbj ? `<div class="panel mork erbj"><span>${icon('stjarna', 2)}</span><span class="txt"><b>${t('Erbjudande: Startpaketet + {n} extra', 'Offer: Starter Pack + {n} extra', { n: `<span class="hel">${num(5000)}</span>` })}</b><small>${t('{n} i kassan och stjärnan Zlatko Kvarn', '{n} in the bank and the star Zlatko Kvarn', { n: `<span class="hel">${num(20000)}</span>` })}</small><small>${t('Gäller i', 'Ends in')} <span id="erbj-tid">${fmtLeft(offerLeft())}</span></small></span><button class="knapp gron" data-act="kop" data-k="starter" id="erbj-kop">${esc(priceText('starter'))}</button></div>` : '') +
      ord.filter((k) => sold(k)).map(row).join('') + KN.butikDel(G, acts, focus) +
      `<p class="mitt"><button class="knapp liten" data-act="aterstall">${t('Återställ köp', 'Restore purchases')}</button></p><p class="liten mitt">${t('Engångsköp och kassor – inga prenumerationer. Köpen följer ditt Apple-konto.', 'One-time purchases and purses – no subscriptions. Purchases follow your Apple account.')}</p>`;
  }, { name: 'butik', onClose: () => clearInterval(timer) });
  if (focus && !kassorForst) requestAnimationFrame(() => $('#bu-' + focus)?.scrollIntoView?.({ block: 'nearest' }));
}

// ---------- Dagens gåva ----------
export function openGava(G) {
  const S = G.S;
  sheet(t('Dagens gåva', "Today's gift"), 'gava', (acts) => {
    acts.ta = () => {
      const p = claim(S); if (!p) return;
      MAL.handelse(S, 'gava');
      play('gift'); G.persist(); G.st8('gava');
      toast(t('+{n} till kassan', '+{n} to the bank', { n: num(p.kr) }) + (p.fans ? ' · ' + t('+{n} supportrar', '+{n} fans', { n: p.fans }) : '') + (p.rest ? ' · ' + t('laget utvilat', 'team rested') : ''));
      rerender(); refresh(G);
    };
    const pv = preview(Date.now(), S.div), ready = giftReady(), ix = gv.ix % 7, sn = streakNow();
    // «Första gåvan!» före den första, annars hur många gåvor som hämtats (bonusen växer med dem)
    const svit = sn === 0 && !gv.last ? t('Första gåvan!', 'Your first gift!') : t('Hämtade gåvor: {n}', 'Gifts collected: {n}', { n: sn });
    // korten i ett eget rutnät ovanför knappen (apprapporten u2): dagens med guldram, de tagna bleka med bock.
    // Efter dagens gåva är kortet före ix det som togs i dag.
    return `<p class="mitt">🔥 ${svit} ${pv.bonus && ready ? `· +${Math.round(pv.bonus * 100)} %` : ''}</p>
      <div class="dagskort">${CARDS.map((c, i) => { const now = ready && i === ix; const taken = i < ix && (ix > 0); return `<div class="kort ${now ? 'akt' : ''} ${taken ? 'tagen' : ''} ${i === 6 ? 'sjua' : ''}"><b>${t('Dag {n}', 'Day {n}', { n: i + 1 })}</b>${icon(c.kind === 'mystery' ? 'gava' : c.kind === 'big' ? 'pokal' : 'mynt')}<small>${c.kind === 'mystery' ? '?' : num(c.kr * ([6, 4, 2.6, 1.6, 1][S.div]))}</small></div>`; }).join('')}</div>
      <div class="gava-ta">${ready ? `<button class="knapp gron" id="gava-ta" data-act="ta" style="width:100%;min-height:56px">${icon('gava')} ${t('Ta emot {n}', 'Collect {n}', { n: num(pv.kr) })}</button>` : `<span class="tom" style="display:block">${t('Kom tillbaka i morgon för nästa gåva!', 'Come back tomorrow for the next gift!')}</span>`}</div>
      <p class="liten">${t('Bonusen växer med varje gåva. Missar du en dag väntar den på dig.', 'The bonus grows with every gift. Miss a day and it waits for you.')}</p>`;
  }, { name: 'gava' });
}

// ---------- Inställningar ----------
export function openSettings(G) {
  sheet(t('Meny', 'Menu'), 'kugghjul', (acts) => {
    acts.ljud = () => { setMuted(!isMuted()); rerender(); };
    acts.musik = () => { setMusicOff(!isMusicOff()); if (!isMusicOff()) music('meny'); rerender(); };
    acts.notis = () => { setNotis(!notisOn()); rerender(); };
    acts.ogon = () => { Ogon.setOgon(!Ogon.ogonPa()); rerender(); };
    acts.sprak = (el) => setLang(el.value || el.dataset.l);
    acts.guide = () => { closeSheet(); guide.restart(G); };
    acts.drakt = () => openKitEditor(G);
    acts.dela = () => { G.st8('dela'); window.flerspel8?.dela({ id: APP_STORE_ID, text: t('Spela Pixel FC med mig – bygg en fotbollsklubb och se varje match!', 'Play Pixel FC with me – build a football club and watch every match!') }).then((r) => r === 'kopierad' && toast(t('Länken är kopierad', 'Link copied'))); };
    acts.betyg = () => { if (APP_STORE_ID) window.open(`https://apps.apple.com/app/id${APP_STORE_ID}?action=write-review`, '_blank'); };
    acts.butik = () => openShop(G, null, 'meny');
    acts.fler = () => openFler(G);
    acts.kompis = () => openKompisar(G);
    acts.integritet = () => window.open('https://8bitcat.github.io/pixel-fc/privacy.html', '_blank');
    acts.omstart = () => {
      sheet(t('Börja om?', 'Start over?'), 'stopp', (a2) => {
        a2.ja = () => { localStorage.removeItem('pixelfc.save'); localStorage.removeItem('pixelfc.guide'); location.reload(); };
        a2.nej = () => openSettings(G);
        return `<p>${t('Klubben, laget och arenan försvinner. Köp och dagens gåva finns kvar.', 'The club, team and stadium will be gone. Purchases and the daily gift stay.')}</p><p class="grid2"><button class="knapp" data-act="nej">${t('Nej', 'No')}</button><button class="knapp rod" data-act="ja">${t('Börja om', 'Start over')}</button></p>`;
      }, { name: 'omstart' });
    };
    const onoff = (on) => (on ? t('På', 'On') : t('Av', 'Off'));
    return `<div class="rad"><span>${icon('ljud')}</span><span class="txt"><b>${t('Ljud', 'Sound')}</b></span><button class="knapp liten ${isMuted() ? '' : 'gron'}" data-act="ljud">${onoff(!isMuted())}</button></div>
      <div class="rad"><span>${icon('musik')}</span><span class="txt"><b>${t('Bakgrundsljud', 'Background sound')}</b><small>${t('Ett lag som tränar på stadion', 'A team training at the stadium')}</small></span><button class="knapp liten ${isMusicOff() ? '' : 'gron'}" data-act="musik">${onoff(!isMusicOff())}</button></div>
      <div class="rad"><span>${icon('notis')}</span><span class="txt"><b>${t('Notiser', 'Notifications')}</b><small>${t('Utvilat lag, full kassa, dagens gåva', 'Team rested, safe full, daily gift')}</small></span><button class="knapp liten ${notisOn() ? 'gron' : ''}" data-act="notis">${onoff(notisOn())}</button></div>
      <div class="rad"><span>${icon('boll')}</span><span class="txt"><b>${t('Avgörande ögonblick', 'Decisive moments')}</b><small>${t('Straff, frispark och friläge: du väljer själv', 'Penalties, free kicks and one-on-ones: you choose')}</small></span><button class="knapp liten ${Ogon.ogonPa() ? 'gron' : ''}" data-act="ogon">${onoff(Ogon.ogonPa())}</button></div>
      <div class="rad"><span>${icon('sprak')}</span><span class="txt"><b>${t('Språk', 'Language')}</b></span><select data-act="sprak" onchange="this.click()" style="font:inherit;font-size:15px;padding:6px;background:#fff8ec;color:#4a2c1e;border:3px solid #7c4a2a">${SPRAK.map((s) => `<option value="${s.id}" ${s.id === LANG ? 'selected' : ''}>${s.namn}</option>`).join('')}</select></div>
      <div class="grid2" style="margin-top:6px">
        <button class="knapp gron" data-act="kompis" style="grid-column:1/-1">${icon('kompis')} ${t('Kompisar: vänmatch och kompisliga', 'Friends: friendlies and friends league')}</button>
        <button class="knapp" data-act="drakt">${icon('troja')} ${t('Dräkt och märke', 'Kit and badge')}</button>
        <button class="knapp" data-act="guide">${icon('visselpipa')} ${t('Guiden', 'Tutorial')}</button>
        <button class="knapp" data-act="butik">${icon('butik')} ${t('Butik', 'Shop')}</button>
        <button class="knapp" data-act="dela">${icon('dela')} ${t('Dela', 'Share')}</button>
        <button class="knapp" data-act="fler">${icon('fler')} ${t('Fler spel', 'More games')}</button>
        ${APP_STORE_ID ? `<button class="knapp" data-act="betyg">${icon('stjarna')} ${t('Betygsätt', 'Rate')}</button>` : ''}
        <button class="knapp" data-act="integritet">${icon('skold')} ${t('Integritet', 'Privacy')}</button>
      </div>
      <p><button class="knapp rod liten" data-act="omstart" style="width:100%">${t('Börja om med en ny klubb', 'Start over with a new club')}</button></p>
      <p class="liten mitt">Pixel FC ${VERSION} · 8bitcat</p>`;
  }, { name: 'inst' });
  const sel = document.querySelector('#ark select[data-act=sprak]');
  sel?.addEventListener('change', () => setLang(sel.value));
}

// ---------- Fler spel ----------
// reserven utan nät (som Toy Tycoon): 8bitcats spel i App Store, utan ikoner; App Stores lista ersätter den när den kommit
const FLER = [
  ['6846571408', 'Toy Tycoon', 'Toy Tycoon'], ['6846420014', 'Farm Dreams: Cozy Co-op', 'Farm Dreams: Cozy Co-op'],
  ['6818844405', 'Pixelcity: Familj & husdjur', 'Pixelcity: Life Sim'], ['6839119728', 'Mobilfabriken: Tycoon', 'Smartphone Empire: Tycoon'],
  ['6843474604', 'Moon Dust Inc', 'Moon Dust Inc'], ['6840295031', 'Imperium: Lagar & Nationer', 'Imperium: Laws & Nations'],
  ['6845551031', 'Survive the Sea', 'Survive the Sea'], ['6844266864', 'Add & Conquer', 'Add & Conquer'],
];
const reservFler = () => FLER.map(([id, sv, en]) => ({ id, namn: LANG === 'sv' ? sv : en, ikon: null, url: `https://apps.apple.com/app/id${id}?pt=129555837&ct=pixel-fc-flerspel&mt=8` }));
export function openFler(G) {
  let apps = null;
  const s = sheet(t('Fler spel från 8bitcat', 'More games from 8bitcat'), 'fler', (acts) => {
    acts.app = (el) => { G.st8('flerspel_tryck'); window.open(el.dataset.u, '_blank'); };
    if (!apps) return `<p class="tom">${t('Hämtar…', 'Loading…')}</p>`;
    if (!apps.length) return `<p class="tom">${t('Ingen kontakt just nu. Försök igen senare.', 'No connection right now. Try again later.')}</p>`;
    return apps.map((a) => `<div class="rad" data-act="app" data-u="${esc(a.url?.replace(/ct=[^&]*/, 'ct=pixel-fc-flerspel') || `https://apps.apple.com/app/id${a.id}?pt=129555837&ct=pixel-fc-flerspel&mt=8`)}">${a.ikon ? `<img src="${esc(a.ikon)}" width="48" height="48" style="border-radius:10px;image-rendering:auto">` : `<span>${icon('fler', 2)}</span>`}<span class="txt"><b>${esc(a.namn)}</b><small>${esc(a.genre || '')}</small></span><span class="knapp liten gron">${t('Visa', 'View')}</span></div>`).join('');
  }, { name: 'fler' });
  G.st8('flerspel_oppnad');
  window.flerspel8?.hamta({ app: 'pixel-fc', bundle: BUNDLE, reserv: reservFler() }).then((a) => { apps = a || []; if (sheetOpen('fler')) rerender(); }).catch(() => { apps = []; if (sheetOpen('fler')) rerender(); });
  return s;
}

// ---------- välkommen tillbaka ----------
export function welcomeBack(G) {
  const S = G.S;
  sheet(t('Välkommen tillbaka!', 'Welcome back!'), 'kassa', (acts) => {
    acts.ta = () => { closeSheet(); collect(G); };
    return `<div class="belon"><p>${t('Kiosken och sponsorerna har tjänat pengar medan du var borta.', 'The kiosk and sponsors earned money while you were away.')}</p><p class="stor">${icon('mynt', 3)} ${num(Math.floor(S.pending))}</p>
      <button class="knapp gron" data-act="ta" style="width:100%;min-height:56px">${t('Ta emot', 'Collect')}</button></div>`;
  }, { name: 'valkommen' });
}

// ---------- matchen ----------
const lastWord = { t: 0, clr: 0 };
const hx = (c) => '#' + ((c ?? 0x888888) >>> 0).toString(16).padStart(6, '0').slice(-6);
// en liten tröja i lagets två färger (resultatrutan och matchtexterna)
const trojf = (kit) => `<i class="trojf" style="--a:${hx(kit?.shirt)};--b:${hx(kit?.shirt2 ?? kit?.shirt)}"></i>`;
// matchens fart sparas, så att den som alltid kör ×4 slipper trycka varje match (m13)
const FART = 'pixelfc.fart';
const sparadFart = () => { try { const v = +localStorage.getItem(FART); return [1, 2, 4].includes(v) ? v : 1; } catch { return 1; } };
const fartHtml = (v) => `${icon('snabb', 1)}<span class="fartval">${[1, 2, 4].map((x) => `<i class="${x === v ? 'akt' : ''}">×${x}</i>`).join('')}</span>`;
export function mountMatch(G) {
  const { M, V } = G.match;
  closeSheet();
  const meta = M.meta;
  const root = ui();
  const home = meta.home;
  // kompismatchen (vänmatch eller kompisligan, ui/kompisar.js): lag 0 står först, och K.mig är spelarens eget lag
  // (−1 = någon annans match). Taktik och byten bara i vänmatchen; ligamatchen är redan spelad på servern.
  const K = G.match.kompis;
  // dräkterna som matchen faktiskt visar (bortalaget byter när färgerna liknar varandra)
  G.match.kits = M.kits || V?.kits || [M.teams[0].kit, MV.awayKit ? MV.awayKit(M.teams[0].kit, M.teams[1].kit) : M.teams[1].kit];
  // resultatrutan i lagens färger, och ditt lag med klubbmärket och guld (u4, m4)
  const rad = (mine, b) => `<span class="lag ${mine ? 'egen' : ''} ${b ? 'b' : ''}" ${mine ? 'id="m-min-lag"' : typeof meta.opp === 'number' ? 'data-m="lag"' : ''}>${trojf(G.match.kits[mine ? 0 : 1])}${mine ? crest(G.S.club.kit, G.S.club.crest, 1) : ''}<span class="lagn">${esc(mine ? G.S.club.name : meta.oppName)}</span></span>`;
  const radK = (ix) => `<span class="lag ${K.mig === ix ? 'egen' : ''} ${ix ? 'b' : ''}" ${K.mig === ix ? 'id="m-min-lag"' : ''}>${trojf(G.match.kits[ix])}${crest(K.kit[ix], K.crest[ix], 1)}<span class="lagn">${esc(K.namn[ix])}</span></span>`;
  if (V) V.speed = sparadFart();
  Ogon.koppla(G);   // avgörande ögonblick: straff, frispark och friläge väljer spelaren själv (s4)
  root.innerHTML = `
  <div id="mhud">
    <div class="tavla">${K ? radK(0) : rad(home, false)}<span class="res" id="m-res0">0</span><span class="min" id="m-min">1'</span>
      ${K ? radK(1) : rad(!home, true)}<span class="res" id="m-res1">0</span></div>
  </div>
  <div id="kommentar">${K ? esc(K.rubrik || '') + ' ' : meta.type === 'vc' ? t('Världscupen!', 'The World Cup!') + ' ' : meta.type === 'cup' ? t('Cupmatch!', 'Cup match!') + ' ' : ''}${t('Avspark!', 'Kick-off!')}</div>
  <div id="mbott">
    ${K && !K.interaktiv ? '' : `<button class="knapp" id="m-taktik" data-m="taktik">${icon('visselpipa', 1)} ${t('Taktik', 'Tactics')}</button>`}
    <button class="knapp" id="m-fart" data-m="fart" aria-label="${t('Fart', 'Speed')}">${fartHtml(V?.speed || 1)}</button>
    <button class="knapp" id="m-slut" data-m="slut">${t('Till slut', 'Skip')} ▶▶</button>
  </div>`;
  // kommentaren ligger alltid ovanför knapparna, även när en knapp får två rader (tyska, vietnamesiska)
  const kn = root.querySelector('#m-slut').getBoundingClientRect(); root.querySelector('#kommentar').style.bottom = `max(calc(var(--safe-b) + 64px), ${Math.ceil(window.innerHeight - kn.top + 8)}px)`;
  root.onclick = (e) => {
    const el = e.target.closest('[data-m]'); if (!el) return;
    play('click');
    const V = G.match?.V; if (!V) return;
    // farten visar alla tre lägena med det valda markerat (u4)
    if (el.dataset.m === 'fart') { V.speed = V.speed === 1 ? 2 : V.speed === 2 ? 4 : 1; el.innerHTML = fartHtml(V.speed); try { localStorage.setItem(FART, String(V.speed)); } catch { /* ok */ } }
    if (el.dataset.m === 'taktik') tacticsSheet(G, false);
    if (el.dataset.m === 'lag') { const sp = V.speed; V.speed = 0; openLagkort(G, meta.opp, null, { onClose: () => { if (G.match) G.match.V.speed = sp || 1; } }); }
    if (el.dataset.m === 'slut') {
      // räkna fram resten (samma motor, samma resultat som om man tittat); inga val, datorn tar ögonblicken som förut
      Ogon.stang(G);
      playAll(G.match.M, { onHalf: () => {} });
      V.lastEv = Math.max(0, G.match.M.events.length - 1);
      $('#kommentar').textContent = t('Slutsignal', 'Full time');
    }
  };
  music(null);
  // avspark, och publiken låter mer ju fler platser arenan har (100 platser = svagt sorl, 3 000+ = full arena)
  play('whistle');
  // publiken: inspelad stor arena (Feyenoord, De Kuip) i de högre serierna och på stora arenor, annars en mindre
  // arena (Cambuur, Leeuwarden). Fler platser = starkare publik. Båda är fria inspelningar (CC0) från freesound.org.
  const cap = G0.capacity(G.S), big = G.S.div <= 1 || cap >= 2000;
  G.match.crowd = big ? 'publik_stor' : 'publik_liten';
  loop(G.match.crowd, Math.min(1, 0.5 + cap / 5000));
  for (const f of (K ? [] : meta.fixed) || []) {
    const a = G.S.squad.find((p) => p.id === f.out), b = G.S.squad.find((p) => p.id === f.in);
    if (a && b) toast(t('{a} kan inte spela ({w}). {b} spelar i stället.', '{a} can\'t play ({w}). {b} plays instead.', { a: shortName(a), b: shortName(b), w: (a.ban > 0 ? t('avstängd', 'suspended') : t('skadad', 'injured')) }));
  }
  lastWord.t = 0;
}
function tacticsSheet(G, half) {
  const { M, V } = G.match;
  const S = G.S, me = M.teams[0], K = G.match.kompis;
  const pool = K ? me.bench || [] : S.squad;   // vänmatchen: bänken i klubbens bild, inte sparfilens spelare
  const prevSpeed = V.speed; V.speed = 0;
  let out = -1;
  sheet(half ? t('Halvtid', 'Half-time') : t('Taktik', 'Tactics'), 'visselpipa', (acts) => {
    acts.tac = (el) => { me.tactic = el.dataset.t; if (!K) S.tactic = el.dataset.t; play('click'); rerender(); };
    acts.tk = (el) => { me.tackling = el.dataset.t; if (!K) S.tackling = el.dataset.t; play('click'); rerender(); };
    acts.ut = (el) => { out = +el.dataset.i === out ? -1 : +el.dataset.i; play('click'); rerender(); };
    acts.in = (el) => {
      const np = pool.find((p) => p.id === +el.dataset.id); if (out < 0 || !np) return;
      if (substitute(M, 0, out, np)) { play('place'); toast(t('Byte: {n} in', 'Sub: {n} on', { n: shortName(np) })); out = -1; rerender(); }
    };
    acts.vidare = () => closeSheet();
    const st = M.stats;
    // ett tips i halvtid (m6): vad spelaren kan göra, vem som är tröttast och vad betyget betyder
    let tips = '';
    if (half) {
      const [a, b] = M.score;
      const mine = M.pl.filter((q) => q.team === 0), trott = mine.slice().sort((x, y) => (x.p.fit ?? 1) - (y.p.fit ?? 1))[0];
      const rad1 = a < b ? t('Ligger du under? Prova Anfall och byt in en pigg spelare.', 'Behind? Try Attack and bring on a fresh player.')
        : a > b ? t('Du leder! Försvar gör det svårare för dem att komma ikapp.', 'You are ahead! Defend makes it harder for them to catch up.')
        : st[0].shots < st[1].shots ? t('Oavgjort, men de skjuter mer. Prova Anfall för fler egna skott.', 'Level, but they shoot more. Try Attack for more shots of your own.')
        : t('Oavgjort. Behåll taktiken eller prova Anfall för fler skott.', 'Level. Keep the tactics or try Attack for more shots.');
      const rad2 = trott && (trott.p.fit ?? 1) < 0.75 && M.subsLeft[0] > 0 ? ' ' + t('{n} är tröttast (kortast stapel).', '{n} is the most tired (shortest bar).', { n: esc(shortName(trott.p)) }) : '';
      tips = `<div class="tips">${icon('visselpipa', 1)} <span><b>${rad1}</b>${rad2}<small>${t('Betyget: 6 är en vanlig insats, 7 eller mer är bra.', 'Rating: 6 is an average game, 7 or more is good.')}</small></span></div>`;
    }
    const onPitch = new Set(M.pl.filter((s) => s.team === 0).map((s) => s.p.id));
    const bench = pool.filter((p) => !onPitch.has(p.id) && !(M.subbed || []).includes(p.id) && !me.used?.has(p.id) && !M.off.some((o) => o.p.id === p.id) && !G0.unavailable(p)).sort((a, b) => ovr(b) - ovr(a));
    return tips + (half ? `<p class="mitt stor">${M.score[0]}–${M.score[1]}</p><p class="mitt liten">${t('Skott {a}–{b} · på mål {c}–{d}', 'Shots {a}–{b} · on target {c}–{d}', { a: st[0].shots, b: st[1].shots, c: st[0].onT, d: st[1].onT })}</p><p class="mitt liten">${t('Frisparkar {a}–{b}', 'Fouls {a}–{b}', { a: st[0].fouls, b: st[1].fouls })} · ${KORT('y')} ${st[0].yellows}–${st[1].yellows}${st[0].reds + st[1].reds ? ` · ${KORT('r')} ${st[0].reds}–${st[1].reds}` : ''}</p>` : '') +
      taktikVal(me.tactic, me.tackling) +
      (M.off.some((o) => o.team === 0) ? `<p class="liten fel">${KORT('r')} ${t('Laget spelar med {n} man.', 'The team is down to {n} players.', { n: M.pl.filter((q) => q.team === 0).length })}</p>` : '') +
      `
      <p><b>${t('Byten kvar: {n}', 'Subs left: {n}', { n: M.subsLeft[0] })}</b> <span class="liten">${out < 0 ? t('Tryck på en spelare som ska ut.', 'Tap a player to take off.') : t('Välj vem som ska in.', 'Choose who comes on.')}</span></p>` +
      kolHuvud(t('På planen', 'On the pitch')) + M.pl.filter((s) => s.team === 0).map((s) => `<div class="rad" data-act="ut" data-i="${s.i}" style="${out === s.i ? 'background:rgba(246,208,80,.5)' : ''}"><span class="pos ${s.slot.pos}">${posName(s.slot.pos)}</span><span class="txt"><b>${esc(shortName(s.p))}</b></span>${fitBar(s.p.fit)}<span class="ovr">${Math.round(s.rating * 10) / 10}</span></div>`).join('') +
      (out >= 0 && M.subsLeft[0] > 0 ? (() => { const sp = M.pl.find((q) => q.team === 0 && q.i === out)?.slot.pos; return `<p><b>${t('Bänken', 'Bench')}</b></p>` + bench.sort((a, b) => ovrAt(b, sp) - ovrAt(a, sp)).map((p) => `<div class="rad" data-act="in" data-id="${p.id}"><span class="pos ${p.pos}">${posName(p.pos)}</span><span class="txt"><b>${flag(p.nat)} ${esc(shortName(p))}</b>${p.pos !== sp ? `<small class="fel">⚠ ${t('som {b}: −{d} %', 'as {b}: −{d}%', { b: posLong(sp), d: Math.round((1 - posFit(p.pos, sp)) * 100) })}</small>` : ''}</span>${fitBar(p.fit ?? 1)}<span class="ovr ${p.pos !== sp ? 'rod' : ''}">${ovrAt(p, sp)}</span></div>`).join(''); })() : '') +
      `<p><button class="knapp gron" data-act="vidare" style="width:100%;min-height:52px">${icon('spela')} ${half ? t('Andra halvlek', 'Second half') : t('Fortsätt', 'Continue')}</button></p>`;
  }, { name: 'taktik', onClose: () => { if (G.match) { G.match.V.speed = prevSpeed || 1; if (half) M.pauseHalf = false; } } });
}
export function matchTick(G) {
  const { M } = G.match;
  const meta = M.meta, home = meta.home;
  const s = home ? M.score : [M.score[1], M.score[0]];
  const r0 = $('#m-res0'), r1 = $('#m-res1'); if (r0) { r0.textContent = s[0]; r1.textContent = s[1]; }
  const m = $('#m-min'); if (m) m.textContent = (M.state === 'half' ? t('HT', 'HT') : M.done ? t('Slut', 'FT') : matchMinute(M) + "'");
  if (M.pauseHalf && !G.match.halfShown) {
    G.match.halfShown = true; play('bell');
    // en ligamatch i efterhand: ingen taktik, andra halvlek börjar av sig själv
    if (G.match.kompis && !G.match.kompis.interaktiv) { toast(t('Halvtid', 'Half-time')); setTimeout(() => { if (G.match?.M === M) M.pauseHalf = false; }, 1600); }
    else tacticsSheet(G, true);
  }
}
export function matchEvent(G, e) {
  const { M } = G.match;
  const K = G.match.kompis;
  const mine = e.team === (K ? K.mig : 0);
  const myName = G.S.club.name, opp = M.meta.oppName;
  const lagN = (tm) => (K ? K.namn[tm] : tm === 0 ? myName : opp);
  let txt = null, big = false, cls = '';
  switch (e.type) {
    case 'goal': txt = e.own ? t('Självmål! {lag} gör mål', 'Own goal! {lag} score', { lag: lagN(e.team) }) : t('MÅL för {lag}! {n}', 'GOAL for {lag}! {n}', { lag: lagN(e.team), n: e.name || '' }); big = true; play(mine ? 'cheer' : 'ooh'); if (mine) { if (!K) G.st8('mal'); const r = $('#m-min-lag'); if (r) { r.classList.add('blink'); setTimeout(() => r.classList.remove('blink'), 2400); } } break;
    case 'shot': play('kick'); if (e.pen) { txt = t('{n} lägger straffen …', '{n} takes the penalty …', { n: e.name }); big = true; } else if (e.fk && e.outcome !== 'wall') { txt = t('{n} skjuter frisparken …', '{n} shoots the free kick …', { n: e.name }); } if (e.outcome === 'miss') { txt = t('{n} skjuter utanför', '{n} shoots wide', { n: e.name }); play('ooh', { delay: 0.4 }); } break;
    case 'save': txt = t('{n} räddar!', '{n} saves!', { n: e.name }); play('ooh'); break;
    case 'corner': txt = t('Hörna till {lag}', 'Corner to {lag}', { lag: lagN(e.team) }); break;
    case 'half': txt = t('Halvtid', 'Half-time'); play('whistle'); break;
    case 'end': txt = t('Slutsignal!', 'Full time!'); play('fulltime'); break;
    case 'sub': txt = e.injury ? t('Skadebyte: {a} ut, {b} in', 'Injury sub: {a} off, {b} on', { a: e.name, b: e.inName }) : t('Byte: {a} ut, {b} in', 'Sub: {a} off, {b} on', { a: e.name, b: e.inName }); (M.subbed = M.subbed || []).push(e.pid); break;
    case 'tackle': play('tackle'); if (Math.random() < 0.25) txt = t('Bra brytning av {n}', 'Great tackle by {n}', { n: e.name }); break;
    case 'dribble': play('dribble'); if (mine) play('hej', { delay: 0.25 }); if (Math.random() < 0.5) txt = t('{n} dribblar förbi!', '{n} dribbles past!', { n: e.name }); break;
    case 'foul': play('whistle'); play('tackle'); if (!mine) play('bu', { delay: 0.3 }); txt = t('Frispark! {n} fäller {m}', 'Free kick! {n} brings down {m}', { n: e.name, m: e.onName }); break;
    case 'yellow': txt = t('Gult kort: {n}', 'Yellow card: {n}', { n: e.name }); big = true; cls = 'gulkort'; break;
    case 'red': txt = e.second ? t('Andra gula – rött kort! {n} åker ut', 'Second yellow – red card! {n} is sent off', { n: e.name }) : t('RÖTT KORT! {n} åker ut', 'RED CARD! {n} is sent off', { n: e.name }); big = true; cls = 'rodkort'; play(mine ? 'bu' : 'hej', { delay: 0.2 }); break;
    case 'injury': txt = t('{n} är skadad', '{n} is injured', { n: e.name }); big = true; break;
    case 'freekick': if (e.danger) { txt = t('Frispark i skottläge för {lag}. Muren ställer upp', 'Free kick in shooting range for {lag}. The wall lines up', { lag: lagN(e.team) }); big = true; cls = 'frisp'; } break;
    case 'penalty': txt = t('STRAFF till {lag}!', 'PENALTY to {lag}!', { lag: lagN(e.team) }); big = true; play('ooh', { delay: 0.3 }); break;
    case 'wall': txt = t('I muren!', 'Into the wall!'); play('ooh'); break;
    case 'throw': if (Math.random() < 0.55) txt = t('Inkast till {lag}', 'Throw-in to {lag}', { lag: lagN(e.team) }); break;
    case 'clear': if (Math.random() < 0.3) txt = t('{n} rensar', '{n} clears', { n: e.name }); break;
    default: break;
  }
  if (!txt) return;
  if (!big && performance.now() - lastWord.t < 900 && !['half', 'end'].includes(e.type)) return;
  lastWord.t = performance.now() + (big ? 2000 : 0);
  const el = $('#kommentar'); if (!el) return;
  const lag = e.team === 0 || e.team === 1 ? e.team : -1;
  el.innerHTML = (lag >= 0 && G.match.kits ? trojf(G.match.kits[lag]) : '') + esc(txt);
  el.className = (cls || (big ? 'mal' : '')) + (lag === 0 ? ' egen' : lag === 1 ? ' deras' : '');
  clearTimeout(lastWord.clr);
  if (!['half', 'end'].includes(e.type)) lastWord.clr = setTimeout(() => { const k = $('#kommentar'); if (k) { k.innerHTML = ''; k.className = ''; } }, big ? 4000 : 3500);
}
export function matchFinal(G) {
  loop('publik_stor', 0); loop('publik_liten', 0);
  // kompismatchen påverkar inte serien: tillbaka till klubben och kompisarnas egen rapport
  if (G.match?.kompis) { const { M, kompis } = G.match; G.scene = 'klubb'; G.match = null; mountClub(G); kompis.slut(M); return; }
  G.endMatch();
}

// ---------- matchrapporten ----------
export function matchReport(G, R) {
  const S = G.S;
  const res = R.win ? t('Seger!', 'Victory!') : R.draw ? t('Oavgjort', 'Draw') : t('Förlust', 'Defeat');
  const sc = R.home ? R.score : [R.score[1], R.score[0]];
  const goals = R.events.filter((e) => e.type === 'goal');
  const mvp = R.ratings.slice().sort((a, b) => b.rating - a.rating)[0];
  const mvpP = S.squad.find((p) => p.id === mvp?.id);
  let tab = 'res';
  sheet(res, R.win ? 'pokal' : R.draw ? 'vag' : 'boll', (acts) => {
    acts.ok = () => closeSheet();
    acts.tab = (el) => { tab = el.dataset.t; play('click'); rerender(); };
    const money = R.money;
    const tabs = `<div class="flikar"><button id="rt-res" class="${tab === 'res' ? 'akt' : ''}" data-act="tab" data-t="res">${t('Resultat', 'Result')}</button><button id="rt-analys" class="${tab === 'analys' ? 'akt' : ''}" data-act="tab" data-t="analys">${t('Matchanalys', 'Match analysis')}</button></div>`;
    // Fortsätt står fast längst ner, även efter alla spelare i Matchanalys (u9)
    const ok = `<div class="fot"><button class="knapp gron" id="rapport-ok" data-act="ok" style="width:100%;min-height:52px">${t('Fortsätt', 'Continue')}</button></div>`;
    if (tab === 'analys') return tabs + matchAnalysis(S, R) + ok;
    return tabs + `<p class="mitt stor">${esc(R.home ? S.club.name : R.oppName)} ${sc[0]}–${sc[1]} ${esc(R.home ? R.oppName : S.club.name)}</p>
      <div class="mal-lista">${goals.map((e) => `<div class="rad" style="padding:3px 4px">${icon('boll', 1)} <span class="txt">${e.min}' ${esc(e.name || '')}</span><small>${e.team === 0 ? esc(S.club.name) : esc(R.oppName)}</small></div>`).join('') || `<p class="tom">${t('Inga mål', 'No goals')}</p>`}</div>
      <p class="liten mitt">${t('Skott {a}–{b} · bollinnehav {p} %', 'Shots {a}–{b} · possession {p}%', { a: R.stats[0].shots, b: R.stats[1].shots, p: R.stats[0].possPct })}</p>
      <p class="liten mitt">${t('Frisparkar {a}–{b}', 'Fouls {a}–{b}', { a: R.stats[0].fouls, b: R.stats[1].fouls })} · ${KORT('y')} ${R.stats[0].yellows}–${R.stats[1].yellows} · ${KORT('r')} ${R.stats[0].reds}–${R.stats[1].reds}</p>
      ${(R.cards || []).map((c) => { const p = S.squad.find((q) => q.id === c.id); if (!p) return ''; return `<div class="rad" style="padding:3px 4px">${KORT(c.r ? 'r' : 'y')}<span class="txt">${esc(shortName(p))}${c.r ? `<small class="fel">${t('Rött kort: avstängd nästa match', 'Red card: suspended for the next match')}</small>` : c.five ? `<small class="fel">${t('Femte gula: avstängd nästa match', 'Fifth yellow: suspended for the next match')}</small>` : ''}</span></div>`; }).join('')}
      ${(R.injured || []).map((x) => { const p = S.squad.find((q) => q.id === x.id); if (!p) return ''; return `<div class="rad" style="padding:3px 4px">${SKADA}<span class="txt">${esc(shortName(p))}<small class="fel">${x.games === 1 ? t('Skadad: borta 1 match', 'Injured: out for 1 match') : t('Skadad: borta {n} matcher', 'Injured: out for {n} matches', { n: x.games })}</small></span></div>`; }).join('')}
      ${mvpP ? `<div class="rad"><span>${icon('stjarna')}</span><span class="txt"><b>${t('Matchens lirare: {n}', 'Player of the match: {n}', { n: esc(fullName(mvpP)) })}</b><small>${t('Betyg {r}', 'Rating {r}', { r: mvp.rating })}</small></span></div>` : ''}
      ${R.type === 'vc' ? VCUI.rapportHtml(R) : R.type === 'cup' ? `<p class="mitt"><b>${R.cupWon ? t('CUPMÄSTARE!', 'CUP WINNERS!') : R.cupThrough ? t('Vidare i cupen!', 'Through in the cup!') : t('Utslagna ur cupen', 'Out of the cup')}</b></p>` : `<p class="mitt">${t('{d}: {p} plats', '{d}: {p} place', { d: divName(S.div), p: ordinal(R.pos) })}</p>`}
      <div class="panel" style="margin:4px 0">
        ${R.attendance != null ? `<div class="rad" style="padding:2px 4px"><span class="txt">${t('Biljetter ({n} åskådare)', 'Tickets ({n} fans)', { n: num(R.attendance) })}</span><b>+${num(money.ticket)}</b></div>` : `<div class="rad" style="padding:2px 4px"><span class="txt">${t('Biljetter', 'Tickets')}<small>${money.ticket ? t('Bortamatch: era supportrar åkte med, så klubben får en del av biljettpengarna.', 'Away game: your fans travelled with you, so the club gets a share of the ticket money.') : t('Bortamatch: biljetterna går till hemmalaget.', 'Away game: the ticket money goes to the home team.')}</small></span><b>${money.ticket ? '+' + num(money.ticket) : 0}</b></div>`}
        ${money.kiosk ? `<div class="rad" style="padding:2px 4px"><span class="txt">${t('Kiosken', 'Kiosk')}</span><b>+${num(money.kiosk)}</b></div>` : ''}
        ${money.arena ? `<div class="rad" style="padding:2px 4px"><span class="txt">${t('VIP-loge och storbildsskärm', 'VIP lounge and big screen')}</span><b>+${num(money.arena)}</b></div>` : ''}
        ${money.prize ? `<div class="rad" style="padding:2px 4px"><span class="txt">${t('Prispengar', 'Prize money')}</span><b>+${num(money.prize)}</b></div>` : ''}
        <div class="rad" style="padding:2px 4px"><span class="txt">${t('Löner', 'Wages')}</span><b style="color:#c23e3a">−${num(money.wages)}</b></div>
        ${money.staff ? `<div class="rad" style="padding:2px 4px"><span class="txt">${t('Personalen', 'Staff')}</span><b style="color:#c23e3a">−${num(money.staff)}</b></div>` : ''}
        ${VCUI.resaHtml(money)}
        <div class="rad" style="padding:2px 4px"><span class="txt"><b>${t('Totalt', 'Total')}</b></span><b>${money.net >= 0 ? '+' : '−'}${num(Math.abs(money.net))}</b></div>
      </div>
      ${ok}`;
  }, {
    name: 'rapport',
    onClose: () => afterReport(G, R),
  });
  play(R.win ? 'fanfare' : 'click');
}
// matchanalysen: lagen mot varandra (lyckade av alla försök) och vad varje egen spelare gjorde
// en mening som sammanfattar matchen och ger ett skäl att ändra något (m8)
function sammanfattning(R) {
  const [a, b] = R.stats, opp = esc(R.oppName);
  const merBoll = a.possPct >= 55, mindreBoll = a.possPct <= 45, flerSkott = a.shots > b.shots + 1, farreSkott = a.shots + 1 < b.shots;
  if (a.yellows + a.reds * 2 >= 3) return t('Många kort för ditt lag. Prova Försiktiga tacklingar under Laget → Taktik.', 'Lots of cards for your team. Try Careful tackling under Team → Tactics.');
  if (merBoll && farreSkott) return t('Ni hade mer av bollen men sköt färre skott. Prova Anfall.', 'You had more of the ball but fewer shots. Try Attack.');
  if (merBoll && flerSkott) return t('Ni styrde matchen: mer boll och fler skott.', 'You ran the game: more of the ball and more shots.');
  if (mindreBoll && flerSkott) return t('{l} hade mer av bollen, men ni skapade fler chanser.', '{l} had more of the ball, but you created more chances.', { l: opp });
  if (farreSkott) return t('{l} sköt mer. Träna laget eller värva bättre spelare.', '{l} shot more. Train the team or sign better players.', { l: opp });
  if (a.shots && a.onT / a.shots < 0.4) return t('Många skott gick utanför. Avslutsträning ger fler mål.', 'Many shots went wide. Shooting training gives more goals.');
  return t('En jämn match. Avslutsträning ger fler mål.', 'An even match. Shooting training gives more goals.');
}
function matchAnalysis(S, R) {
  const [a, b] = R.stats, pct = (x, y) => (y ? Math.round((x / y) * 100) : 0);
  const bar = (x, y) => { const sum = x + y; const l = sum ? Math.round((x / sum) * 100) : 50; return `<div class="jmf-bar"><i style="width:${l}%"></i><i style="width:${100 - l}%"></i></div>`; };
  // en rad: vårt värde, rubriken, deras värde, och stapeln
  const row = (label, x, y, xs = x, ys = y, sub = '') => `<div class="jmf"><div class="jmf-rad"><b>${xs}</b><span>${label}${sub ? `<small>${sub}</small>` : ''}</span><b>${ys}</b></div>${bar(x, y)}</div>`;
  const of = (ok, n) => `${ok}/${n}`;
  const lag = `<div class="jmf-rad jmf-lag"><b>${esc(S.club.name)}</b><span></span><b>${esc(R.oppName)}</b></div>`;
  const rows = [
    row(t('Bollinnehav', 'Possession'), a.possPct, b.possPct, a.possPct + ' %', b.possPct + ' %'),
    row(t('Lyckade passningar', 'Completed passes'), a.passOk, b.passOk, of(a.passOk, a.passes), of(b.passOk, b.passes), `${pct(a.passOk, a.passes)} % – ${pct(b.passOk, b.passes)} %`),
    // tacklingsförsök = vunna + de gånger motståndaren dribblade förbi. Varje närkamp inom 2 m räknades förut som ett
    // försök, så att bara 18 % såg lyckade ut (m8). Frisparkarna står på en egen rad.
    row(t('Vunna tacklingar', 'Tackles won'), a.tklOk, b.tklOk, of(a.tklOk, a.tklOk + b.dribbles), of(b.tklOk, b.tklOk + a.dribbles)),
    row(t('Lyckade finter', 'Successful dribbles'), a.dribbles, b.dribbles, of(a.dribbles, a.drAtt), of(b.dribbles, b.drAtt)),
    row(t('Skott på mål', 'Shots on target'), a.onT, b.onT, of(a.onT, a.shots), of(b.onT, b.shots)),
    row(t('Frisparkar emot', 'Fouls'), a.fouls, b.fouls),
    row(t('Hörnor', 'Corners'), a.corners, b.corners),
    row(t('Inkast', 'Throw-ins'), a.throws, b.throws),
    row(`${KORT('y')} ${t('Gula kort', 'Yellow cards')}`, a.yellows, b.yellows),
    row(`${KORT('r')} ${t('Röda kort', 'Red cards')}`, a.reds, b.reds),
  ].join('');
  // egna spelare: alla som spelade (även de som byttes ut), målvakt först, sedan efter position
  const an = R.an || {}, rat = Object.fromEntries((R.ratings || []).map((x) => [x.id, x.rating]));
  const ids = [...new Set([...(R.ratings || []).map((x) => x.id), ...Object.keys(an).filter((k) => an[k].team === 0).map(Number)])];
  const ps = ids.map((id) => S.squad.find((p) => p.id === id)).filter(Boolean).sort((p, q) => 'GDMF'.indexOf(p.pos[0]) - 'GDMF'.indexOf(q.pos[0]));
  const z = { pa: 0, pk: 0, ta: 0, tk: 0, da: 0, dk: 0, sa: 0, so: 0 };
  const cell = (ok, n) => (n ? `${ok}/${n}` : '–');
  const table = `<table class="tabell analys"><tr><th></th><th>${t('Pass', 'Pass')}</th><th>${t('Vunna', 'Won')}</th><th>${t('Finter', 'Dribb.')}</th><th>${t('Skott', 'Shots')}</th><th>${t('Betyg', 'Rating')}</th></tr>` +
    ps.map((p) => { const x = an[p.id] || z; return `<tr><td class="namn">${esc(shortName(p))}</td><td>${cell(x.pk, x.pa)}</td><td>${x.tk || '–'}</td><td>${cell(x.dk, x.da)}</td><td>${cell(x.so, x.sa)}</td><td>${rat[p.id] != null ? rat[p.id] : '–'}</td></tr>`; }).join('') + '</table>';
  return `<div class="tips">${icon('stjarna', 1)} <span><b>${sammanfattning(R)}</b></span></div><p class="liten mitt" style="margin:0 0 4px">${t('Lyckade av alla försök', 'Successful out of all attempts')}</p>${lag}${rows}
    <h3 style="margin:8px 0 2px">${t('Dina spelare', 'Your players')}</h3><p class="liten" style="margin:0 0 2px">${t('Skott = på mål av alla skott. Vunna = vunna tacklingar.', 'Shots = on target out of all shots. Won = tackles won.')}</p>${table}`;
}
// efter matchrapporten: landslaget, notisfrågan, erbjudandet, säsongsslutet – högst en ruta i taget
function afterReport(G, R) {
  const S = G.S;
  if (R.callup && !R._cu) { R._cu = true; if (R.callup.players.length) { setTimeout(() => callupSheet(G, R), 200); return; }
    const n = G0.nearCallup(S, 1)[0]; if (n) toast(t('Landslagsuppehåll. Närmast landslaget: {n} ({o} av {g})', 'International break. Closest to the national team: {n} ({o} of {g})', { n: shortName(n.p), o: n.o, g: n.line })); }
  // efter första vinsten: spelets egen fråga om notiser (sedan Apples ruta)
  if (G.notisAsk) { G.notisAsk = false; setTimeout(() => notisAskSheet(G), 200); return; }
  // erbjudandet kommer efter en vinst, aldrig direkt efter en förlust eller ett cuputtåg (m14)
  if (R.win && maybeOffer(S)) { setTimeout(() => openShop(G, 'starter', 'erbjudande'), 200); return; }
  if (VCUI.efterRapport(G, R, () => afterReport(G, R))) return;   // världscupen: inbjudan, pokalen eller utslagna (s9)
  if (G0.nextMatch(S).type === 'seasonEnd') setTimeout(() => seasonEnd(G), 200);
}
// landslaget kallar: spelarna som är bland de bästa i sina länder
function callupSheet(G, R) {
  const S = G.S, cu = R.callup;
  G.st8('landslag'); if (cu.players.length >= 3) G.happy('landslag');
  sheet(t('Landslaget kallar!', 'National team call-up!'), 'stjarna', (acts) => {
    acts.ok = () => closeSheet();
    return `<div class="belon"><p>${t('Landslagsuppehåll efter omgång {n}. De här spelarna är bland de bästa i sina länder:', 'International break after round {n}. These players are among the best in their countries:', { n: cu.round })}</p></div>` +
      cu.players.map((x) => { const p = S.squad.find((q) => q.id === x.id); if (!p) return ''; return `<div class="rad">${flag(p.nat, true)}<img class="px" src="${portraitUrl(S.club.kit, p.look)}" width="32" height="32"><span class="txt"><b>${esc(fullName(p))}</b><small>${esc(natName(p.nat))} · ${x.caps === 1 ? t('första landskampen!', 'first cap!') : t('{n} landskamper', '{n} caps', { n: x.caps })}</small></span><span class="ovr">${ovr(p)}</span></div>`; }).join('') +
      `<div class="panel" style="margin:6px 0"><div class="rad" style="padding:2px 4px"><span class="txt">${t('Ersättning från förbunden', 'Fee from the associations')}</span><b>+${num(cu.money)}</b></div><div class="rad" style="padding:2px 4px"><span class="txt">${t('Nya supportrar', 'New fans')}</span><b>+${num(cu.fans)}</b></div></div>
      <p class="liten">${t('Spelarna kommer hem lite trötta men med ny erfarenhet.', 'The players come back a little tired but with new experience.')}</p>
      <p><button class="knapp gron" data-act="ok" style="width:100%;min-height:52px">${t('Fortsätt', 'Continue')}</button></p>`;
  }, { name: 'landslag', onClose: () => { refresh(G); afterReport(G, R); } });
  play('fanfare');
}
function notisAskSheet(G) {
  sheet(t('Vill du ha en påminnelse?', 'Want a reminder?'), 'notis', (acts) => {
    acts.ja = () => { closeSheet(); askOnce(); };
    acts.nej = () => { declineAsk(); closeSheet(); };
    return `<p>${t('Jag säger till när laget är utvilat och nästa match väntar, och när kassaskåpet är fullt. Inget annat.', "I'll tell you when the team is rested and the next match is ready, and when the safe is full. Nothing else.")}</p>
      <p class="grid2"><button class="knapp" data-act="nej">${t('Inte nu', 'Not now')}</button><button class="knapp gron" data-act="ja">${t('Ja tack', 'Yes please')}</button></p>`;
  }, { name: 'notisfraga' });
}

// ---------- säsongsslutet ----------
export function seasonEnd(G) {
  const S = G.S;
  if (G0.nextMatch(S).type !== 'seasonEnd') return;
  const before = divName(S.div), div0 = S.div;
  // slutställningen måste tas innan endSeason nollar tabellen (u8)
  const slut = G0.sortedTable(S).map((x) => ({ ...x, name: G0.teamById(S, x.id)?.name ?? '?' }));
  const r = G0.endSeason(S);
  G.persist();
  if (r.up) { G.st8('uppflyttning'); G.happy('uppflyttning'); }
  if (r.champion) G.st8('serieseger');
  sheet(r.up ? t('Uppflyttning!', 'Promoted!') : r.down ? t('Nedflyttning', 'Relegated') : t('Säsongen är slut', 'Season over'), r.up || r.champion ? 'pokal' : 'tabell', (acts) => {
    acts.ok = () => { closeSheet(); refresh(G); if (r.up) UPP.uppflyttad(S.div); if (AKUI.harKull(S)) AKUI.kullCeremoni(G, () => KM.nySasong(G)); else KM.nySasong(G); };   // årets kull före de nya målen (s8)
    return `<div class="belon"><p class="stor">${t('{p} plats', '{p} place', { p: ordinal(r.pos) })}</p><p>${esc(before)}${r.champion ? ' · ' + t('Seriesegrare!', 'Champions!') : ''}</p>
      ${r.up ? `<p><b>${t('Nästa säsong spelar ni i {d}!', 'Next season you play in {d}!', { d: divName(S.div) })}</b></p>` : r.down ? `<p>${t('Nästa säsong: {d}. Kom igen!', 'Next season: {d}. Come on!', { d: divName(S.div) })}</p>` : ''}
      <p>${icon('mynt')} ${t('Säsongsbelöning {n}', 'Season reward {n}', { n: num(r.reward) })}</p>
      ${r.retired.length ? `<p class="liten">${t('Slutar: {n}', 'Retiring: {n}', { n: esc(r.retired.join(', ')) })}</p>` : ''}
      <p class="liten">${t('Alla spelare är ett år äldre. Unga blir bättre, äldre tappar lite.', 'Everyone is a year older. The young improve, the old lose a little.')}</p></div>
      ${KM.sasongSlutHtml(S, r.mal, div0)}
      ${BUD.sasongSlutHtml(r)}
      ${VCUI.sasongSlutHtml(r)}
      ${AKUI.sasongSlutHtml(r.akademi)}
      <p class="rubrik">${t('Slutställning', 'Final table')}</p>
      <table class="tabell slut"><tr><th>#</th><th style="text-align:left">${t('Lag', 'Team')}</th><th>${t('+/-', 'GD')}</th><th>${t('P', 'Pts')}</th></tr>` +
      slut.map((x, i) => `<tr class="${x.id === 'me' ? 'jag' : ''} ${i < 2 && div0 > 0 ? 'upp' : ''} ${i === slut.length - 1 && div0 < 4 ? 'ner' : ''}"><td>${i + 1}</td><td class="lag">${esc(x.name)}</td><td>${x.gf - x.ga > 0 ? '+' : ''}${x.gf - x.ga}</td><td><b>${x.pts}</b></td></tr>`).join('') + `</table>
      <div class="panel nasta"><p class="rubrik">${t('Nästa säsong', 'Next season')}</p><p>${S.div > 0
        ? (r.up || r.down ? t('{d}. Topp 2 går upp till {u} och får {b}.', '{d}. The top 2 go up to {u} and get {b}.', { d: divName(S.div), u: divName(S.div - 1), b: num(DIVS[S.div].promo) }) : t('{d} igen. Topp 2 går upp till {u} och får {b}.', '{d} again. The top 2 go up to {u} and get {b}.', { d: divName(S.div), u: divName(S.div - 1), b: num(DIVS[S.div].promo) }))
        : t('{d}. Vinn Pixelligan, och topp 2 spelar Världscupen!', '{d}. Win the Pixel League, and the top 2 play the World Cup!', { d: divName(S.div) })} ${t('Lagens styrka ca {s}.', 'Team strength ~{s}.', { s: G0.serieStyrka(S, S.div) })}</p></div>
      <div class="fot"><button class="knapp gron" data-act="ok" style="width:100%;min-height:52px">${t('Starta säsong {n}', 'Start season {n}', { n: S.season })}</button></div>`;
  }, { name: 'sasong' });
  play(r.up ? 'fanfare' : 'click');
}
