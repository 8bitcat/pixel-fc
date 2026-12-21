// VÄRLDSCUPEN PÅ SKÄRMEN (apprapporten s9): målet i Pixelligan («Topp 2 → Världscupen»), inbjudan när klubben har
// kvalat, lottningen, rapportens rad, pokalceremonin och raden i säsongsslutet. Logiken står i js/game/varldscup.js,
// och matcherna spelas i den vanliga matchvyn (sim.nextMatch ger type 'vc').
import { t, num, ordinal } from '../i18n.js';
import { icon, crest, flag, up } from './gfx.js';
import * as G0 from '../game/sim.js';
import * as VC from '../game/varldscup.js';
import { ikoner, storPokal } from '../view/vcart.js';
import { sheet, closeSheet, refresh, divName } from './skarmar.js';
import { konfetti } from './klubbmal.js';
import { openLagkort } from './lagkort.js';
import { openPokal } from './pokalskap.js';
import { play } from '../sound.js';

ikoner();
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const RN = () => [t('Kvartsfinal', 'Quarter-final'), t('Semifinal', 'Semi-final'), t('Final', 'Final')];
const rn = () => [t('kvartsfinal', 'quarter-final'), t('semifinal', 'semi-final'), t('final', 'final')];
let storUrl = '';
const pokalBild = (cls = '') => { if (!storUrl) storUrl = up(storPokal(), 3).toDataURL('image/png'); return `<img class="px vcstor ${cls}" src="${storUrl}" width="78" height="102" alt="">`; };
const lag = (S, id) => (id === 'me' ? { name: S.club.name, kit: S.club.kit, crest: S.club.crest, nat: S.club.nat } : VC.lagById(S, id) || { name: '?', kit: S.club.kit, crest: [0, 0], nat: '' });

// ---------- lottningen ----------
function lagRad(S, m, id) {
  const L = lag(S, id), sc = m.s ? (m.h === id ? m.s[0] : m.s[1]) : '';
  const st = m.v ? (m.v === id ? 'vinn' : 'forl') : '';
  return `<div class="vclag ${id === 'me' ? 'jag' : ''} ${st}" ${id !== 'me' ? `data-act="lag" data-id="${id}"` : ''}>${crest(L.kit, L.crest, 1)}${L.nat ? flag(L.nat) : ''}<span>${esc(L.name)}</span><b>${sc}${m.skott && m.v === id ? '*' : ''}</b></div>`;
}
function matchKort(S, m) { return `<div class="vcmatch">${lagRad(S, m, m.h)}${lagRad(S, m, m.a)}</div>`; }
export function lottning(S, v = VC.iAr(S) || S.vc) {
  if (!v) return '';
  const antal = [4, 2, 1];
  return [0, 1, 2].map((k) => {
    const ms = v.ronder[k];
    const kort = ms ? ms.map((m) => matchKort(S, m)).join('') : Array.from({ length: antal[k] }, () => `<div class="vcmatch tom">${t('Väntar på {r}', 'Waiting for the {r}', { r: rn()[k - 1] })}</div>`).join('');
    return `<div class="vcrunda"><p class="rubrik">${k === 2 ? icon('vcpokal', 1) + ' ' : ''}${RN()[k]}</p><div class="vcgrid r${k}">${kort}</div></div>`;
  }).join('') + (v.ronder.some((r) => r.some((m) => m.skott)) ? `<p class="liten">${t('* oavgjort: vidare på fler skott', '* draw: through on more shots')}</p>` : '');
}
const prisText = () => t('Prispengar {a} · {b} · {c}, och {d} till vinnaren. Semifinalen och finalen spelas borta: resa {r} per match.', 'Prize money {a} · {b} · {c}, and {d} to the winner. The semi-final and final are away: travel {r} per match.',
  { a: num(VC.PRIS[0]), b: num(VC.PRIS[1]), c: num(VC.PRIS[2]), d: num(VC.POKAL), r: num(VC.RESA) });
