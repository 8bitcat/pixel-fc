// TRANSFERMARKNADEN på skärmen (apprapporten s7): budrutan (−10/−20/−30 % eller reglaget) med motbud, spelarkortet för
// en spelare i ett datorlag (från lagkortet), flikarna Lån och Kontrakt i Värva, kontraktsraden och «Låna ut» på det
// egna spelarkortet, datorlagens bud på dina spelare och påminnelsen om kontrakt som går ut. Logiken: js/game/transfer.js.
import { t, num } from '../i18n.js';
import { icon, crest, flag, portraitUrl } from './gfx.js';
import * as TR from '../game/transfer.js';
import * as SIM from '../game/sim.js';
import { ovr, value, wage, fullName, shortName } from '../game/data.js';
import { play } from '../sound.js';
import { sheet, ruta, stangRuta, toast, refresh, natName, divName, openVarva, openPlayer, efterKop, bristRuta } from './skarmar.js';
import { esc, posName } from './lagkort.js';
const bd = (s) => `<bdi>${esc(s)}</bdi>`;   // namn behåller sin skrivriktning i arabiska meningar
import { ikoner } from '../view/transferart.js';

ikoner();   // kontraktet och lånet i PFA.ikon innan någon ikon ritas
const $ = (s) => document.querySelector(s);
const POSL = { GK: ['målvakt', 'goalkeeper'], DF: ['back', 'defender'], MF: ['mittfältare', 'midfielder'], FW: ['anfallare', 'forward'] };
const posLong = (p) => t(...POSL[p]);
const ATTRN = { att: ['Avslut', 'Shooting'], pas: ['Passning', 'Passing'], def: ['Försvar', 'Defending'], spd: ['Fart', 'Pace'], gk: ['Målvakt', 'Goalkeeping'] };
const GRA = { shirt: 0xd8c8ac, shirt2: 0xfff8ec, shorts: 0xfff8ec, socks: 0xd8c8ac, pattern: 'plain' };
const guideKlar = () => { try { return !!JSON.parse(localStorage.getItem('pixelfc.guide') || '{}').done; } catch { return true; } };
const lagKit = (S, lag) => SIM.teamById(S, lag)?.kit || GRA;
const kontraktTxt = (p) => ((p.kon ?? 2) <= 1 ? t('Går ut efter säsongen', 'Ends after the season') : t('{n} säsonger kvar', '{n} seasons left', { n: p.kon ?? 2 }));

// varför något inte går, i klartext
export function hinderText(k, S) {
  switch (k) {
    case 'full': return t('Truppen är full ({n}). Sälj någon först.', 'Squad is full ({n}). Sell someone first.', { n: SIM.SQUAD_MAX });
    case 'trupp': return t('Truppen behöver minst {n} spelare', 'The squad needs at least {n} players', { n: SIM.SQUAD_MIN });
    case 'lagmax': return t('Laget säljer inga fler spelare i år.', 'The club sells no more players this season.');
    case 'sistamv': return t('Klubben behöver en målvakt', 'The club needs a keeper');
    case 'aimv': return t('Laget släpper inte sin sista målvakt.', 'The club will not let its last keeper go.');
    case 'lanad': return t('En lånad spelare går tillbaka efter säsongen.', 'A loan player goes back after the season.');
    case 'max': return t('Högst {n} lån åt gången.', 'At most {n} loans at a time.', { n: TR.LAN_IN_MAX });
    case 'elva': return t('Spelar i elvan. Bara spelare på bänken kan lånas ut.', 'In the starting XI. Only bench players can be loaned out.');
    case 'alder': return t('Bara unga spelare (högst {n} år) kan lånas ut.', 'Only young players (up to {n}) can be loaned out.', { n: TR.LAN_ALDER });
    case 'slut': return t('Säsongen är slut', 'Season over');
    default: return '';
  }
}
// ---------- köpet ----------
// köp till ett pris; klart(nyaSpelaren) körs efteråt
export function kopa(G, mal, pris, klart, budTxt = '') {
  const S = G.S, hinder = TR.kanKopa(S, mal);
  if (hinder) { play('fel'); toast(hinderText(hinder, S)); return; }
  if (S.cash < pris) { play('fel'); stangRuta(); bristRuta(G, pris - S.cash); return; }
  const np = TR.kop(S, mal, pris); if (!np) { play('fel'); return; }
  stangRuta(); play('buy'); G.persist(); G.st8('varvning'); if (S.stats.signed === 1) G.st8('forsta_varvning');
  toast(budTxt || t('Välkommen till klubben!', 'Welcome to the club!')); refresh(G);
  klart?.(np);
}

