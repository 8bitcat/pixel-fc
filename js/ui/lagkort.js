// LAGKORTET (apprapporten s11): tryck på ett lag i tabellen, under Serier, i Matcher och Cupen, eller på motståndaren
// i matchens resultatruta, så visas lagets märke, dräkt, arena, styrka, form, inbördes möten och truppen. Datorlagens
// trupp är fast per lag och säsong (sim.aiSquad), så det är samma spelare som möter dig i matchen.
import { t, num, ordinal } from '../i18n.js';
import { icon, crest, flag, playerUrl } from './gfx.js';
import * as G0 from '../game/sim.js';
import { ovr, fullName } from '../game/data.js';
import { sheet, closeSheet, divName, natName, openPlayer } from './skarmar.js';
import { play } from '../sound.js';
import { openAiSpelare } from './bud.js';   // bud på datorlagens spelare (s7)

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const POSN = { GK: ['MV', 'GK'], DF: ['B', 'DF'], MF: ['M', 'MF'], FW: ['A', 'FW'] };
export const posName = (p) => t(...POSN[p]);
const LOOK = { skin: 1, hair: 0, hairCol: 1, beard: 0 };
const byPos = (a, b) => 'GDMF'.indexOf(a.pos[0]) - 'GDMF'.indexOf(b.pos[0]) || ovr(b) - ovr(a);
// formen som små rutor: grön vinst, gul oavgjort, röd förlust (nyast till vänster)
export const formRutor = (f) => (f.length ? f.map((x) => `<i class="formr ${x}">${x === 'V' ? '✓' : x === 'O' ? '–' : '✕'}</i>`).join('') : `<small class="liten">${t('Inga matcher än', 'No games yet')}</small>`);
// en spelarrad utan konditionsstapel (andras lag)
export const truppRad = (p, attr = '') => `<div class="rad" ${attr}><span class="pos ${p.pos}">${posName(p.pos)}</span><span class="txt"><b>${p.gold ? icon('guld', 1) + ' ' : ''}${flag(p.nat)} ${esc(fullName(p))}</b><small>${esc(natName(p.nat))} · ${t('{a} år', 'age {a}', { a: p.age })}</small></span><span class="ovr ${p.gold ? 'guld' : ''}">${ovr(p)}</span></div>`;

export function openLagkort(G, id, back = null, opt = {}) {
  const S = G.S;
  const T = G0.teamById(S, id); if (!T) return;
  const me = id === 'me';
  sheet(T.name, null, (acts) => {
    acts.tillbaka = () => { play('click'); if (back) back(); else closeSheet(); };
    acts.spelare = (el) => openPlayer(G, +el.dataset.id, () => openLagkort(G, id, back));
    acts.aispelare = (el) => openAiSpelare(G, id, +el.dataset.id, () => openLagkort(G, id, back));
    const squad = (me ? S.squad.slice() : G0.aiSquad(S, id)).sort(byPos);
    const L = me ? { formation: S.formation, xi: G0.lineupPlayers(S) } : G0.aiLineup(S, id, squad.slice());
    const xiIds = new Set(L.xi.map((p) => p.id));
    const str = me ? G0.squadStr(S) : Math.round(L.xi.reduce((a, p) => a + ovr(p), 0) / Math.max(1, L.xi.length));
    const A = G0.teamArena(S, id);
    const inDiv = T.div === S.div, tab = inDiv ? G0.sortedTable(S) : [];
    const pos = inDiv ? tab.findIndex((r) => r.id === id) + 1 : 0;
    const h = !me && S.h2h?.[id];
    const nm = G0.nextMatch(S), nasta = !me && nm.type !== 'seasonEnd' && nm.opp === id ? nm : null;
    const kit = T.kit || S.club.kit;
    const rader = (xs) => xs.map((p) => truppRad(p, `data-act="${me ? 'spelare' : 'aispelare'}" data-id="${p.id}"`)).join('');
    return `<div class="forhand lagkort-hd">${crest(kit, T.crest, 4)}<img class="px" src="${playerUrl(kit, LOOK, 3)}" width="48" height="66" alt=""><span><b>${esc(T.name)}</b><small>${esc(divName(T.div))}${pos ? ' · ' + t('{p} plats', '{p} place', { p: ordinal(pos) }) : ''}</small></span></div>
      <div class="lagfakta">
        <div><small>${t('Styrka', 'Strength')}</small><b>${str}</b></div>
        <div><small>${t('Arena', 'Stadium')}</small><b>${icon('tribun', 1)} ${num(A.cap)}</b></div>
        <div><small>${t('Form', 'Form')}</small><b class="formrad">${formRutor(G0.teamForm(S, id))}</b></div>
      </div>
      ${nasta ? `<p class="mitt"><b>${nasta.home ? t('Nästa match: hemma mot {l} ({p})', 'Next match: home vs {l} ({p})', { l: esc(T.name), p: pos ? ordinal(pos) : '–' }) : t('Nästa match: borta mot {l} ({p})', 'Next match: away at {l} ({p})', { l: esc(T.name), p: pos ? ordinal(pos) : '–' })}</b></p>` : ''}
      ${me ? '' : `<p class="rubrik">${t('Inbördes möten', 'Head to head')}</p>` + (h ? `<p class="liten">${t('Vinster {w} · oavgjorda {d} · förluster {l} · mål {gf}–{ga}', 'Wins {w} · draws {d} · losses {l} · goals {gf}–{ga}', { w: h.w, d: h.d, l: h.l, gf: h.gf, ga: h.ga })}</p>` +
        h.sen.map(([sn, typ, gf, ga, hem]) => `<div class="rad smal"><i class="formr ${gf > ga ? 'V' : gf === ga ? 'O' : 'F'}">${gf > ga ? '✓' : gf === ga ? '–' : '✕'}</i><span class="txt">${t('Säsong {n}', 'Season {n}', { n: sn })} · ${typ === 'c' ? t('Cupen', 'Cup') : t('Serien', 'League')} · ${hem ? t('Hemma', 'Home') : t('Borta', 'Away')}</span><b>${gf}–${ga}</b></div>`).join('')
        : `<p class="tom">${t('Ni har inte mötts än.', 'You have not met yet.')}</p>`)}
      <p class="rubrik">${t('Trupp', 'Squad')} · ${L.formation}</p>
      <p class="liten">${me ? t('Tryck på en spelare för spelarkortet.', 'Tap a player to see the player card.') : t('Samma spelare hela säsongen. Tryck på en spelare för att lägga ett bud.', 'The same players all season. Tap a player to make an offer.')}</p>
      <p class="liten"><b>${t('Elvan', 'Starting XI')}</b></p>${rader(squad.filter((p) => xiIds.has(p.id)))}
      <p class="liten"><b>${t('Bänken', 'Bench')}</b></p>${rader(squad.filter((p) => !xiIds.has(p.id)))}
      <div class="fot"><button class="knapp" data-act="tillbaka" style="width:100%">${back ? t('Tillbaka', 'Back') : t('Stäng', 'Close')}</button></div>`;
  }, { name: 'lagkort', onClose: opt.onClose });
}
