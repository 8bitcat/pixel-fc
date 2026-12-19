// MENYERNA (HTML ovanpå canvasen, css/spel.css). Allt text går genom t('svenska', 'English').
// Startskärmen: HUD överst, sidoknappar (Gåva, Butik / Inställningar, Fler spel), «Spela match» och flikraden
// Laget · Träning · Värva · Bygg · Tabell. Varje flik öppnar ett ark som glider upp.
import { t, num, ordinal, SPRAK, setLang, LANG } from '../i18n.js';
import { icon, crest, portraitUrl, iconUrl } from './gfx.js';
import * as G0 from '../game/sim.js';
import { DIVS, FORMATION_IDS, MY_KITS, MY_NAMES, ovr, value, wage, slots, fullName, shortName } from '../game/data.js';
import { minute as matchMinute, playAll, substitute, DUR } from '../game/match.js';
import { play, loop, music, setMuted, isMuted, setMusicOff, isMusicOff } from '../sound.js';
import { PRODUCTS, ORDER, owns } from '../kop.js';
import { buy, restore, priceText, canBuy, sold } from '../shop.js';
import { giftReady, preview, claim, CARDS, streakNow, gv } from '../gavor.js';
import { offerActive, offerLeft, fmtLeft, maybeOffer } from '../offer.js';
import { askOnce, declineAsk, notisOn, setNotis } from '../notify.js';
import { APP_STORE_ID, BUNDLE, VERSION } from '../config.js';
import { guide } from './guide.js';