// ---------- budrutan ----------
// mal = { kalla: 'lista' | 'lag', p, lag?, elva?, pris }. Bud på −10, −20, −30 % eller valfritt med reglaget (50–100 %).
export function budRuta(G, mal, klart) {
  const S = G.S, p = mal.p;
  let andel = 90, msg = '';
  const belopp = () => Math.max(5, Math.round(mal.pris * andel / 100 / 5) * 5);
  const acts = {
    pct: (el) => { andel = 100 - +el.dataset.d; visa(); },
    anta: () => kopa(G, mal, TR.motbud(S, mal), klart, t('Affären är klar!', 'Deal done!')),
    kop: () => kopa(G, mal, mal.pris, klart),
    skicka: () => {
      const b = belopp(), r = TR.bud(S, mal, b);
      G.persist(); G.st8('bud', { plats: r.svar });
      if (r.svar === 'ja') { kopa(G, mal, b, klart, t('Budet antogs! {n} är klar för klubben.', 'Offer accepted! {n} joins the club.', { n: shortName(p) })); return; }
      if (r.svar === 'kassa') { play('fel'); stangRuta(); bristRuta(G, b - S.cash); return; }
      if (r.svar === 'mot') { play('coin'); msg = `<div class="tips">${icon('mynt', 1)} <span><b>${t('Motbud: {n}', 'Counter-offer: {n}', { n: num(r.pris) })}</b><small>${t('Säljaren går med på {n}. Gäller i dag.', 'The seller will accept {n}. Valid today.', { n: num(r.pris) })}</small></span></div>`; }
      else { play('fel'); msg = `<div class="varning">${t('Säljaren avböjer. Budet är för lågt.', 'The seller says no. The offer is too low.')}</div>`; }
      visa();
    },
  };
  const visa = () => {
    const kvar = TR.forsokKvar(S, mal), mot = TR.motbud(S, mal), b = belopp();
    const fran = mal.kalla === 'lag' ? t('{l} begär {n}.', '{l} ask for {n}.', { l: esc(TR.lagNamn(S, mal.lag)), n: num(mal.pris) }) : t('Begärt pris: {n}.', 'Asking price: {n}.', { n: num(mal.pris) });
    ruta(`<h3>${icon('mynt')} ${t('Bud på {n}', 'Offer for {n}', { n: bd(shortName(p)) })}</h3>
      <p class="liten">${fran} ${t('Kassan: {n}', 'Bank: {n}', { n: num(S.cash) })}</p>
      ${msg}
      ${mot ? `<p><button class="knapp gron" data-r="anta" id="bud-anta" style="width:100%">${t('Anta motbudet {n}', 'Accept the counter-offer {n}', { n: num(mot) })}</button></p>` : ''}
      ${kvar ? `<div class="valrad">${[10, 20, 30].map((d) => `<button class="valk ${andel === 100 - d ? 'akt' : ''}" data-r="pct" data-d="${d}" id="bud-${d}">−${d} %</button>`).join('')}</div>
      <div class="budreglage"><input type="range" id="bud-reglage" min="50" max="100" step="1" value="${andel}" aria-label="${t('Budet', 'The offer')}"><b id="bud-belopp">${icon('mynt', 1)}${num(b)}</b></div>
      <p class="liten">${kvar === 1 ? t('1 försök kvar i dag för den här spelaren.', '1 try left today for this player.') : t('{n} försök kvar i dag för den här spelaren.', '{n} tries left today for this player.', { n: kvar })}</p>
      <p class="grid2"><button class="knapp" data-r="stang">${t('Avbryt', 'Cancel')}</button><button class="knapp gron" data-r="skicka" id="bud-skicka">${t('Bjud {n}', 'Offer {n}', { n: num(b) })}</button></p>`
      : `<p>${t('Inga fler bud i dag. Köp till begärt pris eller försök i morgon.', 'No more offers today. Buy at the asking price or try again tomorrow.')}</p>
      <p class="grid2"><button class="knapp" data-r="stang">${t('Stäng', 'Close')}</button><button class="knapp ${S.cash >= mal.pris ? 'gron' : 'av'}" data-r="kop">${t('Köp', 'Buy')} ${num(mal.pris)}</button></p>`}`, acts);
    const r = $('#bud-reglage');
    if (r) r.oninput = () => {
      andel = +r.value; const n = belopp();
      $('#bud-belopp').innerHTML = `${icon('mynt', 1)}${num(n)}`;
      $('#bud-skicka').textContent = t('Bjud {n}', 'Offer {n}', { n: num(n) });
      for (const k of document.querySelectorAll('#ruta .valk')) k.classList.toggle('akt', andel === 100 - +k.dataset.d);
    };
  };
  play('click');
  visa();
}