function status(S, v) {
  const vin = VC.vinnare(v);
  if (v.vann) return `<p class="mitt stor vcguld">${t('Ni vann Världscupen!', 'You won the World Cup!')}</p>`;
  if (v.ute) return `<p class="mitt">${t('Utslagna i {r}.', 'Knocked out in the {r}.', { r: rn()[v.utRond] })}${vin ? ' ' + t('Vinnare: {l}', 'Winner: {l}', { l: `<b>${esc(lag(S, vin).name)}</b>` }) : ''}</p>`;
  const nm = G0.nextMatch(S);
  if (nm.type !== 'vc') return '';
  const o = lag(S, nm.opp);
  return `<p class="mitt"><b>${t('Nästa: {r}', 'Next: {r}', { r: rn()[nm.vcRound] })} · ${nm.home ? t('hemma mot', 'home vs') : t('borta mot', 'away at')} ${esc(o.name)}</b></p>`;
}
export function openVarldscup(G, back = null) {
  const S = G.S, v = VC.iAr(S) || S.vc;
  if (!v) { malInfo(G); return; }
  sheet(t('Världscupen', 'The World Cup'), 'vcpokal', (acts) => {
    acts.lag = (el) => { play('click'); openLagkort(G, +el.dataset.id, () => openVarldscup(G, back)); };
    acts.ok = () => { play('click'); if (back) back(); else closeSheet(); };
    return `<div class="vchuvud">${pokalBild()}<span class="txt"><b>${t('Säsong {n}', 'Season {n}', { n: v.s })}</b><small>${t('Åtta toppklubbar från hela världen. Tre vinster till pokalen.', 'Eight top clubs from around the world. Three wins to the trophy.')}</small></span></div>
      ${status(S, v)}${lottning(S, v)}<p class="liten">${prisText()}</p>
      <div class="fot"><button class="knapp gron" data-act="ok" style="width:100%;min-height:52px">${back ? t('Tillbaka', 'Back') : t('Fortsätt', 'Continue')}</button></div>`;
  }, { name: 'varldscup' });
}
// före kvalet: vad som krävs
function malInfo(G) {
  const S = G.S;
  sheet(t('Världscupen', 'The World Cup'), 'vcpokal', (acts) => {
    acts.ok = () => closeSheet();
    return `<div class="vchuvud">${pokalBild()}<span class="txt"><b>${t('Topp 2 → Världscupen', 'Top 2 → World Cup')}</b><small>${S.div === 0 ? t('Du ligger {p} i {d}.', 'You are {p} in the {d}.', { p: ordinal(G0.myPos(S)), d: divName(0) }) : t('Gå upp till {d} först.', 'Get up to the {d} first.', { d: divName(0) })}</small></span></div>
      <p>${t('De två bästa i {d} spelar Världscupen efter säsongen: åtta toppklubbar från spelets länder, kvartsfinal, semifinal och final.', 'The top two in the {d} play the World Cup after the season: eight top clubs from the countries in the game, quarter-final, semi-final and final.', { d: divName(0) })}</p>
      <p class="liten">${prisText()}</p>
      <div class="fot"><button class="knapp gron" data-act="ok" style="width:100%;min-height:52px">${t('Fortsätt', 'Continue')}</button></div>`;
  }, { name: 'varldscup' });
}

