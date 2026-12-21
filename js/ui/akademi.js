// AKADEMIN PÅ SKÄRMEN (apprapporten s8): akademins egen ruta med talangerna, inriktningen och dagens talang, och
// ceremonin «Årets kull» vid säsongsstarten. Logiken står i js/game/akademi.js. Öppnas med ett tryck på akademin på
// klubbskärmen och från Värva → Akademin.
import { t, num } from '../i18n.js';
import { icon, flag, portraitUrl } from './gfx.js';
import * as G0 from '../game/sim.js';
import * as AK from '../game/akademi.js';
import { ovr, fullName } from '../game/data.js';
import { sheet, closeSheet, ruta, stangRuta, toast, refresh, openBygg } from './skarmar.js';
import { konfetti } from './klubbmal.js';
import { play } from '../sound.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const POSN = { GK: ['MV', 'GK'], DF: ['B', 'DF'], MF: ['M', 'MF'], FW: ['A', 'FW'] };
const posName = (p) => t(...POSN[p]);
// inriktningarna: namn, ikon och vad de gör
const FN = { jamn: ['Jämnt', 'Balanced'], GK: ['Målvakter', 'Keepers'], DF: ['Försvar', 'Defence'], MF: ['Mittfält', 'Midfield'], FW: ['Anfall', 'Attack'] };
const fokusIk = (f) => (f === 'jamn' ? icon('vag', 1) : `<span class="pos ${f}">${posName(f)}</span>`);
// akademins tröja: klubbens färger
const kitOf = (S) => S.club.kit;
const plus = (n) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '±0');
const ATTRN = { att: ['Avslut', 'Shooting'], pas: ['Passning', 'Passing'], def: ['Försvar', 'Defending'], spd: ['Fart', 'Pace'], gk: ['Målvakt', 'Goalkeeping'] };

// potentialstapeln: betyget fyllt, resten upp till potentialen streckad
const potBar = (p) => `<span class="bar pot akpot"><i style="width:${Math.round(p.pot)}%"></i><em style="width:${ovr(p)}%"></em></span>`;

function talangRad(S, p, oppen) {
  const u = AK.utveckling(p), ny = p.ak?.kull === S.season;
  const fakta = `${flag(p.nat)} ${t('{a} år', 'age {a}', { a: p.age })} · ${t('potential', 'potential')} <span class="hel akpotn">${Math.round(p.pot)}</span>`;
  const utv = `<small class="akutv ${u.iAr > 0 ? 'upp' : ''}">${u.iAr > 0 ? '▲ ' : ''}${t('{n} i år', '{n} this season', { n: plus(u.iAr) })} · ${t('{n} sedan säsong {s}', '{n} since season {s}', { n: plus(u.totalt), s: p.ak?.s ?? S.season })}</small>`;
  let mer = '';
  if (oppen) {
    const keys = p.pos === 'GK' ? ['gk', 'def', 'pas', 'spd', 'att'] : ['att', 'pas', 'def', 'spd'];
    const full = S.squad.length >= G0.SQUAD_MAX;
    mer = `<div class="akmer">${keys.map((k) => `<div class="akattr"><span>${t(...ATTRN[k])}</span><span class="bar"><i style="width:${Math.round(p[k])}%"></i></span><b>${Math.round(p[k])}</b></div>`).join('')}
      <div class="akattr"><span>${t('Potential', 'Potential')}</span>${potBar(p)}<b>${Math.round(p.pot)}</b></div>
      <div class="grid2" style="margin-top:6px"><button class="knapp ${full ? 'av' : 'gron'} liten" data-act="upp" data-id="${p.id}" id="ak-upp-${p.id}">${icon('troja', 1)} ${t('Till A-laget', 'To the first team')}</button><button class="knapp liten" data-act="salj" data-id="${p.id}">${icon('mynt', 1)} ${t('Sälj {n}', 'Sell {n}', { n: num(AK.saljPris(p)) })}</button></div></div>`;
  }
  return `<div class="akrad ${oppen ? 'oppen' : ''} ${p.gold ? 'guld' : ''}"><div class="rad" data-act="visa" data-id="${p.id}"><span class="pos ${p.pos}">${posName(p.pos)}</span><img class="px" src="${portraitUrl(kitOf(S), p.look)}" width="32" height="32" alt=""><span class="txt"><b>${p.gold ? icon('guld', 1) + ' ' : ''}${esc(fullName(p))}${ny ? ` <span class="akny">${t('Ny', 'New')}</span>` : ''}</b><small>${fakta}</small>${utv}</span><span class="ovr ${p.gold ? 'guld' : ''}">${ovr(p)}</span></div>${mer}</div>`;
}