// ---------- spelaren i ett datorlag (från lagkortet) ----------
export function openAiSpelare(G, lag, pid, back) {
  const S = G.S, T = SIM.teamById(S, lag);
  const x0 = TR.aiSpelare(S, lag, pid); if (!x0 || !T) return;
  const klar = (np) => { back(); efterKop(G, np); };
  sheet(fullName(x0.p), null, (acts) => {
    const x = TR.aiSpelare(S, lag, pid);
    acts.tillbaka = () => back();
    if (!x) return `<p class="tom">${t('Spelaren har lämnat laget.', 'The player has left the club.')}</p><div class="fot"><button class="knapp" data-act="tillbaka" style="width:100%">${t('Tillbaka', 'Back')}</button></div>`;
    const p = x.p, o = ovr(p), mal = { kalla: 'lag', lag, p, elva: x.elva, pris: x.pris }, hinder = TR.kanKopa(S, mal);
    acts.bud = () => { if (hinder) { play('fel'); toast(hinderText(hinder, S)); return; } budRuta(G, mal, klar); };
    acts.kop = () => kopa(G, mal, x.pris, klar);
    const keys = p.pos === 'GK' ? ['gk', 'def', 'pas', 'spd', 'att'] : ['att', 'pas', 'def', 'spd', 'gk'];
    const bars = keys.map((k) => `<div class="rad" style="padding:3px 4px"><span class="txt">${t(...ATTRN[k])}</span><span class="bar" style="width:110px"><i style="width:${Math.round(p[k])}%"></i></span><b style="min-width:30px;text-align:right">${Math.round(p[k])}</b></div>`).join('');
    const roll = p._fran === 'lan' ? t('På lån från din klubb till säsongens slut.', 'On loan from your club until the end of the season.')
      : p._fran === 'salt' ? t('Såld av dig i år.', 'Sold by you this season.')
      : x.elva ? t('Spelar i elvan hos {l}.', 'Plays in the starting XI for {l}.', { l: bd(T.name) }) : t('Sitter på bänken hos {l}.', 'On the bench at {l}.', { l: bd(T.name) });
    const fot = p._fran === 'lan' ? `<div class="fot"><button class="knapp" data-act="tillbaka" style="width:100%">${t('Tillbaka', 'Back')}</button></div>`
      : `<div class="fot grid3"><button class="knapp" data-act="tillbaka">${t('Tillbaka', 'Back')}</button><button class="knapp gul ${hinder ? 'av' : ''}" data-act="bud" id="ai-bud">${t('Lägg bud', 'Make offer')}</button><button class="knapp ${!hinder && S.cash >= x.pris ? 'gron' : 'av'}" data-act="kop" id="ai-kop">${t('Köp', 'Buy')} ${num(x.pris)}</button></div>`;
    return `<div class="rad"><img class="px" src="${portraitUrl(T.kit, p.look, 4)}" width="64" height="64"><span class="txt"><b>${flag(p.nat, true)} ${esc(natName(p.nat))}</b><small>${posLong(p.pos)} · ${t('{a} år', 'age {a}', { a: p.age })}${p.gold ? ' · ' + t('guldspelare', 'gold player') : ''}</small><small>${crest(T.kit, T.crest, 1)} ${esc(T.name)} · ${esc(divName(T.div))}</small></span><span class="ovr ${p.gold ? 'guld' : ''}" style="font-size:22px;height:40px">${o}</span></div>
      <p class="liten">${roll}</p>
      <p class="rubrik">${t('Förmågor', 'Skills')}</p>${bars}
      <div class="rad" style="padding:3px 4px"><span class="txt">${t('Potential', 'Potential')}</span><span class="bar pot" style="width:110px"><i style="width:${Math.round(p.pot)}%"></i><em style="width:${o}%"></em></span><b style="min-width:30px;text-align:right">${Math.round(p.pot)}</b></div>
      ${p._fran === 'lan' ? '' : `<div class="rad"><span>${icon('mynt')}</span><span class="txt"><b>${t('Begärt pris {n}', 'Asking price {n}', { n: num(x.pris) })}</b><small>${t('Värde {v} · lön {w} per match', 'Value {v} · wage {w} per match', { v: num(value(p)), w: num(wage(p)) })}</small><small>${x.elva ? t('Dyrare än transferlistan, mest för en spelare ur elvan. Ett bud kan gå under priset.', 'Dearer than the transfer list, most for a starter. An offer can go below the price.') : t('Dyrare än transferlistan. Ett bud kan gå under priset.', 'Dearer than the transfer list. An offer can go below the price.')}</small></span></div>
      ${hinder ? `<div class="varning">${hinderText(hinder, S)}</div>` : `<p class="liten">${t('{l} kan sälja {n} spelare till i år.', '{l} can sell {n} more players this season.', { l: bd(T.name), n: TR.lagKvar(S, lag) })}</p>`}`}
      ${fot}`;
  }, { name: 'aispelare' });
}

