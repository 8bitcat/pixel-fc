// POKALSKÅPET OCH KLUBBENS HISTORIA på skärmen (apprapporten s3). Öppnas med ett tryck på pokalskåpet på
// klubbskärmen, från Mål och från Tabell → Historik. Tre flikar: Pokaler (seriesegrar, uppflyttningar, cupvinster och
// säsongerna), Rekord och Legendarer. Logiken står i js/game/historia.js.
import { t, num, ordinal } from '../i18n.js';
import { icon, flag } from './gfx.js';
import * as HIST from '../game/historia.js';
import { ikoner } from '../view/pokalart.js';
import { ikoner as vcIkoner } from '../view/vcart.js';
import { sheet, divName } from './skarmar.js';
import { play } from '../sound.js';

ikoner(); vcIkoner();
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const POSN = { GK: ['MV', 'GK'], DF: ['B', 'DF'], MF: ['M', 'MF'], FW: ['A', 'FW'] };
const PIK = { titel: 'pokal', upp: 'silverpokal', cup: 'cuppokal', vc: 'vcpokal' };   // vc: världscupen (s9)

function pokalNamn(p) {
  if (p.typ === 'titel') return t('Seriesegrare i {d}', '{d} champions', { d: divName(p.div) });
  if (p.typ === 'upp') return t('Uppflyttning till {d}', 'Promoted to {d}', { d: divName(p.div) });
  if (p.typ === 'vc') return t('Världscupen', 'The World Cup');
  return t('Bycupen', 'The Village Cup');
}
function fliken(S, tab) {
  if (tab === 'pokaler') {
    const P = HIST.pokaler(S);
    const n = (typ) => P.filter((x) => x.typ === typ).length;
    const summa = `<div class="pokalsumma ${n('vc') ? 'fyra' : ''}">${[['titel', t('Seriesegrar', 'Titles')], ['upp', t('Uppflyttningar', 'Promotions')], ['cup', t('Cupvinster', 'Cup wins')], ...(n('vc') ? [['vc', t('Världscuper', 'World Cups')]] : [])].map(([k, txt]) => `<div>${icon(PIK[k])}<b>${n(k)}</b><small>${txt}</small></div>`).join('')}</div>`;
    const kort = P.length ? `<div class="pokalgrid">${P.slice().reverse().map((p) => `<div class="pokalkort pk-${p.typ}">${icon(PIK[p.typ])}<b>${pokalNamn(p)}</b><small>${t('Säsong {n}', 'Season {n}', { n: p.season })}</small></div>`).join('')}</div>`
      : `<p class="tom">${icon('pokalskap', 3)}<br>${t('Skåpet är tomt än. Vinn serien, gå upp eller vinn cupen, så står pokalen här.', 'The cabinet is still empty. Win the league, get promoted or win the cup, and the trophy goes here.')}</p>`;
    const sasonger = (S.history || []).slice().reverse().map((h) => `<div class="rad"><span class="txt"><b>${t('Säsong {n}', 'Season {n}', { n: h.season })}</b><small>${divName(h.div)}${h.pts != null ? ' · ' + t('{p} poäng, mål {a}–{b}', '{p} pts, goals {a}–{b}', { p: h.pts, a: h.gf, b: h.ga }) : ''}</small></span><b>${ordinal(h.pos)}</b>${h.pos === 1 ? icon('pokal', 1) : h.pos <= 2 && h.div > 0 ? icon('silverpokal', 1) : ''}${h.cup ? icon('cuppokal', 1) : ''}${h.vc === 4 ? icon('vcpokal', 1) : ''}</div>`).join('');
    return summa + kort + (sasonger ? `<p class="rubrik">${t('Säsong för säsong', 'Season by season')}</p>${sasonger}` : '');
  }
  const R = HIST.sakerstall(S);
  if (tab === 'rekord') {
    const rad = (ik, rub, val, sub) => `<div class="rad"><span>${icon(ik)}</span><span class="txt"><b>${rub}</b><small>${sub || ''}</small></span><b class="hel">${val}</b></div>`;
    const ss = (x) => (x ? t('Säsong {n}', 'Season {n}', { n: x.s }) : '');
    const tom = '–';
    return `<p class="liten">${t('Rekorden räknas från säsong {n}.', 'Records are counted from season {n}.', { n: R.fran })}</p>` +
      rad('stjarna', t('Största seger', 'Biggest win'), R.seger ? `${R.seger.gf}–${R.seger.ga}` : tom, R.seger ? `${t('mot {l}', 'vs {l}', { l: esc(R.seger.opp) })} · ${ss(R.seger)}` : t('Ingen seger än', 'No win yet')) +
      rad('boll', t('Flest mål på en säsong', 'Most goals in a season'), R.malS ? num(R.malS.n) : tom, R.malS ? `${divName(R.malS.div)} · ${ss(R.malS)}` : t('Räknas när säsongen är slut', 'Counted when the season ends')) +
      rad('tabell', t('Flest poäng på en säsong', 'Most points in a season'), R.poangS ? num(R.poangS.n) : tom, R.poangS ? `${divName(R.poangS.div)} · ${ss(R.poangS)}` : t('Räknas när säsongen är slut', 'Counted when the season ends')) +
      rad('tribun', t('Publikrekord', 'Attendance record'), R.publik ? num(R.publik.n) : tom, R.publik ? `${t('mot {l}', 'vs {l}', { l: esc(R.publik.opp) })} · ${ss(R.publik)}` : t('Ingen hemmamatch än', 'No home game yet')) +
      rad('blixt', t('Längsta segersvit', 'Longest winning run'), R.svit ? t('{n} i rad', '{n} in a row', { n: R.svit.n }) : tom, R.svit ? ss(R.svit) : '') +
      rad('hjarta', t('Flest supportrar', 'Most fans'), num(R.fans?.n || S.fans), ss(R.fans));
  }
  // legendarerna: flest mål, flest matcher och flest landskamper genom tiderna
  const lista = (rub, nyckel, enhet) => {
    const L = HIST.legendarer(S, nyckel, 5);
    if (!L.length) return '';
    return `<p class="rubrik">${rub}</p>` + L.map((x, i) => `<div class="rad legend ${x.kvar ? '' : 'borta'}"><b class="plats">${i + 1}</b>${x.nat ? flag(x.nat) : ''}<span class="txt"><b>${esc(x.namn)}</b><small>${t(...POSN[x.pos] || POSN.MF)}${x.kvar ? '' : ' · ' + t('har lämnat klubben', 'has left the club')}</small></span><b class="hel">${enhet(x[nyckel])}</b></div>`).join('');
  };
  const html = lista(t('Flest mål', 'Most goals'), 'mal', (n) => t('{n} mål', '{n} goals', { n })) +
    lista(t('Flest matcher', 'Most games'), 'matcher', (n) => t('{n} matcher', '{n} games', { n })) +
    lista(t('Flest landskamper', 'Most caps'), 'landskamper', (n) => t('{n} landskamper', '{n} caps', { n }));
  return html || `<p class="tom">${t('Spela matcher, så växer legendarerna fram här.', 'Play matches and the legends will appear here.')}</p>`;
}
export function openPokal(G, tab = 'pokaler') {
  const S = G.S; if (!S) return;
  HIST.sakerstall(S);
  G.st8('pokalskap');
  let sh = null;
  sh = sheet(t('Pokalskåpet', 'Trophy cabinet'), 'pokalskap', (acts) => {
    acts.tab = (el) => { tab = el.dataset.t; play('click'); sh?.render(); };
    const tabs = `<div class="flikar">${[['pokaler', t('Pokaler', 'Trophies')], ['rekord', t('Rekord', 'Records')], ['legender', t('Legendarer', 'Legends')]].map(([k, n]) => `<button class="${tab === k ? 'akt' : ''}" data-act="tab" data-t="${k}" id="pk-${k}">${n}</button>`).join('')}</div>`;
    return tabs + fliken(S, tab);
  }, { name: 'pokal' });
}