export function openAkademi(G, opt = {}) {
  const S = G.S; if (!S) return;
  const A = AK.sakerstall(S);
  G0.refreshDaily(S);
  let oppen = opt.id ?? null, sort = 'pot';
  let sh = null;
  const rr = () => { const b = document.querySelector('#ark .bladkropp'), y = b?.scrollTop; sh?.render(); if (b) b.scrollTop = y; };
  G.st8?.('akademi');
  sh = sheet(t('Ungdomsakademin', 'Youth Academy'), 'akademi', (acts) => {
    acts.bygg = () => openBygg(G, 'akademi');
    acts.fokus = (el) => { if (AK.byttFokus(S, el.dataset.f)) { play('place'); G.persist(); G.st8?.('akademi_fokus', { plats: el.dataset.f }); rr(); } };
    acts.visa = (el) => { const id = +el.dataset.id; oppen = oppen === id ? null : id; play('click'); rr(); };
    acts.sort = (el) => { sort = el.dataset.s; play('click'); rr(); };
    acts.dagin = (el) => {
      if (!AK.tillAkademin(S, +el.dataset.id)) { play('fel'); toast(t('Akademin är full', 'The academy is full')); return; }
      play('place'); G.persist(); refresh(G); toast(t('Välkommen till akademin!', 'Welcome to the academy!')); rr();
    };
    acts.daga = (el) => {
      if (S.squad.length >= G0.SQUAD_MAX) { play('fel'); toast(t('Truppen är full ({n}). Sälj någon först.', 'Squad is full ({n}). Sell someone first.', { n: G0.SQUAD_MAX })); return; }
      if (!G0.sign(S, +el.dataset.id, 'youth')) { play('fel'); return; }
      play('buy'); G.persist(); refresh(G); toast(t('Välkommen till klubben!', 'Welcome to the club!')); rr();
    };
    acts.upp = (el) => {
      const id = +el.dataset.id;
      if (S.squad.length >= G0.SQUAD_MAX) { play('fel'); toast(t('Truppen är full ({n}). Sälj någon först.', 'Squad is full ({n}). Sell someone first.', { n: G0.SQUAD_MAX })); return; }
      const p = AK.uppflytta(S, id, G0.SQUAD_MAX); if (!p) return;
      play('star'); G.persist(); refresh(G); G.st8?.('akademi_upp');
      toast(t('{n} är uppflyttad till A-laget!', '{n} is promoted to the first team!', { n: fullName(p) }));
      oppen = null; rr();
    };
    acts.salj = (el) => {
      const id = +el.dataset.id, p = A.list.find((q) => q.id === id); if (!p) return;
      const pris = AK.saljPris(p);
      ruta(`<h3>${t('Sälja {n}?', 'Sell {n}?', { n: esc(p.fn) })}</h3><p>${t('Du får {n}.', 'You get {n}.', { n: `${icon('mynt', 1)} <b>${num(pris)}</b>` })}</p>
        <p class="liten">${t('Ju längre kvar till potentialen, desto mer betalar klubbarna.', 'The further from their potential, the more the clubs pay.')}</p>
        <p class="grid2"><button class="knapp" data-r="stang">${t('Behåll', 'Keep')}</button><button class="knapp rod" data-r="ja" id="ak-salj-ja">${t('Sälj för {n}', 'Sell for {n}', { n: num(pris) })}</button></p>`, {
        ja: () => { stangRuta(); const n = AK.salj(S, id); if (!n) return; play('cash'); G.persist(); refresh(G); toast(t('Såld för {n}', 'Sold for {n}', { n: num(n) })); oppen = null; rr(); },
      });
    };
    acts.kull = () => kullCeremoni(G, () => openAkademi(G), A.kullar[A.kullar.length - 1]);
    const lv = AK.niva(S);
    if (!lv) {
      return `<p class="tom">${icon('akademi', 3)}<br>${t('Bygg en ungdomsakademi så kommer en ny talang varje dag och en ny kull varje säsong.', 'Build a youth academy and a new talent arrives every day, and a new intake every season.')}</p>
        <p><button class="knapp gron" data-act="bygg" style="width:100%">${icon('hammare')} ${t('Bygg', 'Build')}</button></p>`;
    }
    const stars = '★'.repeat(lv) + '☆'.repeat(5 - lv);
    const huvud = `<div class="akhuvud panel"><div class="rad" style="border:0;padding:0">${icon('akademi', 2)}<span class="txt"><b>${t('Nivå {n}', 'Level {n}', { n: lv })} <span style="color:#a87020">${stars}</span></b><small>${t('Årets kull: {n} talanger per säsong · guldtalang {p} %', "Season's intake: {n} talents per season · gold talent {p}%", { n: AK.kullStorlek(lv), p: Math.round(AK.guldChans(lv) * 100) })}</small><small>${t('Nästa kull kommer när säsongen är slut.', 'The next intake arrives when the season ends.')}</small></span></div>
      ${lv < 5 ? `<p class="mitt" style="margin:4px 0 0"><button class="knapp liten" data-act="bygg">${icon('hammare', 1)} ${t('Bygg ut: större kullar och bättre talanger', 'Upgrade: bigger intakes and better talents')}</button></p>` : ''}</div>`;
    // inriktningen: vad akademin tränar
    const fokus = `<p class="rubrik">${t('Akademin tränar', 'The academy trains')}</p><div class="valrad akfokus">${AK.FOKUS.map((f) => `<button class="valk ${A.fokus === f ? 'akt' : ''}" data-act="fokus" data-f="${f}" id="ak-fokus-${f}">${fokusIk(f)}<span>${t(...FN[f])}</span></button>`).join('')}</div>
      <p class="liten valtxt">${A.fokus === 'jamn' ? t('Alla talanger utvecklas lika mycket, och kullen blandas.', 'Every talent develops the same, and the intake is mixed.') : t('{f}: utvecklas 70 % fortare, kommer oftare i kullen och får högre potential. Andra positioner utvecklas långsammare.', '{f}: develop 70% faster, come more often in the intake and get higher potential. Other positions develop more slowly.', { f: t(...FN[A.fokus]) })}</p>`;
    // dagens talang: in i akademin eller direkt till A-laget
    const dag = S.youth.list[0];
    const dagHtml = dag ? `<p class="rubrik">${t('Dagens talang', "Today's talent")}</p><div class="akrad dag"><div class="rad"><span class="pos ${dag.pos}">${posName(dag.pos)}</span><img class="px" src="${portraitUrl(kitOf(S), dag.look)}" width="32" height="32" alt=""><span class="txt"><b>${dag.gold ? icon('guld', 1) + ' ' : ''}${esc(fullName(dag))}</b><small>${flag(dag.nat)} ${t('{a} år', 'age {a}', { a: dag.age })} · ${t('potential', 'potential')} ${Math.round(dag.pot)}</small></span><span class="ovr">${ovr(dag)}</span></div>
      <div class="grid2"><button class="knapp gron liten" data-act="dagin" data-id="${dag.id}" id="ak-dag-in">${icon('akademi', 1)} ${t('Till akademin', 'To the academy')}</button><button class="knapp liten" data-act="daga" data-id="${dag.id}">${icon('troja', 1)} ${t('Till A-laget', 'To the first team')}</button></div></div>` : '';
    // talangerna
    const L = A.list.slice().sort(sort === 'pot' ? (a, b) => b.pot - a.pot || ovr(b) - ovr(a) : sort === 'ovr' ? (a, b) => ovr(b) - ovr(a) : (a, b) => AK.utveckling(b).iAr - AK.utveckling(a).iAr);
    const sortKnapp = (k, n) => `<button class="${sort === k ? 'akt' : ''}" data-act="sort" data-s="${k}">${n}</button>`;
    const lista = `<p class="rubrik malrub">${t('Talangerna', 'The talents')} <small>${t('{n} st · går ut när de fyller 20', '{n} · leave when they turn 20', { n: A.list.length })}</small></p>` +
      (L.length ? `<div class="flikar aksort">${sortKnapp('pot', t('Potential', 'Potential'))}${sortKnapp('ovr', t('Betyg', 'Rating'))}${sortKnapp('utv', t('Utveckling', 'Progress'))}</div>` + L.map((p) => talangRad(S, p, oppen === p.id)).join('')
        : `<p class="tom">${t('Inga talanger än. Ta in dagens talang, eller vänta på årets kull när säsongen är slut.', "No talents yet. Take in today's talent, or wait for the season's intake when the season ends.")}</p>`) +
      `<p class="liten">${t('Talangerna blir bättre efter varje match A-laget spelar. Tryck på en talang för att flytta upp eller sälja.', 'The talents improve after every match the first team plays. Tap a talent to promote or sell.')}</p>` +
      (A.kullar.length ? `<p><button class="knapp" data-act="kull" style="width:100%">${icon('stjarna', 1)} ${t('Årets kull: säsong {n}', "Season's intake: season {n}", { n: A.kullar[A.kullar.length - 1].s })}</button></p>` : '');
    return huvud + fokus + dagHtml + lista;
  }, { name: 'akademi', onClose: opt.efter });
  return sh;
}