// ---------- Värva → Lån ----------
export function lanFlik(G, acts, om) {
  const S = G.S, T = TR.sakerstall(S);
  acts['lan-in'] = (el) => {
    const lag = +el.dataset.lag, pid = +el.dataset.id, x = TR.lanLista(S).find((y) => y.lag === lag && y.p.id === pid); if (!x) return;
    const h = TR.kanLanaIn(S); if (h) { play('fel'); toast(hinderText(h, S)); return; }
    if (S.cash < x.avg) { play('fel'); bristRuta(G, x.avg - S.cash); return; }
    const p = TR.lanaIn(S, lag, pid); if (!p) { play('fel'); return; }
    play('buy'); G.persist(); G.st8('lan_in'); toast(t('{n} är lånad till säsongens slut', '{n} is on loan until the end of the season', { n: shortName(p) })); refresh(G); om();
    efterKop(G, p);
  };
  acts['lan-hem'] = (el) => {
    const h = TR.kallaHem(S, +el.dataset.id); if (!h) return;
    play('place'); G.persist(); toast(t('{n} är tillbaka: {a} → {b}', '{n} is back: {a} → {b}', { n: shortName(h.p), a: h.fore, b: h.efter })); refresh(G); om();
  };
  acts['lan-spelare'] = (el) => openPlayer(G, +el.dataset.id, () => openVarva(G, 'lan'));
  const inl = TR.inlanade(S), lista = TR.lanLista(S), hIn = TR.kanLanaIn(S);
  const svag = (pos) => Math.min(...SIM.lineupPlayers(S).filter((q) => q.pos === pos).map(ovr), 99);
  const rad = (x) => {
    const p = x.p, T2 = SIM.teamById(S, x.lag), battre = ovr(p) > svag(p.pos);
    return `<div class="rad varvrad ${battre ? 'battre' : ''}"><span class="pos ${p.pos}">${posName(p.pos)}</span><img class="px" src="${portraitUrl(T2.kit, p.look)}" width="32" height="32"><span class="txt"><b>${flag(p.nat)} ${esc(fullName(p))}</b><small>${crest(T2.kit, T2.crest, 1)} ${esc(T2.name)} · ${t('{a} år', 'age {a}', { a: p.age })} · ${t('potential', 'potential')} ${Math.round(p.pot)}</small><small>${t('Du betalar lön {w} (halva)', 'You pay wage {w} (half)', { w: num(Math.max(5, Math.round(wage(p) / 2))) })}</small></span><span class="ovr">${ovr(p)}</span><button class="knapp ${!hIn && S.cash >= x.avg ? 'gron' : 'av'} liten kopk" data-act="lan-in" data-lag="${x.lag}" data-id="${p.id}"><span>${t('Låna', 'Loan')}</span><span>${icon('mynt', 1)}${num(x.avg)}</span></button></div>`;
  };
  return `<p class="liten">${t('Låna en ung spelare som sitter på bänken i ett större lag, resten av säsongen. Du betalar en låneavgift och halva lönen, och spelaren går tillbaka när säsongen är slut.', 'Borrow a young player from the bench of a bigger club for the rest of the season. You pay a loan fee and half the wage, and the player goes back when the season ends.')}</p>
    <p class="rubrik">${icon('lan', 1)} ${t('Inlånade', 'On loan to you')} <small class="liten">${inl.length}/${TR.LAN_IN_MAX}</small></p>
    ${inl.length ? inl.map((p) => `<div class="rad" data-act="lan-spelare" data-id="${p.id}"><span class="pos ${p.pos}">${posName(p.pos)}</span><span class="txt"><b>${flag(p.nat)} ${esc(fullName(p))}</b><small>${t('Från {l} till säsongens slut', 'From {l} until the end of the season', { l: esc(TR.lagNamn(S, p.lan.lag)) })}</small></span><span class="ovr">${ovr(p)}</span></div>`).join('') : `<p class="liten">${t('Ingen just nu.', 'Nobody right now.')}</p>`}
    <p class="rubrik">${icon('lan', 1)} ${t('Utlånade', 'Out on loan')} <small class="liten">${T.utl.length}/${TR.LAN_UT_MAX}</small></p>
    ${T.utl.length ? T.utl.map((x) => `<div class="rad"><span class="pos ${x.p.pos}">${posName(x.p.pos)}</span><span class="txt"><b>${flag(x.p.nat)} ${esc(fullName(x.p))}</b><small>${t('Hos {l}, {n} matcher hittills', 'At {l}, {n} games so far', { l: esc(TR.lagNamn(S, x.lag)), n: Math.max(0, S.round - x.r) })}</small></span><span class="ovr">${ovr(x.p)}</span><button class="knapp liten" data-act="lan-hem" data-id="${x.p.id}">${t('Kalla hem', 'Recall')}</button></div>`).join('') : `<p class="liten">${t('Låna ut unga (högst {n} år) som inte spelar: tryck på spelaren under Laget och sedan Låna ut. De utvecklas och kommer tillbaka efter säsongen.', 'Loan out young players (up to {n}) who do not play: tap the player under Team, then Loan out. They develop and come back after the season.', { n: TR.LAN_ALDER })}</p>`}
    <p class="rubrik">${t('Unga att låna i {d}', 'Young players to borrow in {d}', { d: esc(divName(Math.max(0, S.div - 1))) })}</p>
    ${hIn && hIn !== 'full' ? `<div class="varning">${hinderText(hIn, S)}</div>` : ''}
    ${lista.length ? lista.map(rad).join('') : `<p class="tom">${t('Inga unga att låna just nu. Nya i morgon.', 'No young players to borrow right now. New ones tomorrow.')}</p>`}`;
}