const $ = (s, el = document) => el.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ui = () => document.getElementById('ui');
const DIVN = { pixelligan: ['Pixelligan', 'Pixel League'], riksettan: ['Riksettan', 'National One'], regionen: ['Regionen', 'Regional League'], distriktet: ['Distriktet', 'District League'], byserien: ['Byserien', 'Village League'] };
export const divName = (d) => t(...DIVN[DIVS[d].id]);
const POSN = { GK: ['MV', 'GK'], DF: ['B', 'DF'], MF: ['M', 'MF'], FW: ['A', 'FW'] };
const posName = (p) => t(...POSN[p]);
const BN = {
  lang: ['Långsidestribun', 'Main Stand'], kort: ['Kortsidesläktare', 'End Stands'], kiosk: ['Kiosk', 'Snack Kiosk'], klubbhus: ['Klubbhus', 'Clubhouse'],
  traning: ['Träningsplan', 'Training Ground'], akademi: ['Ungdomsakademi', 'Youth Academy'], ljus: ['Strålkastare', 'Floodlights'], parkering: ['Parkering', 'Car Park'], butik: ['Fanshop', 'Fan Shop'],
};
const BD = {
  lang: ['Fler åskådare på hemmamatcherna', 'More fans at home games'], kort: ['Ståplats bakom målen: fler åskådare', 'Terraces behind the goals: more fans'],
  kiosk: ['Korv och saft: intäkt per åskådare och varje timme', 'Hot dogs and juice: money per fan and every hour'], klubbhus: ['Sponsorerna betalar varje timme', 'Sponsors pay every hour'],
  traning: ['Snabbare träning som ger mer', 'Faster training that gives more'], akademi: ['En ny talang varje dag', 'A new talent every day'],
  ljus: ['Kvällsmatcher lockar fler åskådare', 'Evening games draw bigger crowds'], parkering: ['Biljetterna kan kosta mer', 'Tickets can cost more'],
  butik: ['Halsdukar och tröjor: intäkt varje timme', 'Scarves and shirts: money every hour'],
};
const TN = { kondition: ['Kondition', 'Fitness'], teknik: ['Teknik', 'Passing'], avslut: ['Avslut', 'Shooting'], forsvar: ['Försvar', 'Defending'], malvakt: ['Målvakt', 'Goalkeeping'] };
const TD = { kondition: ['Snabbare spelare', 'Faster players'], teknik: ['Säkrare passningar', 'Safer passes'], avslut: ['Fler mål', 'More goals'], forsvar: ['Fler brytningar', 'More tackles won'], malvakt: ['Fler räddningar (bara målvakter)', 'More saves (keepers only)'] };
const TACN = { def: ['Försvar', 'Defend'], bal: ['Balans', 'Balanced'], att: ['Anfall', 'Attack'] };
const TACI = { def: 'skold', bal: 'vag', att: 'svard' };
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
let cur = null;
export function sheet(title, ic, render, opts = {}) {
  ensureLayers();
  const a = $('#ark');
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
export function closeSheet() {
  const a = $('#ark'); if (!a) return;
  const was = cur; cur = null;
  a.classList.remove('oppen'); a.innerHTML = '';
  was?.opts.onClose?.();
  guide.check();
}
export const sheetOpen = (name) => !!cur && (!name || cur.name === name);
const rerender = () => cur?.render();

// ---------- ny klubb ----------
export function newClubScreen(G) {
  let kit = 0, name = t(MY_NAMES[0], MY_NAMES[0]);
  const root = ui();
  root.innerHTML = '';
  sheet(t('Din nya klubb', 'Your new club'), 'boll', (acts) => {
    acts.kit = (el) => { kit = +el.dataset.i; play('click'); rerender(); setTimeout(() => $('#klubbnamn')?.focus?.(), 0); };
    acts.start = () => {
      const v = ($('#klubbnamn')?.value || '').trim().slice(0, 18) || 'Pixel FC';
      play('star'); closeSheet();
      G.newClub({ name: v, kit: MY_KITS[kit], crest: [kit % 3, kit] });
    };
    return `<p>${t('Du tar över en liten byklubb som spelar på en lerig äng. Bygg arenan, träna laget och se varje match – hela vägen till Pixelligan!', 'You take over a tiny village club playing on a muddy meadow. Build the stadium, train the team and watch every match – all the way to the Pixel League!')}</p>
      <p><b>${t('Klubbens namn', 'Club name')}</b><br><input id="klubbnamn" maxlength="18" value="${esc(name)}" style="font:inherit;font-size:18px;width:100%;padding:8px;border:3px solid #7c4a2a;background:#fff8ec;color:#4a2c1e;user-select:text;-webkit-user-select:text"></p>
      <p><b>${t('Dräkt', 'Kit')}</b></p>
      <div class="grid2" style="grid-template-columns:repeat(3,1fr)">${MY_KITS.map((k, i) => `<button class="kort ${i === kit ? 'akt' : ''}" data-act="kit" data-i="${i}">${crest(k, [i % 3, i], 3)}</button>`).join('')}</div>
      <p class="mitt"><button class="knapp gron" data-act="start" style="width:100%;min-height:56px;font-size:20px">${icon('boll')} ${t('Starta klubben', 'Start the club')}</button></p>`;
  }, { noClose: true, name: 'ny' });
  $('#klubbnamn')?.addEventListener('input', (e) => { name = e.target.value; });
}

// ---------- startskärmen ----------
export function mountClub(G) {
  ensureLayers();
  const root = ui();
  root.innerHTML = `
  <div id="hud">
    <div class="chip klubbrad" data-g="klubb"><span id="h-crest"></span><span style="min-width:0"><div class="namn" id="h-namn"></div><div class="serie" id="h-serie"></div></span></div>
    <div class="chip" id="h-kassa">${icon('mynt')}<span></span></div>
    <div class="chip" id="h-fans">${icon('hjarta')}<span></span></div>
  </div>
  <div id="sidoknappar" class="v">
    <button class="rund" id="b-gava" data-g="gava">${icon('gava')}<span>${t('Gåva', 'Gift')}</span></button>
    <button class="rund" id="b-butik" data-g="butik">${icon('butik')}<span>${t('Butik', 'Shop')}</span></button>
    <button class="rund" id="b-kassa" data-g="kassaskap">${icon('kassa')}<span id="b-kassa-n"></span></button>
  </div>
  <div id="sidoknappar" class="h">
    <button class="rund" id="b-inst" data-g="inst">${icon('kugghjul')}<span>${t('Meny', 'Menu')}</span></button>
    <button class="rund" id="b-fler" data-g="fler">${icon('fler')}<span>${t('Fler spel', 'More games')}</span></button>
  </div>
  <div id="bott">
    <button class="knapp gron" id="spela" data-g="spela"><span id="spela-t">${t('Spela match', 'Play match')}</span><small id="spela-s"></small><span class="kondbar"><i id="spela-k"></i></span></button>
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
      tabell: () => openTabell(G), gava: () => openGava(G), butik: () => openShop(G, null, 'hud'), inst: () => openSettings(G), fler: () => openFler(G),
      kassaskap: () => collect(G), klubb: () => openTabell(G) })[k]?.();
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
function playPressed(G) {
  const nm = G0.nextMatch(G.S);
  if (nm.type === 'seasonEnd') { seasonEnd(G); return; }
  const fit = G0.teamFit(G.S);
  if (fit < 0.8 && !G._tiredOk) {
    sheet(t('Laget är trött', 'The team is tired'), 'blixt', (acts) => {
      acts.ja = () => { closeSheet(); G._tiredOk = true; G.playMatch(); G._tiredOk = false; };
      acts.byt = () => { G0.autoLineup(G.S); G.persist(); closeSheet(); G.playMatch(); };
      const left = G0.restedAt(G.S) - Date.now();
      return `<p>${t('Elvan har {p} % kondition. Trötta spelare springer långsammare och tappar bollen. Om {tid} är laget utvilat.', 'Your XI is at {p}% fitness. Tired players run slower and lose the ball. The team is rested in {tid}.', { p: pct(fit), tid: fmtTime(left) })}</p>
      <p><button class="knapp gul" data-act="byt" style="width:100%">${icon('troja')} ${t('Ställ upp de piggaste och spela', 'Pick the freshest and play')}</button></p>
      <p><button class="knapp" data-act="ja" style="width:100%">${icon('spela')} ${t('Spela ändå', 'Play anyway')}</button></p>`;
    }, { name: 'trott' });
    return;
  }
  G.playMatch();
}
function collect(G) {
  const n = G0.collectPending(G.S);
  if (n > 0) { play('cash'); G.club.puff(107, 270, n); toast(t('+{n} till kassan', '+{n} to the bank', { n: num(n) })); G.persist(); refresh(G); }
  else toast(G0.incomePerHour(G.S) > 0 ? t('Kassaskåpet fylls på varje timme', 'The safe fills up every hour') : t('Bygg kiosk, klubbhus eller fanshop för att tjäna pengar varje timme', 'Build a kiosk, clubhouse or fan shop to earn money every hour'));
}
export function tapPlace(G, hit, wx, wy) {
  play('click');
  if (hit === 'plan') { openLaget(G); return; }
  if ((hit === 'kiosk' || hit === 'klubbhus' || hit === 'butik') && G.S.pending >= 1) { collect(G); return; }
  openBygg(G, hit);
}
export function refresh(G) {
  const S = G.S; if (!S || !$('#hud')) return;
  const set = (id, v) => { const el = document.getElementById(id); if (el && el.innerHTML !== v) el.innerHTML = v; };
  set('h-crest', crest(S.club.kit, S.club.crest, 2));
  set('h-namn', esc(S.club.name));
  set('h-serie', `${divName(S.div)} · ${ordinal(G0.myPos(S))}`);
  set('h-kassa', `${icon('mynt')}<span>${num(S.cash)}</span>`);
  set('h-fans', `${icon('hjarta')}<span>${num(S.fans)}</span>`);
  const nm = G0.nextMatch(S);
  if (nm.type === 'seasonEnd') { set('spela-t', t('Säsongen är slut', 'Season over')); set('spela-s', t('Se tabellen och starta nästa säsong', 'See the table and start next season')); }
  else {
    const opp = G0.teamById(S, nm.opp);
    set('spela-t', nm.type === 'cup' ? t('Spela cupmatch', 'Play cup match') : t('Spela match', 'Play match'));
    set('spela-s', `${nm.type === 'cup' ? t('Cupen', 'Cup') + ' · ' + [t('kvartsfinal', 'quarter-final'), t('semifinal', 'semi-final'), t('final', 'final')][nm.cupRound] : t('Omgång {n}/{m}', 'Round {n}/{m}', { n: S.round + 1, m: G0.ROUNDS })} · ${nm.home ? t('hemma mot', 'home vs') : t('borta mot', 'away at')} ${esc(opp?.name)}`);
  }
  const k = document.getElementById('spela-k'); if (k) k.style.width = pct(G0.teamFit(S)) + '%';
  const dot = (id, on) => { const el = document.getElementById(id); if (!el) return; const has = el.querySelector('.prick'); if (on && !has) el.insertAdjacentHTML('beforeend', '<i class="prick"></i>'); if (!on && has) has.remove(); };
  dot('b-gava', giftReady());
  dot('f-traning', !S.training || G0.trainingDone(S));
  dot('f-varva', S.youth.list.length > 0);
  dot('f-bygg', G0.BUILD_ORDER.some((b) => { const I = G0.buildInfo(S, b); return !I.max && !I.locked && I.canAfford && I.lvl < 1; }));
  dot('b-butik', offerActive());
  const kas = document.getElementById('b-kassa');
  if (kas) { kas.style.display = G0.incomePerHour(S) > 0 ? '' : 'none'; set('b-kassa-n', num(Math.floor(S.pending))); dot('b-kassa', G0.pendingFull(S) || S.pending > G0.incomePerHour(S)); }
}

// ---------- Laget ----------
export function openLaget(G, tab = 'trupp') {
  const S = G.S;
  let pickSlot = -1;
  sheet(t('Laget', 'Team'), 'troja', (acts) => {
    acts.tab = (el) => { tab = el.dataset.t; pickSlot = -1; play('click'); rerender(); };
    acts.spelare = (el) => openPlayer(G, +el.dataset.id, () => openLaget(G, tab));
    acts.form = (el) => { G0.setFormation(S, el.dataset.f); G.persist(); play('click'); rerender(); };
    acts.tac = (el) => { S.tactic = el.dataset.t; G.persist(); play('click'); rerender(); };
    acts.auto = () => { G0.autoLineup(S); G.persist(); play('place'); toast(t('Bästa elvan är vald', 'Best XI picked')); rerender(); };
    acts.slot = (el) => { pickSlot = +el.dataset.i === pickSlot ? -1 : +el.dataset.i; play('click'); rerender(); };
    acts.in = (el) => { if (pickSlot < 0) return; G0.swapLineup(S, pickSlot, +el.dataset.id); pickSlot = -1; G.persist(); play('place'); rerender(); };
    const tabs = `<div class="flikar">${[['trupp', t('Trupp', 'Squad')], ['elva', t('Uppställning', 'Line-up')], ['taktik', t('Taktik', 'Tactics')]].map(([k, n]) => `<button id="lt-${k}" class="${tab === k ? 'akt' : ''}" data-act="tab" data-t="${k}">${n}</button>`).join('')}</div>`;
    if (tab === 'trupp') {
      const rows = S.squad.slice().sort((a, b) => 'GDMF'.indexOf(a.pos[0]) - 'GDMF'.indexOf(b.pos[0]) || ovr(b) - ovr(a));
      return tabs + `<p class="liten">${t('{n} spelare · styrka {s} · löner {w} per match', '{n} players · rating {s} · wages {w} per match', { n: S.squad.length, s: G0.squadStr(S), w: num(G0.wageBill(S)) })}</p>` +
        rows.map((p) => playerRow(S, p, `data-act="spelare" data-id="${p.id}"`)).join('');
    }
    if (tab === 'elva') {
      const sl = slots(S.formation), xi = G0.lineupPlayers(S);
      const bench = S.squad.filter((p) => !S.lineup.includes(p.id)).sort((a, b) => ovr(b) - ovr(a));
      return tabs + `<div class="flikar">${FORMATION_IDS.map((f) => `<button class="${S.formation === f ? 'akt' : ''}" data-act="form" data-f="${f}">${f}</button>`).join('')}</div>
        <p class="liten">${pickSlot < 0 ? t('Tryck på en plats för att byta spelare.', 'Tap a position to change player.') : t('Välj vem som ska in.', 'Choose who comes in.')} <button class="knapp liten" data-act="auto">${t('Bästa elvan', 'Best XI')}</button></p>` +
        sl.map((s, i) => { const p = xi[i]; return `<div class="rad" data-act="slot" data-i="${i}" style="${pickSlot === i ? 'background:rgba(246,208,80,.5)' : ''}"><span class="pos ${s.pos}">${posName(s.pos)}</span>${p ? `<img class="px" src="${portraitUrl(S.club.kit, p.look)}" width="32" height="32"><span class="txt"><b>${esc(shortName(p))}${p.pos !== s.pos ? ` <small style="display:inline;color:#c23e3a">(${posName(p.pos)})</small>` : ''}</b></span>${fitBar(p.fit)}<span class="ovr ${p.gold ? 'guld' : ''}">${ovr({ ...p, pos: s.pos })}</span>` : `<span class="txt">–</span>`}</div>`; }).join('') +
        (pickSlot >= 0 ? `<p><b>${t('Bänken', 'Bench')}</b></p>` + bench.map((p) => playerRow(S, p, `data-act="in" data-id="${p.id}"`)).join('') : '');
    }
    // taktik
    return tabs + `<p>${t('Taktiken gäller från avspark. I halvtid kan du ändra den.', 'Tactics apply from kick-off. You can change them at half-time.')}</p>` +
      ['def', 'bal', 'att'].map((k) => `<div class="rad"><span class="txt"><b>${icon(TACI[k])} ${t(...TACN[k])}</b><small>${t(...({ def: ['Djupare försvar, färre skott emot – och färre egna.', 'Deeper defence, fewer shots against – and fewer of your own.'], bal: ['Som vanligt.', 'The usual.'], att: ['Högt upp, fler skott – men öppet bakåt.', 'High up, more shots – but open at the back.'] })[k])}</small></span><button class="knapp ${S.tactic === k ? 'gron' : ''} liten" data-act="tac" data-t="${k}">${S.tactic === k ? '✓' : t('Välj', 'Pick')}</button></div>`).join('');
  }, { name: 'laget' });
}
function playerRow(S, p, attr) {
  return `<div class="rad" ${attr}><span class="pos ${p.pos}">${posName(p.pos)}</span><img class="px" src="${portraitUrl(S.club.kit, p.look)}" width="32" height="32"><span class="txt"><b>${p.gold ? icon('guld', 1) + ' ' : ''}${esc(fullName(p))}</b><small>${t('{a} år', 'age {a}', { a: p.age })} · ${t('form', 'form')} ${formTxt(p.form)}${S.lineup.includes(p.id) ? ' · ' + t('i elvan', 'in XI') : ''}</small></span>${fitBar(p.fit ?? 1)}<span class="ovr ${p.gold ? 'guld' : ''}">${ovr(p)}</span></div>`;
}
function attrBars(p) {
  const A = [['att', t('Avslut', 'Shooting')], ['pas', t('Passning', 'Passing')], ['def', t('Försvar', 'Defending')], ['spd', t('Fart', 'Pace')]];
  if (p.pos === 'GK') A.unshift(['gk', t('Målvakt', 'Goalkeeping')]);
  return A.map(([k, n]) => `<div class="rad" style="padding:3px 4px"><span class="txt">${n}</span><span class="bar" style="width:120px"><i style="width:${Math.round(p[k])}%"></i></span><b style="min-width:30px;text-align:right">${Math.round(p[k])}</b></div>`).join('');
}
function openPlayer(G, id, back) {
  const S = G.S, p = S.squad.find((q) => q.id === id); if (!p) return;
  sheet(fullName(p), null, (acts) => {
    acts.salj = () => {
      if (!G0.sell(S, id)) { play('fel'); toast(S.squad.length <= G0.SQUAD_MIN ? t('Truppen behöver minst {n} spelare', 'The squad needs at least {n} players', { n: G0.SQUAD_MIN }) : t('Klubben behöver en målvakt', 'The club needs a keeper')); return; }
      play('cash'); G.persist(); toast(t('Såld för {n}', 'Sold for {n}', { n: num(G0.sellPrice(p)) })); back();
    };
    acts.tillbaka = () => back();
    return `<div class="rad"><img class="px" src="${portraitUrl(S.club.kit, p.look, 4)}" width="64" height="64"><span class="txt"><b>${posName(p.pos)} · ${t('{a} år', 'age {a}', { a: p.age })}</b><small>${t('Potential', 'Potential')} ${Math.round(p.pot)} · ${t('mål', 'goals')} ${p.goals} · ${t('matcher', 'games')} ${p.apps}</small><small>${t('Lön {w} per match', 'Wage {w} per match', { w: num(wage(p)) })}</small></span><span class="ovr ${p.gold ? 'guld' : ''}" style="font-size:22px;height:40px">${ovr(p)}</span></div>
      ${attrBars(p)}
      <div class="rad"><span class="txt">${t('Kondition', 'Fitness')}</span>${fitBar(p.fit ?? 1)}<b>${pct(p.fit ?? 1)} %</b></div>
      <p class="grid2"><button class="knapp" data-act="tillbaka">${t('Tillbaka', 'Back')}</button><button class="knapp rod" data-act="salj">${icon('mynt')} ${t('Sälj {n}', 'Sell {n}', { n: num(G0.sellPrice(p)) })}</button></p>`;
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
      toast(t('{n} spelare blev bättre!', '{n} players improved!', { n: r.up.length }));
      rerender();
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

// ---------- Värva ----------
export function openVarva(G, tab = 'lista') {
  const S = G.S;
  S._scout = G.scout(); G0.refreshDaily(S);
  sheet(t('Värva', 'Transfers'), 'scout', (acts) => {
    acts.tab = (el) => { tab = el.dataset.t; play('click'); rerender(); };
    acts.kop = (el) => {
      const id = +el.dataset.id, from = el.dataset.from;
      if (S.squad.length >= G0.SQUAD_MAX) { play('fel'); toast(t('Truppen är full ({n}). Sälj någon först.', 'Squad is full ({n}). Sell someone first.', { n: G0.SQUAD_MAX })); return; }
      if (!G0.sign(S, id, from)) { play('fel'); toast(t('Kassan räcker inte', 'Not enough money')); return; }
      play('buy'); G.persist(); G.st8('varvning'); if (S.stats.signed === 1) G.st8('forsta_varvning');
      toast(t('Välkommen till klubben!', 'Welcome to the club!')); rerender(); refresh(G);
    };
    acts.scout = () => openShop(G, 'scout', 'varva');
    const tabs = `<div class="flikar"><button class="${tab === 'lista' ? 'akt' : ''}" data-act="tab" data-t="lista">${t('Transferlistan', 'Transfer list')}</button><button class="${tab === 'akademi' ? 'akt' : ''}" data-act="tab" data-t="akademi">${t('Akademin', 'Academy')}${S.youth.list.length ? ' •' : ''}</button></div>`;
    const card = (p, from) => { const price = from === 'youth' ? 0 : value(p); return `<div class="rad"><span class="pos ${p.pos}">${posName(p.pos)}</span><img class="px" src="${portraitUrl({ shirt: 0xd8c8ac, shirt2: 0xfff8ec, shorts: 0xfff8ec, socks: 0xd8c8ac, pattern: 'plain' }, p.look)}" width="32" height="32"><span class="txt"><b>${p.gold ? icon('guld', 1) + ' ' : ''}${esc(fullName(p))}</b><small>${t('{a} år', 'age {a}', { a: p.age })} · ${t('potential', 'potential')} ${Math.round(p.pot)} · ${t('lön', 'wage')} ${num(wage(p))}</small></span><span class="ovr ${p.gold ? 'guld' : ''}">${ovr(p)}</span><button class="knapp ${S.cash >= price ? 'gron' : 'av'} liten" data-act="kop" data-id="${p.id}" data-from="${from}">${price ? num(price) : t('Gratis', 'Free')}</button></div>`; };
    if (tab === 'lista') {
      return tabs + `<p class="liten">${t('Nya spelare varje dag. Din sämsta i elvan har {o}.', 'New players every day. Your weakest starter is rated {o}.', { o: Math.min(...G0.lineupPlayers(S).map(ovr)) })}</p>` +
        (S.transfers.list.length ? S.transfers.list.map((p) => card(p, 'transfers')).join('') : `<p class="tom">${t('Alla är värvade. Nya spelare kommer i morgon.', 'All signed. New players arrive tomorrow.')}</p>`) +
        (!G.scout() ? `<p class="mitt"><button class="knapp gul liten" data-act="scout">${icon('scout')} ${t('Scoutnätverket: 9 spelare och en guldspelare varje dag', 'Scout Network: 9 players and a gold player every day')}</button></p>` : '');
    }
    if (!S.buildings.akademi) return tabs + `<p class="tom">${icon('akademi', 3)}<br>${t('Bygg en ungdomsakademi så kommer en ny talang varje dag – gratis.', 'Build a youth academy and a new talent arrives every day – for free.')}</p>`;
    return tabs + (S.youth.list.length ? S.youth.list.map((p) => card(p, 'youth')).join('') : `<p class="tom">${t('Dagens talang är redan värvad. En ny kommer i morgon.', "Today's talent is signed. A new one arrives tomorrow.")}</p>`);
  }, { name: 'varva' });
}

// ---------- Bygg ----------
export function openBygg(G, focus = null) {
  const S = G.S;
  sheet(t('Bygg', 'Build'), 'hammare', (acts) => {
    acts.bygg = (el) => {
      const k = el.dataset.k;
      if (!G0.build(S, k)) { play('fel'); const I = G0.buildInfo(S, k); toast(I.locked ? t('Kräver {d}', 'Requires {d}', { d: divName(I.need) }) : t('Kassan räcker inte', 'Not enough money')); return; }
      play('build'); G.persist(); G.st8('bygge'); if (S.stats.built === 1) G.st8('forsta_bygge');
      if (S.stats.built === 1 || S.buildings[k] >= 3) G.happy('bygge');
      toast(t('{b} nivå {n}!', '{b} level {n}!', { b: t(...BN[k]), n: S.buildings[k] }));
      rerender(); refresh(G);
    };
    const order = focus ? [focus, ...G0.BUILD_ORDER.filter((k) => k !== focus)] : G0.BUILD_ORDER;
    return `<p class="liten">${t('Kassa {c} · intäkt {h} per timme · {a} platser', 'Bank {c} · income {h} per hour · {a} seats', { c: num(S.cash), h: num(G0.incomePerHour(S)), a: num(G0.capacity(S)) })}</p>` +
      order.map((k) => {
        const I = G0.buildInfo(S, k);
        const stars = '★'.repeat(I.lvl) + '☆'.repeat(5 - I.lvl);
        const btn = I.max ? `<span class="liten">${t('Max', 'Max')}</span>` : I.locked ? `<span class="lasrad">${icon('las', 1)} ${esc(divName(I.need))}</span>` : `<button class="knapp ${I.canAfford ? 'gron' : 'av'} liten" id="by-${k}" data-act="bygg" data-k="${k}">${icon('mynt', 1)} ${num(I.cost)}</button>`;
        return `<div class="rad" style="${focus === k ? 'background:rgba(246,208,80,.4)' : ''}"><span>${icon(G0.BUILDINGS[k].icon)}</span><span class="txt"><b>${t(...BN[k])} <span style="color:#a87020">${stars}</span></b><small>${t(...BD[k])}</small></span>${btn}</div>`;
      }).join('');
  }, { name: 'bygg' });
}

// ---------- Tabell ----------
export function openTabell(G, tab = 'tabell') {
  const S = G.S;
  sheet(divName(S.div), 'tabell', (acts) => {
    acts.tab = (el) => { tab = el.dataset.t; play('click'); rerender(); };
    acts.slut = () => { closeSheet(); seasonEnd(G); };
    const tabs = `<div class="flikar">${[['tabell', t('Tabell', 'Table')], ['schema', t('Matcher', 'Fixtures')], ['cup', t('Cupen', 'Cup')], ['hist', t('Historik', 'History')]].map(([k, n]) => `<button class="${tab === k ? 'akt' : ''}" data-act="tab" data-t="${k}">${n}</button>`).join('')}</div>`;
    const name = (id) => esc(G0.teamById(S, id)?.name ?? '?');
    if (tab === 'tabell') {
      const tb = G0.sortedTable(S);
      return tabs + `<table class="tabell"><tr><th>#</th><th style="text-align:left">${t('Lag', 'Team')}</th><th>${t('S', 'P')}</th><th>${t('+/-', 'GD')}</th><th>${t('P', 'Pts')}</th></tr>` +
        tb.map((r, i) => `<tr class="${r.id === 'me' ? 'jag' : ''} ${i < 2 && S.div > 0 ? 'upp' : ''} ${i === tb.length - 1 && S.div < 4 ? 'ner' : ''}"><td>${i + 1}</td><td class="lag">${name(r.id)}</td><td>${r.p}</td><td>${r.gf - r.ga > 0 ? '+' : ''}${r.gf - r.ga}</td><td><b>${r.pts}</b></td></tr>`).join('') + '</table>' +
        `<p class="liten">${S.div > 0 ? t('Topp 2 går upp till {d}.', 'Top 2 go up to {d}.', { d: divName(S.div - 1) }) : t('Vinn Pixelligan!', 'Win the Pixel League!')} ${S.div < 4 ? t('Sist åker ur.', 'Bottom goes down.') : ''}</p>` +
        (G0.nextMatch(S).type === 'seasonEnd' ? `<p><button class="knapp gron" data-act="slut" style="width:100%">${icon('pokal')} ${t('Avsluta säsongen', 'Finish the season')}</button></p>` : '');
    }
    if (tab === 'schema') {
      return tabs + S.fixtures.map((rd, i) => { const f = rd.find((m) => m.h === 'me' || m.a === 'me'); const me = f.h === 'me'; const s = f.s; const res = s ? (me ? s : [s[1], s[0]]) : null; const col = res ? (res[0] > res[1] ? '#4c8a36' : res[0] < res[1] ? '#c23e3a' : '#a87020') : ''; return `<div class="rad" style="${i === S.round ? 'background:rgba(246,208,80,.4)' : ''}"><span class="liten" style="min-width:26px">${i + 1}</span><span class="txt">${me ? t('Hemma', 'Home') : t('Borta', 'Away')} · ${name(me ? f.a : f.h)}</span><b style="color:${col}">${res ? `${res[0]}–${res[1]}` : ''}</b></div>`; }).join('');
    }
    if (tab === 'cup') {
      const c = S.cup;
      return tabs + `<p>${t('Bycupen: tre matcher till pokalen. Spelas efter omgång 4, 8 och 12.', 'The Village Cup: three games to the trophy. Played after rounds 4, 8 and 12.')}</p>` +
        [t('Kvartsfinal', 'Quarter-final'), t('Semifinal', 'Semi-final'), t('Final', 'Final')].map((n, i) => `<div class="rad"><span>${icon(i === 2 ? 'pokal' : 'boll')}</span><span class="txt"><b>${n}</b><small>${t('Efter omgång {n}', 'After round {n}', { n: G0.CUP_AFTER[i] })}</small></span><b>${c.round > i ? '✓' : !c.alive && c.round === i ? '✕' : ''}</b></div>`).join('') +
        `<p class="mitt">${c.won ? t('Du vann cupen!', 'You won the cup!') : c.alive ? t('Nästa: {l}', 'Next: {l}', { l: name(c.opp) }) : t('Utslagna i år.', 'Knocked out this year.')}</p>`;
    }
    return tabs + (S.history.length ? S.history.slice().reverse().map((h) => `<div class="rad"><span class="txt"><b>${t('Säsong {n}', 'Season {n}', { n: h.season })}</b><small>${divName(h.div)}</small></span><b>${ordinal(h.pos)}</b>${h.cup ? icon('pokal') : ''}</div>`).join('') : `<p class="tom">${t('Första säsongen pågår.', 'First season in progress.')}</p>`) +
      `<p class="liten">${t('Vinster {w} · oavgjorda {d} · förluster {l} · mål {gf}–{ga}', 'Wins {w} · draws {d} · losses {l} · goals {gf}–{ga}', { w: S.stats.wins, d: S.stats.draws, l: S.stats.losses, gf: S.stats.gf, ga: S.stats.ga })}</p>`;
  }, { name: 'tabell' });
}