// ---------- inbjudan, pokalen och utslagna ----------
function inbjudan(G, next) {
  const S = G.S, v = VC.iAr(S); if (!v) { next?.(); return; }
  v.sett = 1; G.persist();
  let gatt = false;
  const vidare = () => { if (gatt) return; gatt = true; closeSheet(); refresh(G); next?.(); };
  sheet(t('Klara för Världscupen!', 'Into the World Cup!'), 'vcpokal', (acts) => {
    acts.ok = vidare;
    acts.lag = (el) => { gatt = true; play('click'); openLagkort(G, +el.dataset.id, () => openVarldscup(G)); };
    return `<div class="belon vcfest">${pokalBild('hopp')}<p class="stor">${t('{p} plats i {d}', '{p} place in the {d}', { p: ordinal(G0.myPos(S)), d: divName(0) })}</p>
      <p>${t('Nu väntar Världscupen: åtta toppklubbar från hela världen. Vinn tre matcher så är pokalen er.', 'Now the World Cup awaits: eight top clubs from around the world. Win three matches and the trophy is yours.')}</p></div>
      ${lottning(S, v)}<p class="liten">${prisText()}</p>
      <div class="fot"><button class="knapp gron" data-act="ok" id="vc-ok" style="width:100%;min-height:52px">${icon('vcpokal', 1)} ${t('Till kvartsfinalen', 'To the quarter-final')}</button></div>`;
  }, { name: 'vcinbjudan', onClose: () => { if (!gatt) { gatt = true; refresh(G); next?.(); } } });
  play('fanfare'); konfetti(24);
  G.st8?.('varldscup_kval');
}
function pokalen(G, R, next) {
  const S = G.S;
  let gatt = false;
  const vidare = () => { if (gatt) return; gatt = true; closeSheet(); refresh(G); next?.(); };
  sheet(t('VÄRLDSMÄSTARE!', 'WORLD CHAMPIONS!'), 'vcpokal', (acts) => {
    acts.ok = vidare;
    acts.skap = () => { gatt = true; openPokal(G); };
    return `<div class="belon vcfest">${pokalBild('hopp')}<p class="stor vcguld">${esc(S.club.name)}</p>
      <p>${t('Ni vann Världscupen! Pokalen står nu i pokalskåpet.', 'You won the World Cup! The trophy now stands in the trophy cabinet.')}</p>
      <p>${icon('mynt')} ${t('Prispengar och pokalen: {n}', 'Prize money and the trophy: {n}', { n: num(R.money.prize) })}</p>
      <p>${icon('hjarta')} ${t('Supportrarna strömmar till: nu {n}', 'The fans pour in: now {n}', { n: num(S.fans) })}</p></div>
      <div class="fot grid2"><button class="knapp" data-act="skap">${icon('pokalskap', 1)} ${t('Pokalskåpet', 'Trophy cabinet')}</button><button class="knapp gron" data-act="ok" id="vc-ok" style="min-height:52px">${t('Fortsätt', 'Continue')}</button></div>`;
  }, { name: 'vcpokalen', onClose: () => { if (!gatt) { gatt = true; refresh(G); next?.(); } } });
  play('fanfare'); konfetti(40); setTimeout(() => konfetti(30), 900);
  G.st8?.('varldscup_vann'); G.happy?.('varldscup');
}
function utslagna(G, R, next) {
  const S = G.S, v = VC.iAr(S) || S.vc;
  let gatt = false;
  const vidare = () => { if (gatt) return; gatt = true; closeSheet(); refresh(G); next?.(); };
  sheet(t('Utslagna ur Världscupen', 'Out of the World Cup'), 'vcpokal', (acts) => {
    acts.ok = vidare;
    acts.lag = (el) => { gatt = true; play('click'); openLagkort(G, +el.dataset.id, () => openVarldscup(G)); };
    return `${status(S, v)}<p class="liten mitt">${t('Världscupen kommer tillbaka nästa år om ni slutar topp 2 igen.', 'The World Cup comes back next year if you finish in the top 2 again.')}</p>${lottning(S, v)}
      <div class="fot"><button class="knapp gron" data-act="ok" id="vc-ok" style="width:100%;min-height:52px">${t('Avsluta säsongen', 'Finish the season')}</button></div>`;
  }, { name: 'vcute', onClose: () => { if (!gatt) { gatt = true; refresh(G); next?.(); } } });
  G.st8?.('varldscup_ute', { plats: 'r' + (v?.utRond ?? 0) });
}
// efter matchrapporten (skarmar.afterReport): inbjudan efter sista serieomgången, pokalen eller utslagna efter en
// cupmatch. Svarar true när en ruta visas; next körs när den stängs (då fortsätter afterReport).
export function efterRapport(G, R, next) {
  const S = G.S, v = VC.iAr(S);
  if (!v) return false;
  if (R.type === 'league' && !v.sett && G0.nextMatch(S).type === 'vc') { setTimeout(() => inbjudan(G, next), 200); return true; }
  if (R.type === 'vc' && !R._vc && (R.vcWon || R.vcOut)) { R._vc = true; setTimeout(() => (R.vcWon ? pokalen : utslagna)(G, R, next), 200); return true; }
  return false;
}
// Spela-knappen: har inbjudan inte visats (appen stängdes efter sista omgången) kommer den först
export function foreMatch(G, spela) {
  const v = VC.iAr(G.S);
  if (v && !v.sett && G0.nextMatch(G.S).type === 'vc') { inbjudan(G, spela); return true; }
  return false;
}