// ---------- Värva → Kontrakt ----------
export function kontraktFlik(G, acts, om) {
  const S = G.S, T = TR.sakerstall(S);
  acts['k-forl'] = (el) => forlangRuta(G, +el.dataset.id, om);
  acts['k-svara'] = () => erbjRuta(G, '', om);
  acts['k-spelare'] = (el) => openPlayer(G, +el.dataset.id, () => openVarva(G, 'kontrakt'));
  const e = T.erbj, ep = e && S.squad.find((q) => q.id === e.pid), et = e && SIM.teamById(S, e.lag);
  const ut = TR.garUt(S);
  const alla = S.squad.filter((p) => !p.star).sort((a, b) => (a.lan ? 9 : a.kon ?? 2) - (b.lan ? 9 : b.kon ?? 2) || ovr(b) - ovr(a));
  return `<p class="rubrik">${icon('mynt', 1)} ${t('Bud på dina spelare', 'Offers for your players')}</p>
    ${ep && et ? `<div class="rad erbjrad">${crest(et.kit, et.crest, 2)}<span class="txt"><b>${t('{l} bjuder {n}', '{l} offer {n}', { l: esc(et.name), n: num(e.pris) })}</b><small>${t('för {p} ({o})', 'for {p} ({o})', { p: esc(fullName(ep)), o: ovr(ep) })}</small></span><button class="knapp gul liten" data-act="k-svara" id="k-svara">${t('Svara', 'Reply')}</button></div>` : `<p class="liten">${t('Inga bud just nu. Datorlagen hör av sig, oftast efter bra matcher.', 'No offers right now. The other clubs get in touch, mostly after good games.')}</p>`}
    <p class="rubrik">${icon('kontrakt', 1)} ${t('Går ut efter säsongen', 'Ending after the season')}</p>
    ${ut.length ? ut.map((p) => `<div class="rad kontraktrad"><span class="pos ${p.pos}">${posName(p.pos)}</span><span class="txt" data-act="k-spelare" data-id="${p.id}"><b>${flag(p.nat)} ${esc(fullName(p))}</b><small class="fel">${t('Lämnar gratis om du inte förlänger', 'Leaves for free unless you extend')}</small></span><span class="ovr">${ovr(p)}</span><button class="knapp gron liten" data-act="k-forl" data-id="${p.id}" id="k-forl-${p.id}">${t('Förläng', 'Extend')}</button></div>`).join('') : `<p class="liten">${t('Inga kontrakt går ut i år.', 'No contracts end this season.')}</p>`}
    <p class="rubrik">${t('Alla kontrakt', 'All contracts')}</p>
    ${alla.map((p) => `<div class="rad smal" data-act="k-spelare" data-id="${p.id}"><span class="pos ${p.pos}">${posName(p.pos)}</span><span class="txt"><b>${esc(shortName(p))}</b><small class="${!p.lan && (p.kon ?? 2) <= 1 ? 'fel' : ''}">${p.lan ? t('Lån från {l}', 'Loan from {l}', { l: esc(TR.lagNamn(S, p.lan.lag)) }) : kontraktTxt(p)}</small></span><span class="liten">${t('lön', 'wage')} ${num(wage(p))}</span><span class="ovr">${ovr(p)}</span></div>`).join('')}
    <p class="liten">${t('Ett kontrakt gäller ett antal säsonger. Förlänger du inte lämnar spelaren klubben gratis när det går ut.', 'A contract runs for a number of seasons. If you do not extend it, the player leaves for free when it ends.')}</p>`;
}