// ---------- Butik ----------
export function openShop(G, focus = null, from = 'annat') {
  G.st8('butik_oppnad'); G.st8('butik_oppnad:' + from);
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
    clearInterval(timer); if (offerActive()) timer = setInterval(() => { if (!sheetOpen('butik')) return clearInterval(timer); const el = $('#erbj-tid'); if (el) el.textContent = fmtLeft(offerLeft()); }, 1000);
    const row = (k) => {
      const P = PRODUCTS[k], own = P.once && owns(k);
      const badge = k === 'allt' ? `<small style="display:inline;background:#a87020;color:#fff0a0;padding:0 4px">${t('Bästa köp', 'Best value')}</small>` : k === 'starter' ? `<small style="display:inline;background:#c23e3a;color:#fff8ec;padding:0 4px">${t('Populärast', 'Most popular')}</small>` : '';
      return `<div class="rad" style="${focus === k ? 'background:rgba(246,208,80,.45)' : ''}${k === 'allt' ? ';padding:10px 4px' : ''}"><span>${icon(P.icon, k === 'allt' ? 3 : 2)}</span><span class="txt"><b>${t(...P.name)} ${badge}</b><small>${t(...P.desc)}</small></span>${own ? `<b style="color:#4c8a36">✓ ${t('Ditt', 'Owned')}</b>` : `<button class="knapp gron liten" data-act="kop" data-k="${k}">${esc(priceText(k))}</button>`}</div>`;
    };
    return (offerActive() ? `<div class="panel mork mitt" style="margin-bottom:6px">${icon('stjarna')} <b>${t('Erbjudande: Startpaketet + 5 000 extra', 'Offer: Starter Pack + 5,000 extra')}</b><br><small>${t('Gäller i', 'Ends in')} <span id="erbj-tid">${fmtLeft(offerLeft())}</span></small></div>` : '') +
      ORDER.filter((k) => sold(k)).map(row).join('') +
      `<p class="mitt"><button class="knapp liten" data-act="aterstall">${t('Återställ köp', 'Restore purchases')}</button></p><p class="liten mitt">${t('Engångsköp och kassor – inga prenumerationer. Köpen följer ditt Apple-konto.', 'One-time purchases and purses – no subscriptions. Purchases follow your Apple account.')}</p>`;
  }, { name: 'butik', onClose: () => clearInterval(timer) });
}

