// KLUBBPASSET OCH UTSEENDET PÅ SKÄRMEN (apprapporten p8 och p9, 21 dec).
//  - openPass(G): rutan «Månadens klubbpass» med stegen, gratis och betald rad, köpet och märkena
//  - butikDel(G, acts): butikens rader för klubbpasset och de tre utseendepaketen, med förhandsvisning
//  - sarskildaDrakter(G, st, acts): Dräktpaketets dräkter och månadens dräkter i Meny → Dräkt och märke
//  - utseendeDel(G, acts): bollen och arenatemat (fliken «Boll och arena» i samma ruta)
//  - malPanel(G) / attHamta(): passet överst i Mål och pricken på knappen
// Innan produkterna finns i App Store visas köpraderna som «Kommer snart» (shop.js kommer). Gratisraden fungerar ändå.
import { t, num, LANG } from '../i18n.js';
import { icon, url, playerUrl } from './gfx.js';
import { sheet, toast, refresh, openShop, openKitEditor } from './skarmar.js';
import { PRODUCTS, owns } from '../kop.js';
import { buy, priceText, kommer } from '../shop.js';
import * as PASS from '../pass.js';
import * as UT from '../utseende.js';
import { bollForhand, marke, markeLiten, temaForhand, temaTrio, kitRad, ikoner } from '../view/kosmetikart.js';
import { play } from '../sound.js';

ikoner();   // 'pass' i PFA.ikon
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const LOOK = { skin: 1, hair: 0, hairCol: 1, beard: 0 };
const lok = () => window.sprakLokal?.() || 'en-US';
const manad = (man = PASS.L.man || PASS.passManad()) => UT.manadNamn(man, lok());
const img = (key, fn, n, w, h, cls = '') => `<img class="px ${cls}" src="${url(key, fn, n)}" width="${w}" height="${h}" alt="">`;
const markeImg = (man, n = 2) => img('marke:' + man, () => marke(man), n, 16 * n, 16 * n, 'marke');
const kitImg = (kit, n = 2) => `<img class="px" src="${playerUrl(kit, LOOK, n)}" width="${16 * n}" height="${22 * n}" alt="">`;
// köpknappen: priset från App Store, «Kommer snart» innan produkten finns, ✓ när den är köpt
function kopKnapp(k, id = '') {
  if (PRODUCTS[k]?.once && owns(k)) return `<b class="agt">✓ ${t('Ditt', 'Owned')}</b>`;
  if (kommer(k)) return `<span class="knapp liten av snart" ${id ? `id="${id}"` : ''}>${t('Kommer snart', 'Coming soon')}</span>`;
  return `<button class="knapp gron liten" data-act="kop" data-k="${k}" ${id ? `id="${id}"` : ''}>${esc(priceText(k))}</button>`;
}

// ---------- belöningarna ----------
function belonHtml(bel, div, man) {
  if (!bel) return '';
  if (bel.typ === 'mynt') return `${icon('mynt', 1)}<span class="hel">${num(PASS.krFor(bel, div))}</span>`;
  if (bel.typ === 'guld') return `${icon('guld', 1)}<span>${t('Guldspelare', 'Gold player')}</span>`;
  if (bel.typ === 'drakt') return `${kitImg(UT.manadKit(man), 1)}<span>${t('Månadens dräkt', "Month's kit")}</span>`;
  if (bel.typ === 'marke') return `${markeImg(man, 1)}<span>${t('Märke', 'Badge')} +${num(PASS.krFor(bel, div))}</span>`;
  return '';
}
function cell(G, rad, i) {
  const lista = rad === 'bet' ? PASS.BET : PASS.FRI, bel = lista[i];
  if (!bel) return `<span class="cell tom"></span>`;
  const tagen = (rad === 'bet' ? PASS.L.bet : PASS.L.fri).includes(i), nadd = i < PASS.steg(), last = rad === 'bet' && !PASS.betald();
  const knapp = tagen ? `<b class="bock">✓</b>` : last ? icon('las', 1) : nadd ? `<button class="knapp gron liten" data-act="hamta" data-rad="${rad}" data-i="${i}" id="pass-${rad}-${i}">${t('Hämta', 'Collect')}</button>` : '';
  return `<span class="cell ${rad} ${tagen ? 'tagen' : ''} ${nadd && !tagen && !last ? 'redo' : ''}"><span class="bel">${belonHtml(bel, G.S.div, PASS.L.man)}</span>${knapp}</span>`;
}
export function attHamta() { const a = PASS.attHamta(); return a.fri + a.bet; }