// ---------- förlänga ----------
export function forlangRuta(G, pid, klart) {
  const S = G.S, p = S.squad.find((q) => q.id === pid); if (!p) return;
  const k = TR.krav(S, p);
  ruta(`<h3>${icon('kontrakt')} ${t('Förlänga med {n}?', 'Extend {n}?', { n: bd(p.fn) })}</h3>
    <p>${k.ar === 1 ? t('{n} vill skriva på för 1 säsong till.', '{n} wants to sign for 1 more season.', { n: bd(shortName(p)) }) : t('{n} vill skriva på för {a} säsonger till.', '{n} wants to sign for {a} more seasons.', { n: bd(shortName(p)), a: k.ar })}</p>
    <p>${t('Ny lön: {ny} per match (nu {nu}).', 'New wage: {ny} per match (now {nu}).', { ny: `${icon('mynt', 1)} <b>${num(k.lon)}</b>`, nu: num(k.nu) })}</p>
    <p class="liten">${t('Förlänger du inte lämnar {n} klubben gratis efter säsongen.', 'If you do not extend, {n} leaves the club for free after the season.', { n: bd(p.fn) })}</p>
    <p class="grid2"><button class="knapp" data-r="stang">${t('Inte nu', 'Not now')}</button><button class="knapp gron" data-r="ja" id="forl-ja">${t('Förläng', 'Extend')}</button></p>`, {
    ja: () => {
      if (!TR.forlang(S, pid)) { play('fel'); stangRuta(); return; }
      stangRuta(); play('star'); G.persist(); G.st8('forlangning');
      toast(t('{n} har förlängt', '{n} has extended', { n: shortName(p) })); refresh(G); klart?.();
    },
  });
}

// ---------- datorlagens bud på dina spelare ----------
export function erbjRuta(G, msg = '', klart) {
  const S = G.S, e = S.tr?.erbj; if (!e) return;
  const f = TR.forlust(S, e.pid), T = SIM.teamById(S, e.lag); if (!f || !T) return;
  const p = f.p, hinder = TR.kanSalja(S, p);
  const loss = [];
  if (f.elva) loss.push(t('{n} spelar i elvan.', '{n} is in the starting XI.', { n: bd(p.fn) }));
  if (f.basta) loss.push(t('{n} är din bästa {p}.', '{n} is your best {p}.', { n: bd(p.fn), p: posLong(p.pos) }));
  loss.push(t('Lagets styrka: {a} → {b}', 'Team strength: {a} → {b}', { a: f.fore, b: `<b>${f.efter}</b>` }));
  loss.push(f.ers ? t('Ersättare: {n} ({o})', 'Replacement: {n} ({o})', { n: esc(shortName(f.ers)), o: ovr(f.ers) }) : t('Ingen ersättare på samma plats.', 'No replacement in the same position.'));
  const igen = (m) => erbjRuta(G, m, klart);
  ruta(`<div class="erbjhuvud">${crest(T.kit, T.crest, 2)}<h3>${t('{l} vill köpa {n}!', '{l} want to buy {n}!', { l: bd(T.name), n: bd(p.fn) })}</h3></div>
    <div class="rad"><img class="px" src="${portraitUrl(S.club.kit, p.look)}" width="32" height="32"><span class="txt"><b>${flag(p.nat)} ${esc(fullName(p))}</b><small>${posLong(p.pos)} · ${t('{a} år', 'age {a}', { a: p.age })} · ${kontraktTxt(p)}</small></span><span class="ovr">${ovr(p)}</span></div>
    <p class="budpris">${icon('mynt')} <b>${num(e.pris)}</b></p>
    <p class="liten mitt">${t('Säljer du själv får du {n}.', 'If you sell yourself you get {n}.', { n: num(SIM.sellPrice(p)) })}</p>
    ${msg}
    <p class="rubrik">${t('Det här förlorar laget', 'What the team loses')}</p>${loss.map((s) => `<p class="liten forlust">${s}</p>`).join('')}
    ${hinder ? `<div class="varning">${hinderText(hinder, S)}</div>` : ''}
    <p class="liten">${t('Budet gäller {n} matcher till.', 'The offer stands for {n} more matches.', { n: Math.max(1, e.utgar - S.stats.matches) })}</p>
    <div class="grid3"><button class="knapp rod" data-r="nej" id="erbj-nej">${t('Neka', 'Decline')}</button><button class="knapp gul ${e.fragat >= 2 ? 'av' : ''}" data-r="mer" id="erbj-mer">${t('Be om mer', 'Ask for more')}</button><button class="knapp ${hinder ? 'av' : 'gron'}" data-r="ja" id="erbj-ja">${t('Sälj', 'Sell')} ${num(e.pris)}</button></div>`, {
    nej: () => { TR.svara(S, 'nej'); G.persist(); G.st8('bud_ai', { plats: 'nej' }); stangRuta(); toast(t('Du sa nej till {l}', 'You turned down {l}', { l: T.name })); refresh(G); klart?.(); },
    ja: () => {
      if (hinder) { play('fel'); toast(hinderText(hinder, S)); return; }
      const r = TR.svara(S, 'ja'); if (r.svar !== 'ja') { play('fel'); return; }
      stangRuta(); play('cash'); G.persist(); G.st8('bud_ai', { plats: 'ja' });
      toast(t('{n} såld till {l} för {p}', '{n} sold to {l} for {p}', { n: shortName(p), l: T.name, p: num(r.pris) })); refresh(G); klart?.();
    },
    mer: () => {
      if (e.fragat >= 2) { play('fel'); return; }
      const r = TR.svara(S, 'mer'); G.persist(); G.st8('bud_ai', { plats: r.svar });
      if (r.svar === 'hojt') { play('coin'); igen(`<div class="tips">${icon('stjarna', 1)} <span><b>${t('{l} höjer till {n}!', '{l} raise it to {n}!', { l: bd(T.name), n: num(r.pris) })}</b></span></div>`); return; }
      if (r.svar === 'drog') { play('fel'); ruta(`<h3>${crest(T.kit, T.crest, 2)} ${esc(T.name)}</h3><p>${t('{l} drog tillbaka budet på {n}.', '{l} withdrew the offer for {n}.', { l: bd(T.name), n: bd(p.fn) })}</p><p><button class="knapp" data-r="stang" style="width:100%">${t('Okej', 'OK')}</button></p>`); refresh(G); klart?.(); return; }
      play('click'); igen(`<div class="varning">${t('{l}: «Det är vårt sista bud.»', '{l}: “That is our final offer.”', { l: bd(T.name) })}</div>`);
    },
  });
}
// påminnelsen om kontrakt som går ut (efter omgång 8)
function pamRuta(G) {
  const S = G.S, ut = TR.garUt(S); if (!ut.length) return;
  ruta(`<h3>${icon('kontrakt')} ${t('Kontrakt som går ut', 'Contracts ending')}</h3>
    <p>${t('Efter säsongen går de här kontrakten ut. Förläng dem, annars lämnar spelarna gratis:', 'These contracts end after the season. Extend them, or the players leave for free:')}</p>
    ${ut.map((p) => `<div class="rad smal"><span class="pos ${p.pos}">${posName(p.pos)}</span><span class="txt"><b>${esc(fullName(p))}</b></span><span class="ovr">${ovr(p)}</span></div>`).join('')}
    <p class="grid2"><button class="knapp" data-r="stang">${t('Senare', 'Later')}</button><button class="knapp gron" data-r="visa" id="pam-visa">${t('Visa kontrakten', 'See the contracts')}</button></p>`, {
    visa: () => { stangRuta(); openVarva(G, 'kontrakt'); },
  });
}