// ---------- Dagens gåva ----------
export function openGava(G) {
  const S = G.S;
  sheet(t('Dagens gåva', "Today's gift"), 'gava', (acts) => {
    acts.ta = () => {
      const p = claim(S); if (!p) return;
      play('gift'); G.persist(); G.st8('gava');
      toast(t('+{n} till kassan', '+{n} to the bank', { n: num(p.kr) }) + (p.fans ? ' · ' + t('+{n} supportrar', '+{n} fans', { n: p.fans }) : '') + (p.rest ? ' · ' + t('laget utvilat', 'team rested') : ''));
      rerender(); refresh(G);
    };
    const pv = preview(Date.now(), S.div), ready = giftReady(), ix = gv.ix % 7;
    return `<p class="mitt">🔥 ${t('{n} dagar i rad', '{n} days in a row', { n: streakNow() })} ${pv.bonus ? `· +${Math.round(pv.bonus * 100)} %` : ''}</p>
      <div class="dagskort">${CARDS.map((c, i) => { const taken = i < ix || (!ready && i === (ix + 6) % 7 && i === ix - 1); const now = i === ix; return `<div class="kort ${now && ready ? 'akt' : ''} ${i < ix ? 'tagen' : ''} ${i === 6 ? 'sjua' : ''}"><b>${t('Dag {n}', 'Day {n}', { n: i + 1 })}</b>${icon(c.kind === 'mystery' ? 'gava' : c.kind === 'big' ? 'pokal' : 'mynt')}<small>${c.kind === 'mystery' ? '?' : num(c.kr * ([6, 4, 2.6, 1.6, 1][S.div]))}</small></div>`; }).join('')}</div>
      <p>${ready ? `<button class="knapp gron" id="gava-ta" data-act="ta" style="width:100%;min-height:56px">${icon('gava')} ${t('Ta emot {n}', 'Collect {n}', { n: num(pv.kr) })}</button>` : `<span class="tom" style="display:block">${t('Kom tillbaka i morgon för nästa gåva!', 'Come back tomorrow for the next gift!')}</span>`}</p>
      <p class="liten">${t('En missad dag tar inte bort något – bara bonusen för dagar i rad.', 'Missing a day loses nothing – only the streak bonus.')}</p>`;
  }, { name: 'gava' });
}