// ---------- Årets kull: ceremonin vid säsongsstarten ----------
export const harKull = (S) => !!S?.akademi && S.akademi.visaKull === S.season && AK.niva(S) > 0;
export function kullCeremoni(G, next = null, kull = null) {
  const S = G.S, A = AK.sakerstall(S);
  kull = kull || A.kullar.find((k) => k.s === A.visaKull) || A.kullar[A.kullar.length - 1];
  if (A.visaKull === S.season) { A.visaKull = 0; G.persist(); }
  if (!kull) { next?.(); return; }
  const P = AK.kullSpelare(S, kull).sort((a, b) => (b.gold - a.gold) || b.pot - a.pot);
  const guld = P.find((p) => p.gold);
  let gatt = false;
  const vidare = () => { if (gatt) return; gatt = true; closeSheet(); refresh(G); next?.(); };
  sheet(t('Årets kull', "Season's intake"), 'akademi', (acts) => {
    acts.ok = vidare;
    acts.visa = () => { gatt = true; openAkademi(G, { efter: next }); };
    const kort = P.map((p, i) => `<div class="kullkort ${p.gold ? 'guld' : ''}" style="animation-delay:${0.25 + i * 0.35}s">
        ${p.gold ? `<span class="kullguld">★ ${t('Guldtalang!', 'Gold talent!')}</span>` : ''}
        <img class="px" src="${portraitUrl(kitOf(S), p.look, 3)}" width="48" height="48" alt="">
        <b>${esc(fullName(p))}</b>
        <small>${flag(p.nat)} <span class="pos ${p.pos}">${posName(p.pos)}</span> ${t('{a} år', 'age {a}', { a: p.age })}</small>
        <span class="kullsiffror"><span><small>${t('Betyg', 'Rating')}</small><b class="ovr ${p.gold ? 'guld' : ''}">${ovr(p)}</b></span><span><small>${t('Potential', 'Potential')}</small><b class="ovr pot">${Math.round(p.pot)}</b></span></span>
      </div>`).join('');
    return `<div class="kullban">${icon('akademi', 3)}<p class="stor">${t('Säsong {n}', 'Season {n}', { n: kull.s })}</p><p>${P.length === 1 ? t('En ny talang från akademin', 'A new talent from the academy') : t('{n} nya talanger från akademin', '{n} new talents from the academy', { n: P.length })}</p></div>
      <div class="kullgrid">${kort || `<p class="tom">${t('Kullen har redan lämnat akademin.', 'The intake has already left the academy.')}</p>`}</div>
      <p class="liten">${guld ? t('En guldtalang kommer sällan. {n} kan bli en av klubbens största spelare.', 'A gold talent is rare. {n} could become one of the greatest players in the club.', { n: esc(guld.fn) }) : t('Talangerna börjar i akademin och blir bättre efter varje match. Flytta upp dem när de är redo.', 'The talents start in the academy and improve after every match. Promote them when they are ready.')}</p>
      <div class="fot grid2"><button class="knapp" data-act="visa">${icon('akademi', 1)} ${t('Visa akademin', 'Show the academy')}</button><button class="knapp gron" data-act="ok" id="kull-ok" style="min-height:52px">${t('Fortsätt', 'Continue')}</button></div>`;
  }, { name: 'kull', onClose: () => { if (!gatt) { gatt = true; refresh(G); next?.(); } } });
  // en talang i taget: ett ljud per kort, guldtalangen med konfetti
  P.forEach((p, i) => setTimeout(() => { if (!document.querySelector('.kullgrid')) return; play(p.gold ? 'fanfare' : 'place'); if (p.gold) konfetti(30); }, 250 + i * 350));
  G.st8?.('akademi_kull', { plats: guld ? 'guld' : 'vanlig' });
}

// ---------- i säsongsslutets ruta: vem som gick ut akademin ----------
export function sasongSlutHtml(res) {
  if (!res || (!res.upp?.length && !res.salda?.length)) return '';
  return `<div class="panel nasta"><p class="rubrik">${icon('akademi', 1)} ${t('Akademin', 'The academy')}</p>
    ${res.upp.length ? `<p class="liten">${t('Fyllde 20 och flyttas upp till A-laget: {n}', 'Turned 20 and join the first team: {n}', { n: esc(res.upp.join(', ')) })}</p>` : ''}
    ${res.salda.length ? `<p class="liten">${t('Fyllde 20 men truppen var full, såld: {n}', 'Turned 20 but the squad was full, sold: {n}', { n: esc(res.salda.map((x) => `${x.namn} (${num(x.pris)})`).join(', ')) })}</p>` : ''}</div>`;
}
// Värva → Akademin: knappen till akademins ruta
export function varvaKnapp(S) {
  const n = AK.sakerstall(S).list.length;
  return `<p><button class="knapp gul" data-act="ak-oppna" id="varva-akademi" style="width:100%">${icon('akademi', 1)} ${t('Akademins talanger ({n}) och inriktning', "The academy's talents ({n}) and training", { n })} ›</button></p>`;
}