// ---------- det egna spelarkortet ----------
// kontraktsraden, «på lån» och «Låna ut» (för unga på bänken)
export function kortRader(G, p, acts, om, back) {
  const S = G.S;
  if (p.star) return '';
  if (p.lan) return `<div class="rad"><span>${icon('lan')}</span><span class="txt"><b>${t('På lån från {l}', 'On loan from {l}', { l: esc(TR.lagNamn(S, p.lan.lag)) })}</b><small>${t('Till säsongens slut. Du betalar halva lönen.', 'Until the end of the season. You pay half the wage.')}</small></span></div>`;
  acts['k-forl'] = () => forlangRuta(G, p.id, om);
  acts['lan-ut'] = () => lanaUtRuta(G, p, back);
  const slut = (p.kon ?? 2) <= 1;
  let html = `<div class="rad"><span>${icon('kontrakt')}</span><span class="txt"><b class="${slut ? 'fel' : ''}">${t('Kontrakt', 'Contract')}: ${kontraktTxt(p)}</b>${slut ? `<small>${t('Förlänger du inte lämnar {n} klubben gratis efter säsongen.', 'If you do not extend, {n} leaves the club for free after the season.', { n: bd(p.fn) })}</small>` : ''}</span>${slut ? `<button class="knapp gron liten" data-act="k-forl" id="pk-forl">${t('Förläng', 'Extend')}</button>` : ''}</div>`;
  if (p.lanStat && p.lanStat.s === S.season - 1) html += `<p class="liten">${icon('lan', 1)} ${t('Var utlånad till {l} förra säsongen: {n} matcher.', 'Was on loan at {l} last season: {n} games.', { l: esc(TR.lagNamn(S, p.lanStat.lag)), n: p.lanStat.n })}</p>`;
  if (p.age <= TR.LAN_ALDER) {
    const h = TR.kanLanaUt(S, p);
    html += `<div class="rad"><span>${icon('lan')}</span><span class="txt"><b>${t('Låna ut', 'Loan out')}</b><small>${h ? hinderText(h, S) : t('Spelar i ett mindre lag resten av säsongen, utvecklas och kommer tillbaka.', 'Plays for a smaller club for the rest of the season, develops and comes back.')}</small></span><button class="knapp liten ${h ? 'av' : ''}" data-act="lan-ut" id="pk-lanut">${t('Låna ut', 'Loan out')}</button></div>`;
  }
  return html;
}
function lanaUtRuta(G, p, back) {
  const S = G.S, h = TR.kanLanaUt(S, p);
  if (h) { play('fel'); toast(hinderText(h, S)); return; }
  const lag = TR.lanLag(S, p), T = SIM.teamById(S, lag);
  ruta(`<h3>${icon('lan')} ${t('Låna ut {n}?', 'Loan out {n}?', { n: bd(p.fn) })}</h3>
    <p>${t('{l} ({d}) lånar {n} resten av säsongen och betalar hela lönen.', '{l} ({d}) borrow {n} for the rest of the season and pay the whole wage.', { l: `${crest(T.kit, T.crest, 1)} <b>${esc(T.name)}</b>`, d: esc(divName(T.div)), n: bd(p.fn) })}</p>
    <p class="liten">${t('Spelaren får speltid, blir bättre och kommer tillbaka efter säsongen. Du kan kalla hem spelaren under Värva → Lån.', 'The player gets game time, improves and comes back after the season. You can recall the player under Transfers → Loans.')}</p>
    <p class="grid2"><button class="knapp" data-r="stang">${t('Avbryt', 'Cancel')}</button><button class="knapp gron" data-r="ja" id="lanut-ja">${t('Låna ut', 'Loan out')}</button></p>`, {
    ja: () => {
      const r = TR.lanaUt(S, p.id); if (!r) { play('fel'); stangRuta(); return; }
      stangRuta(); play('place'); G.persist(); G.st8('lan_ut');
      toast(t('{n} är utlånad till {l}', '{n} is on loan at {l}', { n: shortName(p), l: T.name })); refresh(G); back();
    },
  });
}