// ---------- Inställningar ----------
export function openSettings(G) {
  sheet(t('Meny', 'Menu'), 'kugghjul', (acts) => {
    acts.ljud = () => { setMuted(!isMuted()); rerender(); };
    acts.musik = () => { setMusicOff(!isMusicOff()); if (!isMusicOff()) music('meny'); rerender(); };
    acts.notis = () => { setNotis(!notisOn()); rerender(); };
    acts.sprak = (el) => setLang(el.value || el.dataset.l);
    acts.guide = () => { closeSheet(); guide.restart(G); };
    acts.dela = () => { G.st8('dela'); window.flerspel8?.dela({ id: APP_STORE_ID, text: t('Spela Pixel FC med mig – bygg en fotbollsklubb och se varje match!', 'Play Pixel FC with me – build a football club and watch every match!') }).then((r) => r === 'kopierad' && toast(t('Länken är kopierad', 'Link copied'))); };
    acts.betyg = () => { if (APP_STORE_ID) window.open(`https://apps.apple.com/app/id${APP_STORE_ID}?action=write-review`, '_blank'); };
    acts.butik = () => openShop(G, null, 'meny');
    acts.fler = () => openFler(G);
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
      <div class="rad"><span>${icon('musik')}</span><span class="txt"><b>${t('Musik', 'Music')}</b></span><button class="knapp liten ${isMusicOff() ? '' : 'gron'}" data-act="musik">${onoff(!isMusicOff())}</button></div>
      <div class="rad"><span>${icon('notis')}</span><span class="txt"><b>${t('Notiser', 'Notifications')}</b><small>${t('Utvilat lag, full kassa, dagens gåva', 'Team rested, safe full, daily gift')}</small></span><button class="knapp liten ${notisOn() ? 'gron' : ''}" data-act="notis">${onoff(notisOn())}</button></div>
      <div class="rad"><span>${icon('sprak')}</span><span class="txt"><b>${t('Språk', 'Language')}</b></span><select data-act="sprak" onchange="this.click()" style="font:inherit;font-size:15px;padding:6px;background:#fff8ec;color:#4a2c1e;border:3px solid #7c4a2a">${SPRAK.map((s) => `<option value="${s.id}" ${s.id === LANG ? 'selected' : ''}>${s.namn}</option>`).join('')}</select></div>
      <div class="grid2" style="margin-top:6px">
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
const lastWord = { t: 0 };
export function mountMatch(G) {
  const { M } = G.match;
  closeSheet();
  const meta = M.meta;
  const root = ui();
  const home = meta.home;
  root.innerHTML = `
  <div id="mhud">
    <div class="tavla"><span class="lagn h">${esc(home ? G.S.club.name : meta.oppName)}</span><span class="res" id="m-res">0–0</span><span class="lagn">${esc(home ? meta.oppName : G.S.club.name)}</span><span class="min" id="m-min">1'</span></div>
    <div id="kommentar">${meta.type === 'cup' ? t('Cupmatch!', 'Cup match!') + ' ' : ''}${t('Avspark!', 'Kick-off!')}</div>
  </div>
  <div id="mbott">
    <button class="knapp" id="m-taktik" data-m="taktik">${icon('visselpipa', 1)} ${t('Taktik', 'Tactics')}</button>
    <button class="knapp" id="m-fart" data-m="fart">${icon('snabb', 1)} <span>×1</span></button>
    <button class="knapp" id="m-slut" data-m="slut">${t('Till slut', 'Skip')} ▶▶</button>
  </div>`;
  root.onclick = (e) => {
    const el = e.target.closest('[data-m]'); if (!el) return;
    play('click');
    const V = G.match?.V; if (!V) return;
    if (el.dataset.m === 'fart') { V.speed = V.speed === 1 ? 2 : V.speed === 2 ? 4 : 1; el.querySelector('span').textContent = '×' + V.speed; }
    if (el.dataset.m === 'taktik') tacticsSheet(G, false);
    if (el.dataset.m === 'slut') {
      // räkna fram resten (samma motor, samma resultat som om man tittat)
      playAll(G.match.M, { onHalf: () => {} });
      V.lastEv = Math.max(0, G.match.M.events.length - 1);
      $('#kommentar').textContent = t('Slutsignal', 'Full time');
    }
  };
  music(null);
  // avspark, och publiken låter mer ju fler platser arenan har (100 platser = svagt sorl, 3 000+ = full arena)
  play('whistle');
  loop('publik', Math.min(1, 0.35 + G0.capacity(G.S) / 4000));
  lastWord.t = 0;
}
function tacticsSheet(G, half) {
  const { M, V } = G.match;
  const S = G.S, me = M.teams[0];
  const prevSpeed = V.speed; V.speed = 0;
  let out = -1;
  sheet(half ? t('Halvtid', 'Half-time') : t('Taktik', 'Tactics'), 'visselpipa', (acts) => {
    acts.tac = (el) => { me.tactic = el.dataset.t; S.tactic = el.dataset.t; play('click'); rerender(); };
    acts.ut = (el) => { out = +el.dataset.i === out ? -1 : +el.dataset.i; play('click'); rerender(); };
    acts.in = (el) => {
      const np = S.squad.find((p) => p.id === +el.dataset.id); if (out < 0 || !np) return;
      if (substitute(M, 0, out, np)) { play('place'); toast(t('Byte: {n} in', 'Sub: {n} on', { n: shortName(np) })); out = -1; rerender(); }
    };
    acts.vidare = () => closeSheet();
    const st = M.stats;
    const onPitch = new Set(M.pl.filter((s) => s.team === 0).map((s) => s.p.id));
    const bench = S.squad.filter((p) => !onPitch.has(p.id) && !(M.subbed || []).includes(p.id)).sort((a, b) => ovr(b) - ovr(a));
    return (half ? `<p class="mitt stor">${M.score[0]}–${M.score[1]}</p><p class="mitt liten">${t('Skott {a}–{b} · på mål {c}–{d}', 'Shots {a}–{b} · on target {c}–{d}', { a: st[0].shots, b: st[1].shots, c: st[0].onT, d: st[1].onT })}</p>` : '') +
      `<div class="flikar">${['def', 'bal', 'att'].map((k) => `<button class="${me.tactic === k ? 'akt' : ''}" data-act="tac" data-t="${k}">${t(...TACN[k])}</button>`).join('')}</div>
      <p><b>${t('Byten kvar: {n}', 'Subs left: {n}', { n: M.subsLeft[0] })}</b> <span class="liten">${out < 0 ? t('Tryck på en spelare som ska ut.', 'Tap a player to take off.') : t('Välj vem som ska in.', 'Choose who comes on.')}</span></p>` +
      M.pl.filter((s) => s.team === 0).map((s) => `<div class="rad" data-act="ut" data-i="${s.i}" style="${out === s.i ? 'background:rgba(246,208,80,.5)' : ''}"><span class="pos ${s.slot.pos}">${posName(s.slot.pos)}</span><span class="txt"><b>${esc(shortName(s.p))}</b></span>${fitBar(s.p.fit)}<span class="ovr">${Math.round(s.rating * 10) / 10}</span></div>`).join('') +
      (out >= 0 && M.subsLeft[0] > 0 ? `<p><b>${t('Bänken', 'Bench')}</b></p>` + bench.map((p) => `<div class="rad" data-act="in" data-id="${p.id}"><span class="pos ${p.pos}">${posName(p.pos)}</span><span class="txt"><b>${esc(shortName(p))}</b></span>${fitBar(p.fit ?? 1)}<span class="ovr">${ovr(p)}</span></div>`).join('') : '') +
      `<p><button class="knapp gron" data-act="vidare" style="width:100%;min-height:52px">${icon('spela')} ${half ? t('Andra halvlek', 'Second half') : t('Fortsätt', 'Continue')}</button></p>`;
  }, { name: 'taktik', onClose: () => { if (G.match) { G.match.V.speed = prevSpeed || 1; if (half) M.pauseHalf = false; } } });
}
export function matchTick(G) {
  const { M } = G.match;
  const meta = M.meta, home = meta.home;
  const s = home ? M.score : [M.score[1], M.score[0]];
  const r = $('#m-res'); if (r) r.textContent = `${s[0]}–${s[1]}`;
  const m = $('#m-min'); if (m) m.textContent = (M.state === 'half' ? t('HT', 'HT') : M.done ? t('Slut', 'FT') : matchMinute(M) + "'");
  if (M.pauseHalf && !G.match.halfShown) { G.match.halfShown = true; play('bell'); tacticsSheet(G, true); }
}
export function matchEvent(G, e) {
  const { M } = G.match;
  const mine = e.team === 0;
  const myName = G.S.club.name, opp = M.meta.oppName;
  let txt = null, big = false;
  switch (e.type) {
    case 'goal': txt = e.own ? t('Självmål! {lag} gör mål', 'Own goal! {lag} score', { lag: mine ? myName : opp }) : t('MÅL! {n}', 'GOAL! {n}', { n: e.name || (mine ? myName : opp) }); big = true; play(mine ? 'cheer' : 'ooh'); if (mine) G.st8('mal'); break;
    case 'shot': play('kick'); if (e.outcome === 'miss') { txt = t('{n} skjuter utanför', '{n} shoots wide', { n: e.name }); play('ooh', { delay: 0.4 }); } break;
    case 'save': txt = t('{n} räddar!', '{n} saves!', { n: e.name }); play('ooh'); break;
    case 'corner': txt = t('Hörna till {lag}', 'Corner to {lag}', { lag: mine ? myName : opp }); break;
    case 'half': txt = t('Halvtid', 'Half-time'); play('whistle'); break;
    case 'end': txt = t('Slutsignal!', 'Full time!'); play('fulltime'); break;
    case 'sub': txt = t('Byte: {a} ut, {b} in', 'Sub: {a} off, {b} on', { a: e.name, b: e.inName }); (M.subbed = M.subbed || []).push(e.pid); break;
    case 'tackle': if (Math.random() < 0.25) txt = t('Bra brytning av {n}', 'Great tackle by {n}', { n: e.name }); break;
    default: break;
  }
  if (!txt) return;
  if (!big && performance.now() - lastWord.t < 900 && !['half', 'end'].includes(e.type)) return;
  lastWord.t = performance.now() + (big ? 2000 : 0);
  const el = $('#kommentar'); if (!el) return;
  el.textContent = txt; el.className = big ? 'mal' : '';
}
export function matchFinal(G) { loop('publik', 0); G.endMatch(); }

// ---------- matchrapporten ----------
export function matchReport(G, R) {
  const S = G.S;
  const res = R.win ? t('Seger!', 'Victory!') : R.draw ? t('Oavgjort', 'Draw') : t('Förlust', 'Defeat');
  const sc = R.home ? R.score : [R.score[1], R.score[0]];
  const goals = R.events.filter((e) => e.type === 'goal');
  const mvp = R.ratings.slice().sort((a, b) => b.rating - a.rating)[0];
  const mvpP = S.squad.find((p) => p.id === mvp?.id);
  sheet(res, R.win ? 'pokal' : R.draw ? 'vag' : 'boll', (acts) => {
    acts.ok = () => closeSheet();
    const money = R.money;
    return `<p class="mitt stor">${esc(R.home ? S.club.name : R.oppName)} ${sc[0]}–${sc[1]} ${esc(R.home ? R.oppName : S.club.name)}</p>
      <div class="mal-lista">${goals.map((e) => `<div class="rad" style="padding:3px 4px">${icon('boll', 1)} <span class="txt">${e.min}' ${esc(e.name || '')}</span><small>${e.team === 0 ? esc(S.club.name) : esc(R.oppName)}</small></div>`).join('') || `<p class="tom">${t('Inga mål', 'No goals')}</p>`}</div>
      <p class="liten mitt">${t('Skott {a}–{b} · bollinnehav {p} %', 'Shots {a}–{b} · possession {p}%', { a: R.stats[0].shots, b: R.stats[1].shots, p: R.stats[0].possPct })}</p>
      ${mvpP ? `<div class="rad"><span>${icon('stjarna')}</span><span class="txt"><b>${t('Matchens lirare: {n}', 'Player of the match: {n}', { n: esc(fullName(mvpP)) })}</b><small>${t('Betyg {r}', 'Rating {r}', { r: mvp.rating })}</small></span></div>` : ''}
      ${R.type === 'cup' ? `<p class="mitt"><b>${R.cupWon ? t('CUPMÄSTARE!', 'CUP WINNERS!') : R.cupThrough ? t('Vidare i cupen!', 'Through in the cup!') : t('Utslagna ur cupen', 'Out of the cup')}</b></p>` : `<p class="mitt">${t('{d}: {p} plats', '{d}: {p} place', { d: divName(S.div), p: ordinal(R.pos) })}</p>`}
      <div class="panel" style="margin:4px 0">
        ${R.attendance != null ? `<div class="rad" style="padding:2px 4px"><span class="txt">${t('Biljetter ({n} åskådare)', 'Tickets ({n} fans)', { n: num(R.attendance) })}</span><b>+${num(money.ticket)}</b></div>` : ''}
        ${money.kiosk ? `<div class="rad" style="padding:2px 4px"><span class="txt">${t('Kiosken', 'Kiosk')}</span><b>+${num(money.kiosk)}</b></div>` : ''}
        ${money.prize ? `<div class="rad" style="padding:2px 4px"><span class="txt">${t('Prispengar', 'Prize money')}</span><b>+${num(money.prize)}</b></div>` : ''}
        <div class="rad" style="padding:2px 4px"><span class="txt">${t('Löner', 'Wages')}</span><b style="color:#c23e3a">−${num(money.wages)}</b></div>
        <div class="rad" style="padding:2px 4px"><span class="txt"><b>${t('Totalt', 'Total')}</b></span><b>${money.net >= 0 ? '+' : '−'}${num(Math.abs(money.net))}</b></div>
      </div>
      <p><button class="knapp gron" id="rapport-ok" data-act="ok" style="width:100%;min-height:52px">${t('Fortsätt', 'Continue')}</button></p>`;
  }, {
    name: 'rapport',
    onClose: () => {
      // efter första vinsten: spelets egen fråga om notiser (sedan Apples ruta)
      if (G.notisAsk) { G.notisAsk = false; setTimeout(() => notisAskSheet(G), 200); return; }
      if (maybeOffer(S)) { setTimeout(() => openShop(G, 'starter', 'erbjudande'), 200); return; }
      if (G0.nextMatch(S).type === 'seasonEnd') setTimeout(() => seasonEnd(G), 200);
    },
  });
  play(R.win ? 'fanfare' : 'click');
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
  const before = divName(S.div);
  const r = G0.endSeason(S);
  G.persist();
  if (r.up) { G.st8('uppflyttning'); G.happy('uppflyttning'); }
  if (r.champion) G.st8('serieseger');
  sheet(r.up ? t('Uppflyttning!', 'Promoted!') : r.down ? t('Nedflyttning', 'Relegated') : t('Säsongen är slut', 'Season over'), r.up || r.champion ? 'pokal' : 'tabell', (acts) => {
    acts.ok = () => { closeSheet(); refresh(G); };
    return `<div class="belon"><p class="stor">${ordinal(r.pos)} ${t('plats', 'place')}</p><p>${esc(before)}${r.champion ? ' · ' + t('Seriesegrare!', 'Champions!') : ''}</p>
      ${r.up ? `<p><b>${t('Nästa säsong spelar ni i {d}!', 'Next season you play in {d}!', { d: divName(S.div) })}</b></p>` : r.down ? `<p>${t('Nästa säsong: {d}. Kom igen!', 'Next season: {d}. Come on!', { d: divName(S.div) })}</p>` : ''}
      <p>${icon('mynt')} ${t('Säsongsbelöning {n}', 'Season reward {n}', { n: num(r.reward) })}</p>
      ${r.retired.length ? `<p class="liten">${t('Slutar: {n}', 'Retiring: {n}', { n: esc(r.retired.join(', ')) })}</p>` : ''}
      <p class="liten">${t('Alla spelare är ett år äldre. Unga blir bättre, äldre tappar lite.', 'Everyone is a year older. The young improve, the old lose a little.')}</p>
      <button class="knapp gron" data-act="ok" style="width:100%;min-height:52px">${t('Starta säsong {n}', 'Start season {n}', { n: S.season })}</button></div>`;
  }, { name: 'sasong' });
  play(r.up ? 'fanfare' : 'click');
}