// ---------- rutan ----------
export function openPass(G) {
  const S = G.S; if (!S) return;
  PASS.sakerstall();
  const sh = sheet(t('Månadens klubbpass', 'Club Pass of the Month'), 'pass', (acts) => {
    const behall = () => { const a = $('#ark .bladkropp'), y = a?.scrollTop; sh?.render(); if (a) a.scrollTop = y; };
    acts.hamta = (el) => {
      const r = PASS.hamta(S, el.dataset.rad, +el.dataset.i);
      if (r.fel === 'full') { play('fel'); toast(t('Truppen är full. Sälj en spelare först – belöningen väntar resten av månaden.', 'The squad is full. Sell a player first – the reward waits for the rest of the month.')); return; }
      if (!r.ok) return;
      play(r.typ === 'mynt' ? 'cash' : 'star'); G.persist(); G.st8?.('pass_hamtat');
      toast(r.typ === 'guld' ? t('{n} har kommit till truppen!', '{n} has joined the squad!', { n: `${r.spelare.fn} ${r.spelare.ln}` }) : r.typ === 'drakt' ? t('Månadens dräkt finns nu i Meny → Dräkt och märke', "The month's kit is now in Menu → Kit and badge") : r.typ === 'marke' ? t('Månadens märke är ditt!', "The month's badge is yours!") : t('+{n} till kassan', '+{n} to the bank', { n: num(r.kr) }));
      behall(); refresh(G);
    };
    acts.allt = () => {
      let kr = 0, full = false, n = 0;
      for (const rad of 'fri bet'.split(' ')) for (let i = 0; i < PASS.steg(); i++) { const r = PASS.hamta(S, rad, i); if (r.ok) { n++; kr += r.kr; } else if (r.fel === 'full') full = true; }
      if (!n) return;
      play('cash'); G.persist();
      toast(t('{n} belöningar hämtade', '{n} rewards collected', { n }) + (kr ? ` · +${num(kr)}` : '') + (full ? ' · ' + t('guldspelaren väntar tills det finns plats i truppen', 'the gold player waits until there is room in the squad') : ''));
      behall(); refresh(G);
    };
    acts.kop = async (el) => {
      const r = await buy(el.dataset.k);
      if (r === 'ok') { play('buy'); toast(t('Den betalda raden är upplåst för {m}!', 'The paid row is unlocked for {m}!', { m: manad() })); behall(); refresh(G); }
      else if (r === 'web') toast(t('Köp finns i appen', 'Purchases are in the app'));
      else if (r === 'error') { play('fel'); toast(t('Köpet gick inte igenom', 'The purchase did not go through')); }
    };
    const s = PASS.steg(), dagar = PASS.dagarKvar(), betald = PASS.betald(), kan = attHamta();
    const andel = s >= PASS.STEG ? 1 : (PASS.L.p % PASS.PER_STEG) / PASS.PER_STEG;
    const sum = PASS.radSumma('bet', S.div);
    const kopPanel = betald
      ? `<div class="panel passkopt"><b>✓ ${t('Den betalda raden är upplåst i {m}', 'The paid row is unlocked in {m}', { m: esc(manad()) })}</b></div>`
      : `<div class="panel mork passkop" id="pass-kop"><span>${icon('pass', 2)}</span><span class="txt"><b>${t('Lås upp den betalda raden för {m}', 'Unlock the paid row for {m}', { m: esc(manad()) })}</b>
          <small>${t('{n} bollmynt, en guldspelare och månadens dräkt. Allt du redan nått kan hämtas direkt.', '{n} ball coins, a gold player and the month\'s kit. Everything you have already reached can be collected right away.', { n: `<span class="hel">${num(sum)}</span>` })}</small>
          <small class="viktig">${t('Engångsköp som bara gäller {m}. Ingen prenumeration – inget dras automatiskt.', 'One-time purchase for {m} only. No subscription – nothing renews automatically.', { m: esc(manad()) })}${dagar <= 5 ? ' ' + t('Bara {n} dagar kvar av månaden.', 'Only {n} days left this month.', { n: dagar }) : ''}</small></span>
          ${kopKnapp('klubbpass', 'pass-kopknapp')}</div>`;
    const rader = Array.from({ length: PASS.STEG }, (_, i) => `<div class="passrad ${i < s ? 'nadd' : ''} ${i === s ? 'nasta' : ''}"><b class="nr">${i + 1}</b>${cell(G, 'fri', i)}${cell(G, 'bet', i)}</div>`).join('');
    const marken = PASS.L.marken.slice(-12);
    return `<div class="passtopp"><b>${esc(manad())}</b><small>${dagar === 1 ? t('Sista dagen', 'Last day') : t('{n} dagar kvar', '{n} days left', { n: dagar })}</small></div>
      <div class="passbar"><i style="width:${Math.round(andel * 100)}%"></i></div>
      <p class="mitt liten">${s >= PASS.STEG ? t('Alla 20 steg klara!', 'All 20 steps done!') : t('Steg {s} av {n} · {p} passpoäng till nästa steg', 'Step {s} of {n} · {p} pass points to the next step', { s, n: PASS.STEG, p: PASS.tillNasta() })}</p>
      <p class="liten passhur">${t('Passpoäng: match +{a} · vinst +{b} · hämtat uppdrag +{c} · säsongsmål +{d}', 'Pass points: match +{a} · win +{b} · collected task +{c} · season goal +{d}', { a: PASS.POANG.match, b: PASS.POANG.vinst, c: PASS.POANG.uppdrag, d: PASS.POANG.mal })}</p>
      ${kopPanel}
      ${kan ? `<p><button class="knapp gron" data-act="allt" id="pass-allt" style="width:100%">${icon('mynt', 1)} ${t('Hämta allt ({n})', 'Collect all ({n})', { n: kan })}</button></p>` : ''}
      <div class="passhuvud"><span>${t('Steg', 'Step')}</span><span>${t('Gratis', 'Free')}</span><span>${icon('pass', 1)} ${t('Klubbpass', 'Club Pass')}</span></div>
      <div class="passlista">${rader}</div>
      ${marken.length ? `<p class="rubrik">${t('Dina märken', 'Your badges')}</p><div class="marken">${marken.map((m) => `<span>${markeImg(m, 2)}<small>${esc(UT.manadNamn(m, lok()))}</small></span>`).join('')}</div>` : ''}
      <p class="liten">${t('Nya steg varje månad. Det du har nått men inte hämtat går att hämta resten av månaden. Märken och dräkter är dina för alltid. Ingen slump.', 'New steps every month. What you have reached but not collected can be collected for the rest of the month. Badges and kits are yours forever. No random rewards.')}</p>`;
  }, { name: 'pass' });
  G.st8?.('pass_oppnat');
  requestAnimationFrame(() => { const el = $('#ark .passrad.nasta') || $('#ark .passrad .cell.redo'); el?.scrollIntoView?.({ block: 'center' }); });
}