// ---------- säsongsslutet ----------
export function sasongSlutHtml(r) {
  const rader = [];
  if (r.gratis?.length) rader.push(t('Kontraktet gick ut, lämnar gratis: {n}', 'Contract ended, leaving for free: {n}', { n: esc(r.gratis.join(', ')) }));
  if (r.forlangd?.length) rader.push(t('Förlängt ett år, truppen behövde dem: {n}', 'Extended one year, the squad needed them: {n}', { n: esc(r.forlangd.join(', ')) }));
  for (const x of r.lanHem || []) rader.push(x.efter > x.fore ? t('Tillbaka från lån: {n}, {m} matcher för {l}, betyg {a} → {b}', 'Back from loan: {n}, {m} games for {l}, rating {a} → {b}', { n: esc(x.name), m: x.n, l: esc(x.lag), a: x.fore, b: x.efter }) : t('Tillbaka från lån: {n}, {m} matcher för {l}', 'Back from loan: {n}, {m} games for {l}', { n: esc(x.name), m: x.n, l: esc(x.lag) }));
  if (r.lanSlut?.length) rader.push(t('Lånet är slut: {n}', 'Loan over: {n}', { n: esc(r.lanSlut.map((x) => x.name).join(', ')) }));
  if (r.junior?.length) rader.push(t('Upp från juniorerna: {n}', 'Up from the juniors: {n}', { n: esc(r.junior.join(', ')) }));
  return rader.length ? `<div class="panel nasta"><p class="rubrik">${icon('kontrakt', 1)} ${t('Transfers och kontrakt', 'Transfers and contracts')}</p>${rader.map((s) => `<p class="liten">${s}</p>`).join('')}</div>` : '';
}

// ---------- klubbskärmen ----------
// varje halvsekund från refresh(): ett nytt bud från ett datorlag eller påminnelsen om kontrakten visas när inget annat syns
let lugn = 0;
export function tick(G) {
  const S = G.S; if (!S?.tr || G.scene !== 'klubb') return;
  const nu = performance.now(), T = S.tr;
  // budet räknas som sett först när rutan har stått kvar ett varv (ett ark som öppnas samtidigt stänger rutan)
  if (T.erbj?.ny && $('#erbj-ja')) { T.erbj.ny = false; G.persist(); }
  if (T.visaPam && $('#pam-visa')) { T.visaPam = false; G.persist(); }
  if ($('#ark.oppen') || $('#ruta.oppen') || $('#guide.pa') || !guideKlar() || $('#toast.syns') || $('.konfetti')) { lugn = nu; return; }
  if (nu - lugn < 1500) return;
  if (T.erbj?.ny) { lugn = nu; play('fanfare'); erbjRuta(G); return; }
  if (T.visaPam) { lugn = nu; if (!TR.garUt(S).length) { T.visaPam = false; return; } pamRuta(G); }
}
export const prick = (S) => TR.vantar(S);