// ---------- rader i andra rutor ----------
export const matchRubrik = (nm) => `${t('Världscupen', 'The World Cup')} · ${rn()[nm.vcRound] ?? ''}`;
export function rapportHtml(R) {
  const txt = R.vcWon ? t('VÄRLDSMÄSTARE!', 'WORLD CHAMPIONS!') : R.vcThrough ? t('Vidare i Världscupen! Nästa: {r}', 'Through in the World Cup! Next: {r}', { r: rn()[(R.vcRound ?? 0) + 1] }) : t('Utslagna ur Världscupen', 'Out of the World Cup');
  return `<p class="mitt"><b>${icon('vcpokal', 1)} ${txt}</b></p>`;
}
export const resaHtml = (money) => (money?.resa ? `<div class="rad" style="padding:2px 4px"><span class="txt">${t('Resa och hotell', 'Travel and hotel')}</span><b style="color:#c23e3a">−${num(money.resa)}</b></div>` : '');
export function sasongSlutHtml(r) {
  if (!r?.vc) return '';
  const txt = [t('Kvartsfinal', 'Quarter-final'), t('Semifinal', 'Semi-final'), t('Final', 'Final'), t('Vann!', 'Won!')][r.vc - 1];
  return `<div class="panel nasta"><p class="rubrik">${icon('vcpokal', 1)} ${t('Världscupen: {r}', 'The World Cup: {r}', { r: txt })}</p></div>`;
}
// Mål-rutan och tabellen: målet för den som spelar i Pixelligan
export function malRad(S) {
  if (S.div !== 0) return '';
  const pos = G0.myPos(S), ok = pos <= 2;
  return `<div class="malrad vcmal ${ok ? 'klar' : ''}" data-act="vc" id="mal-vc"><span class="malik">${icon('vcpokal')}</span><span class="txt"><b>${t('Topp 2 → Världscupen', 'Top 2 → World Cup')}</b><small>${t('Du ligger {p} i {d}.', 'You are {p} in the {d}.', { p: ordinal(pos), d: divName(0) })}</small></span></div>`;
}
export const tabellText = () => t('Vinn Pixelligan! Topp 2 spelar Världscupen efter säsongen.', 'Win the Pixel League! The top 2 play the World Cup after the season.');
// Tabell → Cupen: världscupen under Bycupen
export function cupFlik(S) {
  if (S.div !== 0 && !VC.iAr(S)) return '';
  return `<p><button class="knapp gul" data-act="vc" id="cup-vc" style="width:100%">${icon('vcpokal', 1)} ${VC.iAr(S) ? t('Världscupen: lottningen', 'The World Cup: the draw') : t('Topp 2 → Världscupen', 'Top 2 → World Cup')}</button></p>`;
}
// klubbskärmen: en liten skylt under kassan med målet i Pixelligan och läget i världscupen
export function tick(G) {
  const S = G.S, root = document.getElementById('ui'); if (!S || !root || !document.getElementById('hud')) return;
  let el = document.getElementById('vc-skylt');
  const v = VC.iAr(S), nm = S.div === 0 ? G0.nextMatch(S) : null;
  const visa = S.div === 0 && (!v || !v.klar);
  if (!visa) { el?.remove(); return; }
  if (!el) {
    el = document.createElement('button'); el.id = 'vc-skylt'; el.className = 'chip';
    el.addEventListener('click', (e) => { e.stopPropagation(); play('click'); openVarldscup(G); });
    root.appendChild(el);
  }
  const html = `${icon('vcpokal', 1)}<span>${nm?.type === 'vc' ? matchRubrik(nm) : t('Topp 2 → Världscupen', 'Top 2 → World Cup') + ' · ' + ordinal(G0.myPos(S))}</span>`;
  if (el.dataset.v !== html) { el.innerHTML = html; el.dataset.v = html; }
}