// ---------- i Mål ----------
export function malPanel(G) {
  PASS.sakerstall();
  const s = PASS.steg(), kan = attHamta(), andel = s >= PASS.STEG ? 1 : (PASS.L.p % PASS.PER_STEG) / PASS.PER_STEG;
  return `<div class="malrad passmal" data-act="pass" id="mal-pass"><span class="malik">${icon('pass')}</span>
    <span class="txt"><b>${t('Månadens klubbpass', 'Club Pass of the Month')}</b><small><span class="bar malbar"><i style="width:${Math.round(andel * 100)}%"></i></span> <span class="hel">${t('Steg {s} av {n}', 'Step {s} of {n}', { s, n: PASS.STEG })}</span></small>${kan ? `<small class="upp">${t('{n} att hämta', '{n} to collect', { n: kan })}</small>` : ''}</span>
    <span class="knapp gron liten">${t('Öppna', 'Open')}</span></div>`;
}

// ---------- i butiken ----------
export function butikDel(G, acts, focus) {
  acts.passvisa = () => openPass(G);
  acts.valj = (el) => openKitEditor(G, el.dataset.s || 'troja');
  const S = G.S, div = S?.div ?? 4, betald = PASS.betald();
  const fokus = (k) => (focus === k ? ' style="background:rgba(246,208,80,.45)"' : '');
  const passKnapp = betald ? `<b class="agt">✓ ${t('Upplåst', 'Unlocked')}</b>` : kopKnapp('klubbpass', 'bu-kop-klubbpass');
  const valjKnapp = (k, s) => (owns(k) ? `<button class="knapp liten" data-act="valj" data-s="${s}">${t('Välj', 'Choose')}</button>` : '');
  const rad = (k, forhand, sub, s) => `<div class="rad nykop" id="bu-${k}"${fokus(k)}><span class="forhandsvisning">${forhand}</span><span class="txt"><b>${t(...PRODUCTS[k].name)}</b><small>${sub}</small></span><span class="knappar">${kopKnapp(k)}${valjKnapp(k, s)}</span></div>`;
  return `<p class="rubrik butikrub">${icon('pass', 1)} ${t('Klubbpasset', 'The club pass')}</p>
    <div class="rad nykop" id="bu-klubbpass"${fokus('klubbpass')}><span>${icon('pass', 2)}</span><span class="txt"><b>${t('Månadens klubbpass', 'Club Pass of the Month')} <small class="bricka guld">${esc(manad())}</small></b>
      <small>${t('Den betalda raden: {n} bollmynt, en guldspelare och månadens dräkt.', 'The paid row: {n} ball coins, a gold player and the month\'s kit.', { n: `<span class="hel">${num(PASS.radSumma('bet', div))}</span>` })}</small>
      <small class="viktig">${t('Engångsköp för {m}. Ingen prenumeration.', 'One-time purchase for {m}. No subscription.', { m: esc(manad()) })}</small></span>
      <span class="knappar">${passKnapp}<button class="knapp liten" data-act="passvisa" id="bu-passvisa">${t('Visa', 'View')}</button></span></div>
    <p class="rubrik butikrub">${icon('troja', 1)} ${t('Utseende', 'Looks')}</p>
    ${rad('drakter', img('kitrad', () => kitRad(UT.DRAKTPAKET.map((d) => d.kit)), 2, 86, 44), t(...PRODUCTS.drakter.desc), 'troja')}
    ${rad('bollar', `<span class="kitrad">${UT.BOLLAR.filter((b) => b.id !== 'std').map((b) => img('bollfh:' + b.id, () => bollForhand(b.id), 2, 22, 20)).join('')}</span>`, t(...PRODUCTS.bollar.desc), 'utseende')}
    ${rad('arenor', img('tematrio', () => temaTrio(), 2, 64, 44), t(...PRODUCTS.arenor.desc), 'utseende')}
    <p class="liten">${t('Utseendet ändrar bara hur det ser ut. Allt som påverkar matcherna går att spela ihop utan att betala.', 'Looks only change how things look. Everything that affects matches can be earned without paying.')}</p>`;
}

// ---------- Meny → Dräkt och märke ----------
// st = redigerarens läge { c1, c2, pat } (skarmar.js). Låsta dräkter öppnar butiken på Dräktpaketet.
export function sarskildaDrakter(G, st, acts, rerender) {
  const agt = owns('drakter');
  acts.sardrakt = (el) => {
    if (el.dataset.man) { const k = UT.manadKit(el.dataset.man); st.c1 = k.shirt; st.c2 = k.shirt2; st.pat = 'manad'; play('click'); rerender(); return; }
    const d = UT.DRAKTPAKET.find((x) => x.id === el.dataset.id); if (!d) return;
    if (!agt) { openShop(G, 'drakter', 'drakt'); return; }
    st.c1 = d.c1; st.c2 = d.c2; st.pat = d.id; play('click'); rerender();
  };
  const manader = PASS.L.drakter.slice(-8);
  const kort = UT.DRAKTPAKET.map((d) => `<button class="kort ${st.pat === d.id ? 'akt' : ''} ${agt ? '' : 'last'}" data-act="sardrakt" data-id="${d.id}">${kitImg(d.kit, 2)}<small>${t(...d.namn)}</small>${agt ? '' : `<span class="lasik">${icon('las', 1)}</span>`}</button>`).join('')
    + manader.map((m) => `<button class="kort ${st.pat === 'manad' && st.c1 === UT.manadKit(m).shirt && st.c2 === UT.manadKit(m).shirt2 ? 'akt' : ''}" data-act="sardrakt" data-man="${m}">${kitImg(UT.manadKit(m), 2)}<small>${esc(UT.manadNamn(m, lok()))}</small></button>`).join('');
  return `<p><b>${t('Särskilda dräkter', 'Special kits')}</b>${agt ? '' : ` <small class="liten">${t('Dräktpaketet i butiken', 'Kit Pack in the shop')}</small>`}</p><div class="valgrid sardrakt">${kort}</div>`;
}
export function utseendeDel(G, acts, rerender) {
  const bAgt = owns('bollar'), tAgt = owns('arenor'), vb = UT.valdBoll(), vt = UT.valtTema();
  acts.boll = (el) => { const id = el.dataset.id; if (id !== 'std' && !bAgt) { openShop(G, 'bollar', 'utseende'); return; } UT.valj('boll', id); play('click'); rerender(); };
  acts.tema = (el) => { const id = el.dataset.id; if (id !== 'std' && !tAgt) { openShop(G, 'arenor', 'utseende'); return; } UT.valj('tema', id); play('click'); rerender(); };
  const las = (agt, id) => (!agt && id !== 'std' ? `<span class="lasik">${icon('las', 1)}</span>` : '');
  return `<p><b>${t('Bollen i matcherna', 'The ball in your matches')}</b>${bAgt ? '' : ` <small class="liten">${t('Bollpaketet i butiken', 'Ball Pack in the shop')}</small>`}</p>
    <div class="valgrid">${UT.BOLLAR.map((b) => `<button class="kort ${vb === b.id ? 'akt' : ''} ${!bAgt && b.id !== 'std' ? 'last' : ''}" data-act="boll" data-id="${b.id}" id="ut-boll-${b.id}">${img('bollfh:' + b.id, () => bollForhand(b.id), 4, 44, 40)}<small>${t(...b.namn)}</small>${las(bAgt, b.id)}</button>`).join('')}</div>
    <p><b>${t('Arenatema', 'Stadium theme')}</b> <small class="liten">${t('Matcharenan och klubbens äng', 'The match stadium and the club meadow')}</small>${tAgt ? '' : ` <small class="liten">· ${t('Arenateman i butiken', 'Stadium Themes in the shop')}</small>`}</p>
    <div class="valgrid">${UT.TEMAN.map((b) => `<button class="kort ${vt === b.id ? 'akt' : ''} ${!tAgt && b.id !== 'std' ? 'last' : ''}" data-act="tema" data-id="${b.id}" id="ut-tema-${b.id}">${img('temafh:' + b.id, () => temaForhand(b.id), 2, 64, 44)}<small>${t(...b.namn)}</small>${las(tAgt, b.id)}</button>`).join('')}</div>
    <p class="liten">${t('Bara utseende: matcherna spelas precis likadant.', 'Looks only: matches play out exactly the same.')}</p>`;
}
// det senaste märket (till klubbens rad överst på klubbskärmen)
export const senasteMarke = () => { const m = PASS.L.marken[PASS.L.marken.length - 1]; return m ? img('markeliten:' + m, () => markeLiten(m), 2, 16, 16, 'marke') : ''; };
