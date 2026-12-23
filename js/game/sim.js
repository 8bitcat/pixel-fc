// KLUBBEN OCH SERIEN: sparfilen, tabellen, spelschemat, ekonomin, byggnaderna, träningen, värvningarna, akademin,
// cupen och säsongsslutet. Inget här ritar något. Tiden räknas i riktiga millisekunder (Date.now()), så att kassan,
// träningen och konditionen fortsätter när appen är stängd.
import { rng, freshSeed, clamp } from './rng.js';
import {
  DIVS, TEAM_LIST, TEAMS_PER_DIV, ROUNDS, CUP_AFTER, KEEPER_KITS, makePlayer, makeSquad, ovr, value, wage,
  setPid, slots, FORMATION_IDS, posFit, ovrAt,
} from './data.js';
import { CALLUP, BREAK_AFTER, pickNation, pickName, nationForLang } from './nationer.js';
import { createMatch, playAll, quickResult, result as matchResult } from './match.js';
import { lagNamn } from './lagnamn.js';
import * as MAL from './mal.js';      // säsongsmålen och dagens uppdrag (s1)
import * as HIST from './historia.js'; // pokalerna, rekorden och legendarerna (s3)
import * as TR from './transfer.js';    // transfermarknaden: bud, lån och kontrakt (s7)
import * as AK from './akademi.js';     // akademins trupp, inriktning och årets kull (s8)
import * as VC from './varldscup.js';   // världscupen efter Pixelligan (s9)

export const SAVE_V = 1;
const MIN = 60000, HOUR = 3600000, DAY = 86400000;
export const SQUAD_MAX = 22, SQUAD_MIN = 14;
export const OFFLINE_CAP_H = 8;
export const FIT_FULL_MIN = 22;          // minuter från helt slut till utvilad (balansen 23 dec, förut 30)
// statistikens krok: main.js sätter hooks.ev = (namn, fält) => stats8.h(namn, fält). Provverktygen (node) lämnar den tom.
export const hooks = { ev: null };
const ev = (namn, falt) => { try { hooks.ev?.(namn, falt); } catch { /* statistiken får aldrig stoppa spelet */ } };

// ---------- byggnaderna ----------
// Läktarna har nivå 1–10 (s6, 21 dec: förut 1–5). Nivå 6–10 ger färre nya platser per krona ju högre man kommer, så att
// de är något att spara till i Riksettan och Pixelligan utan att kassan skenar.
export const BUILDINGS = {
  lang: { name: 'Långsidestribun', icon: 'tribun', cost: [600, 800, 2300, 6700, 15000, 21000, 30000, 57000, 76000, 144000], cap: [0, 150, 400, 1000, 2500, 6000, 7000, 8000, 9000, 10000, 11000], desc: 'Fler åskådare på hemmamatcherna' },
  kort: { name: 'Kortsidesläktare', icon: 'tribun', cost: [400, 600, 1700, 4600, 13000, 19000, 28000, 51000, 68000, 130000], cap: [0, 120, 360, 900, 2200, 5200, 6000, 6800, 7600, 8400, 9200], desc: 'Ståplats bakom målen: fler åskådare' },
  kiosk: { name: 'Kiosk', icon: 'kiosk', cost: [300, 300, 1100, 2700, 8000, 12000, 20000, 32000, 46000, 79000], perFan: [0, 0.5, 1, 1.6, 2.4, 3.5, 3.7, 3.9, 4.1, 4.3, 4.5], perHour: [0, 20, 50, 110, 220, 420, 500, 600, 720, 860, 1000], desc: 'Korv och saft: intäkt per åskådare och varje timme' },
  klubbhus: { name: 'Klubbhus', icon: 'klubbhus', cost: [800, 1000, 2600, 6100, 16000, 20000, 29000, 54000, 70000, 134000], perHour: [0, 40, 100, 220, 450, 900, 1100, 1350, 1650, 2000, 2400], desc: 'Sponsorerna betalar varje timme' },
  traning: { name: 'Träningsplan', icon: 'kon', cost: [500, 700, 2000, 5000, 14000, 17000, 26000, 48000, 65000, 120000], speed: [1, 0.85, 0.7, 0.55, 0.45, 0.35, 0.34, 0.33, 0.32, 0.31, 0.3], gain: [1, 1.1, 1.25, 1.4, 1.6, 1.8, 1.83, 1.86, 1.9, 1.95, 2], desc: 'Snabbare träning som ger mer' },
  akademi: { name: 'Ungdomsakademi', icon: 'akademi', cost: [1000, 1100, 3000, 6700, 18000], desc: 'En ny talang varje dag' },
  ljus: { name: 'Strålkastare', icon: 'ljus', cost: [700, 900, 2500, 5500, 14000, 18000, 27000, 50000, 66000, 125000], fans: [0, 0.08, 0.16, 0.24, 0.32, 0.4, 0.42, 0.44, 0.46, 0.48, 0.5], desc: 'Kvällsmatcher lockar fler åskådare' },
  parkering: { name: 'Parkering', icon: 'parkering', cost: [400, 500, 1300, 3200, 9000, 13000, 22000, 36000, 51000, 91000], ticket: [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.52, 0.54, 0.56, 0.58, 0.6], desc: 'Biljetterna kan kosta mer' },
  butik: { name: 'Fanshop', icon: 'fanshop', cost: [500, 700, 1600, 3800, 11000, 15000, 24000, 42000, 58000, 108000], perHour: [0, 0.04, 0.08, 0.14, 0.22, 0.32, 0.33, 0.34, 0.35, 0.36, 0.37], desc: 'Halsdukar och tröjor: intäkt varje timme per supporter' },
  // de nya byggnaderna i de högsta serierna (s6): nivå 1 kräver Riksettan, nivå 2–3 Pixelligan (`need`)
  vip: { name: 'VIP-loge', icon: 'vip', cost: [128000, 249000, 371000, 441000, 510000, 580000, 650000, 719000, 789000, 858000], need: [2, 2, 1, 1, 1, 1, 1, 0, 0, 0], perMatch: [0, 15000, 35000, 70000, 72000, 74000, 76000, 78000, 80000, 82000, 85000], desc: 'Gäster betalar varje hemmamatch' },
  skarm: { name: 'Storbildsskärm', icon: 'skarm', cost: [87000, 209000, 336000, 406000, 476000, 545000, 615000, 684000, 754000, 824000], need: [2, 2, 1, 1, 1, 1, 1, 0, 0, 0], perMatch: [0, 4000, 9000, 18000, 19000, 20000, 21000, 22000, 23000, 24000, 26000], fansTak: [0, 0.1, 0.2, 0.3, 0.31, 0.32, 0.33, 0.34, 0.35, 0.36, 0.38], fansVinst: [0, 0.25, 0.5, 0.8, 0.82, 0.84, 0.86, 0.88, 0.9, 0.92, 0.95], desc: 'Fler supportrar och reklam varje hemmamatch' },
  museum: { name: 'Klubbmuseum', icon: 'museum', cost: [104000, 226000, 348000, 418000, 487000, 557000, 626000, 696000, 766000, 835000], need: [2, 2, 1, 1, 1, 1, 1, 0, 0, 0], perHour: [0, 250, 600, 1200, 1300, 1400, 1500, 1600, 1700, 1850, 2000], perPokal: [0, 25, 50, 90, 94, 98, 102, 106, 110, 115, 120], desc: 'Pokalerna lockar besökare varje timme' },
  hotell: { name: 'Spelarhotell', icon: 'hotell', cost: [151000, 267000, 383000, 458000, 528000, 603000, 673000, 748000, 818000, 893000], need: [2, 2, 1, 1, 1, 1, 1, 0, 0, 0], fys: [0, 0.15, 0.3, 0.5, 0.52, 0.54, 0.56, 0.58, 0.6, 0.62, 0.65], perHour: [0, 300, 800, 1800, 1900, 2000, 2100, 2200, 2300, 2450, 2600], desc: 'Utvilade spelare och gäster som betalar' },
};
export const BUILD_ORDER = ['lang', 'kiosk', 'traning', 'klubbhus', 'kort', 'butik', 'ljus', 'parkering', 'akademi', 'vip', 'skarm', 'museum', 'hotell'];
export const NYA = ['vip', 'skarm', 'museum', 'hotell'];          // s6: byggnaderna som bara finns i de högsta serierna
export const maxLevel = (k) => BUILDINGS[k]?.cost.length ?? 5;
// balansen 23 dec: nivå 1–4 går att bygga redan i Byserien (förut 1–2), nivå 5–8 i Distriktet och 9–10 i
// Regionen, de fyra nya byggnaderna från Riksettan (nivå 6–10 i Pixelligan), så att det alltid finns något att spara till i stället för en klump efter varje
// uppflyttning. Alla byggnader utom akademin (5) har tio nivåer. En nivå som gick att bygga förut går fortfarande att bygga
// i samma serie, och inget pris är högre än förut.
export const levelNeedsDiv = (lvl) => (lvl <= 5 ? 4 : lvl <= 9 ? 3 : 2);
// personalens nivå 3, 4 och 5 kräver Distriktet, Regionen och Riksettan (som förut), nivå 6–10 Pixelligan
export const personalNeedsDiv = (lvl) => (lvl <= 2 ? 4 : lvl === 3 ? 3 : lvl === 4 ? 2 : lvl === 5 ? 1 : 0);
export const needDiv = (k, lvl) => BUILDINGS[k]?.need?.[lvl - 1] ?? levelNeedsDiv(lvl);
// det som en gång låsts upp förblir upplåst, även om klubben åker ur serien (balansen 23 dec)
export const hogst = (S) => Math.min(S.div, S.bestDiv ?? S.div);
export function buildInfo(S, k) {
  const B = BUILDINGS[k], lvl = S.buildings[k] || 0, top = B.cost.length;
  if (lvl >= top) return { lvl, top, max: true };
  const cost = B.cost[lvl], need = needDiv(k, lvl + 1);
  return { lvl, top, cost, need, locked: hogst(S) > need, canAfford: S.cash >= cost };
}
export function build(S, k) {
  const I = buildInfo(S, k);
  if (!I.max && !I.locked && !I.canAfford) ev('kassa_racker_inte', { plats: 'bygg_' + k });
  if (I.max || I.locked || !I.canAfford) return false;
  S.cash -= I.cost; S.buildings[k] = I.lvl + 1; S.stats.built++;
  news(S, 'built', { b: k, lvl: I.lvl + 1 });
  MAL.handelse(S, 'bygg');
  return true;
}
// ---------- personalen (s2) ----------
// Tre anställda med lön per match (en match = en spelvecka). Varje nivå kostar en gång att anställa och höjer lönen.
// Nivå 3, 4 och 5 kräver samma serie som byggnaderna. Effekterna:
//   tränare:    träningen ger +12 % per nivå (utöver träningsplanen och Proffstränaren)
//   fystränare: konditionen kommer tillbaka 20 % fortare per nivå, och från nivå 2 är skadorna en match kortare (nivå 4: två)
//   scoutchef:  transferlistans spelare är 1,5 bättre per nivå, en spelare till på nivå 2 och 4, och större chans till guld
export const PERSONAL = {
  tranare: { icon: 'tranare', cost: [1500, 3000, 8600, 32000, 106000, 517000, 654000, 790000, 927000, 1064000], lon: [0, 25, 100, 450, 2000, 7000, 8000, 9000, 10000, 11000, 12000] },
  fys: { icon: 'blixt', cost: [1200, 2500, 7400, 27000, 91000, 486000, 623000, 760000, 897000, 1034000], lon: [0, 20, 80, 380, 1700, 6000, 7000, 8000, 9000, 10000, 11000] },
  scout: { icon: 'scout', cost: [1800, 3600, 9800, 38000, 122000, 562000, 699000, 836000, 973000, 1110000], lon: [0, 30, 120, 500, 2200, 8000, 9000, 10000, 11000, 12000, 13000] },
};
// effekten av nivå 6–10 (balansen 23 dec, Pixelligan) är mindre än av de fem första: tränaren +4 %, fystränaren +6 % och
// scoutchefen +0,3 i betyg per nivå. Skadorna och antalet spelare på listan är som på nivå 5.
export const PERS_TOPP = 10;
const over = (l) => Math.max(0, l - 5), upp5 = (l) => Math.min(5, l);
export const tranarPct = (l) => 12 * upp5(l) + 4 * over(l);
export const fysPct = (l) => 20 * upp5(l) + 6 * over(l);
export const scoutBetyg = (l) => 1.5 * upp5(l) + 0.3 * over(l);
export const PERSONAL_ORDER = ['tranare', 'fys', 'scout'];
export const personal = (S, k) => S.personal?.[k] || 0;
export const personalLon = (S) => PERSONAL_ORDER.reduce((a, k) => a + PERSONAL[k].lon[personal(S, k)], 0);
export const fysFaktor = (S) => 1 + fysPct(personal(S, 'fys')) / 100 + BUILDINGS.hotell.fys[S.buildings.hotell | 0];   // + spelarhotellet (s6)
export const scoutAntal = (S) => Math.floor(upp5(personal(S, 'scout')) / 2);
export function personalInfo(S, k) {
  const P = PERSONAL[k], lvl = personal(S, k);
  if (lvl >= PERS_TOPP) return { lvl, max: true, lon: P.lon[lvl] };
  const cost = P.cost[lvl], need = personalNeedsDiv(lvl + 1);
  return { lvl, cost, need, lon: P.lon[lvl], lonNy: P.lon[lvl + 1], locked: hogst(S) > need, canAfford: S.cash >= cost };
}
export function anstall(S, k) {
  const I = personalInfo(S, k);
  if (!I.max && !I.locked && !I.canAfford) ev('kassa_racker_inte', { plats: 'personal_' + k });
  if (I.max || I.locked || !I.canAfford) return false;
  S.cash -= I.cost; S.personal = { tranare: 0, fys: 0, scout: 0, ...S.personal, [k]: I.lvl + 1 };
  news(S, 'personal', { k, lvl: I.lvl + 1 });
  return true;
}

export const capacity = (S) => 100 + BUILDINGS.lang.cap[S.buildings.lang] + BUILDINGS.kort.cap[S.buildings.kort];
// klubbens stjärnor: summan av byggnadernas nivåer, 0–5 stjärnor
export const clubStars = (S) => Math.min(5, Math.floor(Object.values(S.buildings).reduce((a, b) => a + b, 0) / 8));
export function incomePerHour(S) {
  const b = S.buildings;
  return Math.round(BUILDINGS.kiosk.perHour[b.kiosk] + BUILDINGS.klubbhus.perHour[b.klubbhus] + BUILDINGS.butik.perHour[b.butik] * S.fans + museumPerHour(S) + BUILDINGS.hotell.perHour[b.hotell | 0]);
}
// s6: museet tjänar mer för varje pokal i pokalskåpet; VIP-logen och storbildsskärmen betalar per hemmamatch
export const pokalAntal = (S) => HIST.pokaler(S).length;
export const museumPerHour = (S) => { const l = S.buildings.museum | 0; return l ? BUILDINGS.museum.perHour[l] + BUILDINGS.museum.perPokal[l] * pokalAntal(S) : 0; };
export const arenaPerMatch = (S) => BUILDINGS.vip.perMatch[S.buildings.vip | 0] + BUILDINGS.skarm.perMatch[S.buildings.skarm | 0];

// Datorlagens styrka per serie (Pixelligan … Byserien). Klubbar som startar från och med balansen 23 dec (S.bal = 2) möter
// starkare lag i de högre serierna, så att Pixelligan är ett mål för flera veckor. Äldre sparfiler behåller sina lag.
export const STYRKA2 = [90, 88, 75, 54, 34];
export const serieStyrka = (S, div) => (S.bal >= 2 ? STYRKA2[div] : DIVS[div].lvl);

// ---------- nytt spel ----------
export function newGame(opt = {}) {
  const seed = opt.seed ?? freshSeed();
  const r = rng(seed);
  const S = {
    v: SAVE_V, bal: 2, seed, created: Date.now(), now: Date.now(),
    club: { name: opt.name || 'Meadow FC', kit: opt.kit, crest: opt.crest || [0, 0], keeperKit: KEEPER_KITS[0], nat: opt.nat || 'EN' },
    div: 4, season: 1, round: 0, cash: 2000, fans: 150, bestDiv: 4,
    teams: [], fixtures: [], table: {}, cup: null, history: [],
    buildings: { lang: 0, kort: 0, kiosk: 0, klubbhus: 0, traning: 0, akademi: 0, ljus: 0, parkering: 0, butik: 0, vip: 0, skarm: 0, museum: 0, hotell: 0 },
    personal: { tranare: 0, fys: 0, scout: 0 },
    squad: [], lineup: [], formation: '4-4-2', tactic: 'bal', tackling: 'norm',
    training: null, transfers: { day: '', list: [] }, youth: { day: '', list: [] },
    lastTick: Date.now(), pending: 0, fitTick: Date.now(),
    stats: { matches: 0, wins: 0, draws: 0, losses: 0, gf: 0, ga: 0, built: 0, signed: 0, trained: 0, titles: 0, cups: 0, promotions: 0, firstWin: 0 },
    log: [], lastMatch: null, guide: { step: 0, done: false }, h2h: {},
  };
  // lagen: 39 påhittade + vår klubb sist i Byserien. Namnen från klubbens land (js/game/lagnamn.js, s5): lägre serier
  // bara hemlandet, högre upp blandat. Egen slump, så att resten av den nya klubben blir som förut med samma frö.
  const names = lagNamn(rng((seed ^ 0x9e3779b9) >>> 0), S.club.nat, TEAM_LIST.length, TEAMS_PER_DIV, opt.lang ?? globalThis.sprak?.() ?? 'en', [S.club.name]);
  TEAM_LIST.forEach((t, i) => {
    const div = Math.floor(i / TEAMS_PER_DIV);
    S.teams.push({ id: i, name: names[i] || t.name, kit: t.kit, crest: t.crest, div, str: serieStyrka(S, div) + Math.round(r.norm() * 4) });
  });
  S.teams.push({ id: 'me', name: S.club.name, kit: S.club.kit, crest: S.club.crest, div: 4, str: 0 });
  // truppen: lite sämre än Byseriens snitt, så att det finns något att bygga
  S.squad = makeSquad(r, 32, 1.2, { home: S.club.nat, div: 4 });
  autoLineup(S);
  newSeasonFixtures(S, r);
  // första matchen mot seriens svagaste lag, så att första vinsten går att ta
  const f0 = S.fixtures[0].find((m) => m.h === 'me' || m.a === 'me');
  const o0 = teamById(S, f0.h === 'me' ? f0.a : f0.h); o0.str = Math.min(o0.str, 27);
  refreshDaily(S, Date.now(), true);
  MAL.nyaMal(S); MAL.nyDag(S); HIST.sakerstall(S); TR.sakerstall(S); AK.sakerstall(S);
  return S;
}

export const myTeam = (S) => S.teams.find((t) => t.id === 'me');
export const teamById = (S, id) => S.teams.find((t) => t.id === id) || VC.lagById(S, id);   // världscupens lag finns i S.vc (s9)
export const divTeams = (S, div = S.div) => S.teams.filter((t) => t.div === div);
// lagets styrka: elvans betyg på sina platser i formationen (fel plats drar ner)
export const squadStr = (S) => {
  const xi = lineupPlayers(S), sl = slots(S.formation);
  return xi.length ? Math.round(xi.reduce((a, p, i) => a + ovrAt(p, sl[i]?.pos || p.pos), 0) / xi.length) : 0;
};
// spelarna i elvan som står på en annan plats än sin egen: [{ p, slot, fit }]
export function wrongPlaces(S) {
  const xi = lineupPlayers(S), sl = slots(S.formation), out = [];
  xi.forEach((p, i) => { const pos = sl[i]?.pos; if (pos && p.pos !== pos) out.push({ p, slot: pos, fit: posFit(p.pos, pos) }); });
  return out;
}

// ---------- uppställningen ----------
// avstängd (rött kort, eller fem gula) eller skadad: kan inte spela nästa match
export const unavailable = (p) => (p.ban || 0) > 0 || (p.inj || 0) > 0;
export function lineupPlayers(S) {
  const map = new Map(S.squad.map((p) => [p.id, p]));
  return S.lineup.map((id) => map.get(id)).filter(Boolean);
}
// bästa elvan för formationen: bäst på sin position först, utvilade före trötta
export function autoLineup(S) {
  const sl = slots(S.formation), used = new Set(), out = [];
  const score = (p, pos) => ovrAt(p, pos) * (0.75 + 0.25 * (p.fit ?? 1)) - (p.pos === pos ? 0 : 4);
  for (const s of sl) {
    let best = null, bs = -1e9;
    for (const p of S.squad) { if (used.has(p.id) || unavailable(p)) continue; const v = score(p, s.pos); if (v > bs) { bs = v; best = p; } }
    if (best) { used.add(best.id); out.push(best.id); }
  }
  S.lineup = out;
}
// inför matchen: avstängda och skadade i elvan byts mot den bästa ersättaren för platsen
export function fixLineup(S) {
  const out = [];
  const sl = slots(S.formation);
  S.lineup.forEach((id, i) => {
    const p = S.squad.find((q) => q.id === id);
    if (p && !unavailable(p)) return;
    const pos = sl[i]?.pos;
    const best = S.squad.filter((q) => !S.lineup.includes(q.id) && !unavailable(q)).sort((a, b) => ovrAt(b, pos) * (0.75 + 0.25 * (b.fit ?? 1)) - ovrAt(a, pos) * (0.75 + 0.25 * (a.fit ?? 1)))[0];
    if (best) { out.push({ out: p, in: best }); S.lineup[i] = best.id; }
  });
  return out;
}
export function setFormation(S, fid) { if (FORMATION_IDS.includes(fid)) { S.formation = fid; autoLineup(S); } }
export function swapLineup(S, slotIx, pid) {
  const cur = S.lineup.indexOf(pid);
  const prev = S.lineup[slotIx];
  if (cur >= 0) S.lineup[cur] = prev; // byter plats med den som stod där
  S.lineup[slotIx] = pid;
}

// ---------- tiden: kassa, kondition, träning, dagens listor ----------
export function tick(S, now = Date.now()) {
  // passiv intäkt till kassaskåpet (tas emot med ett tryck), högst 8 timmar
  const dtH = Math.max(0, (now - S.lastTick) / HOUR);
  const cap = incomePerHour(S) * OFFLINE_CAP_H;
  S.pending = Math.min(cap, S.pending + incomePerHour(S) * dtH);
  S.lastTick = now;
  // konditionen återhämtar sig
  const dtM = Math.max(0, (now - S.fitTick) / MIN);
  if (dtM > 0) { const f = fysFaktor(S); for (const p of S.squad) p.fit = clamp((p.fit ?? 1) + dtM * f / FIT_FULL_MIN, 0, 1); S.fitTick = now; }
  refreshDaily(S, now);
  if (S.mal) MAL.nyDag(S, now);      // dagens uppdrag byts vid midnatt
  S.now = now;
}
export function collectPending(S) { const n = Math.floor(S.pending); S.cash += n; S.pending -= n; if (n > 0) MAL.handelse(S, 'kassa'); return n; }
export const pendingFull = (S) => incomePerHour(S) > 0 && S.pending >= incomePerHour(S) * OFFLINE_CAP_H - 1;
export const teamFit = (S) => { const xi = lineupPlayers(S); return xi.length ? xi.reduce((a, p) => a + (p.fit ?? 1), 0) / xi.length : 1; };
// när elvan är utvilad (≥ 95 %) – till notisen
export function restedAt(S, now = Date.now()) {
  const xi = lineupPlayers(S); let worst = 0;
  for (const p of xi) worst = Math.max(worst, 0.95 - (p.fit ?? 1));
  return now + Math.max(0, worst) * FIT_FULL_MIN * MIN / fysFaktor(S);
}

const dayKey = (ms) => { const d = new Date(ms); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
export function refreshDaily(S, now = Date.now(), force = false, opt = {}) {
  const dk = dayKey(now);
  if (force || S.transfers.day !== dk) {
    const r = rng(freshSeed());
    const sc = personal(S, 'scout'), lvl = DIVS[S.div].lvl + Math.round(scoutBetyg(sc)), n = (opt.scout ?? S._scout ? 9 : 6) + scoutAntal(S);
    const list = [];
    const posList = ['GK', 'DF', 'DF', 'MF', 'MF', 'FW', 'FW', 'MF', 'DF'];
    for (let i = 0; i < n; i++) {
      const tier = i < 2 ? -8 : i < 5 ? -2 : 4;
      const gold = (S._scout && i === n - 1) || r.chance(0.04 + 0.02 * upp5(sc));
      list.push(makePlayer(r, posList[i % posList.length], lvl + tier, { gold, age: r.int(18, 32), home: S.club.nat, div: S.div }));
    }
    S.transfers = { day: dk, list };
  }
  if (S.buildings.akademi > 0 && (force || S.youth.day !== dk)) {
    S.youth = { day: dk, list: [AK.dagensTalang(S, rng(freshSeed()))] };   // positionen följer akademins inriktning (s8)
  } else if (S.buildings.akademi === 0) S.youth = { day: dk, list: [] };
}

// ---------- träning ----------
export const TRAININGS = {
  kondition: { name: 'Kondition', icon: 'blixt', attrs: ['spd'], min: 4 },
  teknik: { name: 'Teknik', icon: 'boll', attrs: ['pas'], min: 4 },
  avslut: { name: 'Avslut', icon: 'sko', attrs: ['att'], min: 4 },
  forsvar: { name: 'Försvar', icon: 'skold', attrs: ['def'], min: 4 },
  malvakt: { name: 'Målvakt', icon: 'troja', attrs: ['gk'], min: 3 },
};
export function trainingMs(S, k, coach) {
  const T = TRAININGS[k];
  return Math.round(T.min * MIN * BUILDINGS.traning.speed[S.buildings.traning] * (coach ? 0.5 : 1));
}
export function startTraining(S, k, coach, now = Date.now()) {
  if (S.training) return false;
  S.training = { k, start: now, until: now + trainingMs(S, k, coach) };
  return true;
}
export const trainingDone = (S, now = Date.now()) => !!S.training && now >= S.training.until;
// tar emot träningen: varje spelare blir bättre i det som tränades (mer för unga och för dem långt från sin potential)
export function finishTraining(S, coach, now = Date.now()) {
  if (!trainingDone(S, now)) return null;
  const T = TRAININGS[S.training.k], g = BUILDINGS.traning.gain[S.buildings.traning] * (coach ? 1.5 : 1) * (1 + tranarPct(personal(S, 'tranare')) / 100);
  const r = rng(freshSeed()), out = [], k = S.training.k;
  for (const p of S.squad) {
    if (T.attrs[0] === 'gk' && p.pos !== 'GK') continue;
    const before = ovr(p), gains = {};
    for (const a of T.attrs) {
      const room = Math.max(0, p.pot - p[a]);
      const ageF = p.age <= 21 ? 1.4 : p.age <= 26 ? 1.1 : p.age <= 30 ? 0.75 : 0.45;
      const inc = (0.35 + room / 18) * ageF * g * (0.7 + r() * 0.6);
      const from = p[a];
      p[a] = clamp(Math.round((p[a] + inc) * 10) / 10, 1, 99);
      gains[a] = { from, to: p[a], d: Math.round((p[a] - from) * 10) / 10 };
    }
    const after = ovr(p);
    p.lastUp = { k, t: now, g: Object.fromEntries(Object.entries(gains).map(([a, x]) => [a, x.d])) };
    if (Object.values(gains).some((x) => x.d > 0)) out.push({ id: p.id, gains, before, after, d: after - before });
  }
  out.sort((a, b) => Object.values(b.gains)[0].d - Object.values(a.gains)[0].d);
  S.stats.trained++;
  S.training = null;
  MAL.handelse(S, 'traning');
  return { k: T, key: k, up: out };
}

// ---------- värvningar ----------
export function sign(S, pid, from = 'transfers') {
  const L = S[from].list, ix = L.findIndex((p) => p.id === pid);
  if (ix < 0 || S.squad.length >= SQUAD_MAX) return false;
  const p = L[ix], price = from === 'youth' ? 0 : value(p);
  if (S.cash < price) { ev('kassa_racker_inte', { plats: from === 'youth' ? 'akademi' : 'varva' }); return false; }
  S.cash -= price; L.splice(ix, 1); p.fit = 1; TR.nyttKontrakt(p); S.squad.push(p); S.stats.signed++;
  news(S, 'signed', { name: `${p.fn} ${p.ln}`, price });
  MAL.handelse(S, 'varva');
  return true;
}
export const sellPrice = (p) => Math.round(value(p) * 0.7 / 5) * 5;
export function sell(S, pid) {
  const ix = S.squad.findIndex((p) => p.id === pid);
  if (ix < 0 || S.squad.length <= SQUAD_MIN) return false;
  const p = S.squad[ix];
  if (p.lan) return false;   // en inlånad spelare går tillbaka efter säsongen (s7)
  // keepern får inte bli den sista
  if (p.pos === 'GK' && S.squad.filter((q) => q.pos === 'GK').length <= 1) return false;
  S.cash += sellPrice(p); S.squad.splice(ix, 1); HIST.lamnar(S, p);
  S.lineup = S.lineup.filter((id) => id !== pid);
  if (S.lineup.length < 11) autoLineup(S);
  return true;
}
export const wageBill = (S) => S.squad.reduce((a, p) => a + wage(p), 0);

// ---------- serien ----------
function roundRobin(ids, r) {
  const a = ids.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  const n = a.length, rounds = [];
  for (let k = 0; k < n - 1; k++) {
    const rd = [];
    for (let i = 0; i < n / 2; i++) { const h = a[i], w = a[n - 1 - i]; rd.push(k % 2 ? [w, h] : [h, w]); }
    rounds.push(rd);
    a.splice(1, 0, a.pop());
  }
  return rounds.concat(rounds.map((rd) => rd.map(([h, w]) => [w, h])));
}
export function newSeasonFixtures(S, r = rng(freshSeed())) {
  const ids = divTeams(S).map((t) => t.id);
  S.fixtures = roundRobin(ids, r).map((rd) => rd.map(([h, a]) => ({ h, a, s: null })));
  S.table = {};
  for (const id of ids) S.table[id] = { p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0 };
  S.round = 0;
  // cupen: vi + 7 lag från vår och närmaste serier
  const pool = S.teams.filter((t) => t.id !== 'me' && Math.abs(t.div - S.div) <= 1).map((t) => t.id);
  const pick = []; while (pick.length < 7 && pool.length) pick.push(pool.splice(Math.floor(r() * pool.length), 1)[0]);
  S.cup = { round: 0, alive: true, teams: ['me', ...pick], opp: pick[0], won: false };
}
export function sortedTable(S) {
  return Object.entries(S.table).map(([id, row]) => ({ id: id === 'me' ? 'me' : +id, ...row }))
    .sort((a, b) => b.pts - a.pts || (b.gf - b.ga) - (a.gf - a.ga) || b.gf - a.gf);
}
export const myPos = (S) => sortedTable(S).findIndex((r) => r.id === 'me') + 1;
// nästa match: serieomgång eller cupmatch
export function nextMatch(S) {
  if (S.round >= ROUNDS) return VC.nasta(S, myPos(S), squadStr(S)) || { type: 'seasonEnd' };   // topp 2 i Pixelligan: världscupen först (s9)
  if (S.cup && S.cup.alive && S.cup.round < 3 && CUP_AFTER[S.cup.round] === S.round && !S.cup.playedAt?.includes(S.round)) {
    return { type: 'cup', opp: S.cup.opp, home: S.cup.round % 2 === 0, cupRound: S.cup.round };
  }
  const f = S.fixtures[S.round].find((m) => m.h === 'me' || m.a === 'me');
  return { type: 'league', opp: f.h === 'me' ? f.a : f.h, home: f.h === 'me', fixture: f };
}

// Datorlagens trupp (s11): fast per lag och säsong. Fröet är lagets id och säsongen, och spelarna får fasta id:n
// (AI_ID + lag · 100 + nummer), så att samma spelare möts igen, både i matchen och på lagkortet. Truppen sparas inte i
// sparfilen utan tas fram igen när den behövs (18 spelare, går på någon millisekund). Lagets styrka och serie ändras
// bara vid säsongsslutet, när säsongen också byts, så truppen står still under säsongen.
export const AI_ID = 1000000;
const aiNr = (id) => (typeof id === 'number' ? id : 99);
export function aiSquad(S, id) {
  const T = teamById(S, id);
  if (!T) return [];
  const r = rng((aiNr(id) + 1) * 7919 + S.season * 104729);
  // spelare som köpts eller lånats därifrån i år tas bort, och de du sålt eller lånat ut dit läggs till (s7); T.nat: världscupens lag (s9)
  return TR.justera(S, id, makeSquad(r, T.str, 0.8, { home: T.nat || S.club.nat || 'EN', div: T.div, idBas: AI_ID + (aiNr(id) + 1) * 100 }));
}
// datorlagets uppställning: formationen efter lagets id och den bästa på varje plats
export function aiLineup(S, id, sq = aiSquad(S, id)) {
  const fid = FORMATION_IDS[(typeof id === 'number' ? id : 0) % FORMATION_IDS.length];
  const sl = slots(fid), used = new Set(), xi = [];
  for (const s of sl) {
    const best = sq.filter((p) => !used.has(p.id) && p.pos === s.pos).sort((a, b) => ovr(b) - ovr(a))[0]
      || sq.filter((p) => !used.has(p.id)).sort((a, b) => ovr(b) - ovr(a))[0];
    used.add(best.id); xi.push(best);
  }
  return { formation: fid, xi, bench: sq.filter((p) => !used.has(p.id)) };
}
// motståndarlaget i matchen
export function aiTeam(S, id) {
  const T = teamById(S, id);
  const { formation: fid, xi, bench } = aiLineup(S, id);
  for (const p of xi) p.fit = 1;
  const tk = ['norm', 'norm', 'hard', 'safe', 'norm', 'hard'][(typeof id === 'number' ? id : 0) % 6];
  return { tackling: tk, id, name: T.name, kit: T.kit, crest: T.crest, keeperKit: KEEPER_KITS[1 + ((typeof id === 'number' ? id : 0) % 3)], formation: fid, tactic: 'bal', players: xi, bench };
}
// datorlagens arena efter serien, Pixelligan … Byserien (s6: toppklubbarna har läktare på nivå 6–8)
export const AI_ARENA = { lang: [8, 6, 3, 1, 0], kort: [7, 5, 2, 1, 0], ljus: [5, 4, 2, 0, 0] };
// lagets arena: vår egen efter byggena, datorlagens efter serien (samma som matchens läktare i main.js arenaOf)
export function teamArena(S, id) {
  if (id === 'me') return { lang: S.buildings.lang, kort: S.buildings.kort, ljus: S.buildings.ljus, cap: capacity(S) };
  const d = Math.max(0, Math.min(4, teamById(S, id)?.div ?? 4));
  const lang = AI_ARENA.lang[d], kort = AI_ARENA.kort[d];
  return { lang, kort, ljus: AI_ARENA.ljus[d], cap: 100 + BUILDINGS.lang.cap[lang] + BUILDINGS.kort.cap[kort] };
}
// formen: de senaste fem serieresultaten för ett lag, nyast först ('V', 'O', 'F')
export function teamForm(S, id, n = 5) {
  const out = [];
  for (let i = Math.min(S.round, S.fixtures.length) - 1; i >= 0 && out.length < n; i--) {
    const f = S.fixtures[i]?.find((m) => m.h === id || m.a === id); if (!f?.s) continue;
    const [x, y] = f.h === id ? f.s : [f.s[1], f.s[0]];
    out.push(x > y ? 'V' : x === y ? 'O' : 'F');
  }
  return out;
}
// inbördes möten mot ett lag, alla säsonger: { w, d, l, gf, ga, sen: [[säsong, 'l'|'c', gf, ga, hemma], …] }
export function noteraMote(S, opp, gf, ga, typ, home) {
  if (opp == null || opp === 'me') return;
  const H = (S.h2h ||= {}), h = (H[opp] ||= { w: 0, d: 0, l: 0, gf: 0, ga: 0, sen: [] });
  if (gf > ga) h.w++; else if (gf === ga) h.d++; else h.l++;
  h.gf += gf; h.ga += ga;
  h.sen.unshift([S.season, typ === 'cup' ? 'c' : 'l', gf, ga, home ? 1 : 0]);
  if (h.sen.length > 5) h.sen.length = 5;
}
// gamla sparfiler (före s11): de inbördes mötena byggs ur säsongens spelade serieomgångar
function h2hFranSchema(S) {
  S.h2h = {};
  for (let i = 0; i < Math.min(S.round, S.fixtures.length); i++) {
    const f = S.fixtures[i]?.find((m) => m.h === 'me' || m.a === 'me'); if (!f?.s) continue;
    const home = f.h === 'me', [gf, ga] = home ? f.s : [f.s[1], f.s[0]];
    noteraMote(S, home ? f.a : f.h, gf, ga, 'league', home);
  }
}
export function myMatchTeam(S) {
  const xi = lineupPlayers(S);
  return { id: 'me', name: S.club.name, kit: S.club.kit, crest: S.club.crest, keeperKit: S.club.keeperKit, formation: S.formation, tactic: S.tactic, tackling: S.tackling || 'norm', players: xi, bench: S.squad.filter((p) => !S.lineup.includes(p.id) && !unavailable(p)) };
}
export const BORTA_DEL = 0.6;   // så stor del av hemmamatchens biljettpengar ger en bortamatch
const DIV_ERR = [1.0, 1.15, 1.32, 1.5, 1.7];   // Pixelligan … Byserien
// förbered matchen (vyn spelar upp den, eller playAll räknar fram den)
export function prepareMatch(S) {
  const nm = nextMatch(S);
  if (nm.type === 'seasonEnd') return null;
  if (S.lineup.length < 11) autoLineup(S);
  const fixed = fixLineup(S);
  const seed = (S.seed ^ (S.season * 1000 + S.round * 10 + (nm.type === 'cup' ? 7 : nm.type === 'vc' ? 20 + nm.vcRound : 0)) * 2654435761) >>> 0;
  const me = myMatchTeam(S), them = aiTeam(S, nm.opp);
  // lägre serier slår fler felpass, så bollen går oftare ut (inkast)
  me.err = them.err = DIV_ERR[S.div] ?? 1;
  const M = createMatch(me, them, seed);
  M.meta = { ...nm, seed, oppName: them.name, oppKit: them.kit, oppCrest: them.crest, fixed: fixed.map((f) => ({ out: f.out?.id, in: f.in.id })) };
  return M;
}

// efter matchen: tabellen, de andra matcherna, ekonomin, spelarna
export function applyMatch(S, M) {
  const R = matchResult(M), nm = M.meta;
  const [gf, ga] = R.score;
  if (nm.type !== 'vc') noteraMote(S, nm.opp, gf, ga, nm.type, nm.home);   // inbördes möten (lagkortet, s11); världscupens lag byts varje år
  const win = gf > ga, draw = gf === ga;
  const D = DIVS[S.div];
  const report = { type: nm.type, opp: nm.opp, oppName: nm.oppName, home: nm.home, score: [gf, ga], win, draw, money: {}, events: R.events, stats: R.stats, an: R.an, ratings: R.ratings.filter((x) => x.team === 0), round: S.round, season: S.season };
  // pengar
  let ticket = 0, kiosk = 0, arena = 0;
  const formF = 0.6 + 0.4 * clamp(recentForm(S), 0, 1);
  const want = S.fans * formF * (1 + BUILDINGS.ljus.fans[S.buildings.ljus]);
  const att = Math.round(Math.min(capacity(S), want));
  const biljetter = Math.round(att * D.ticket * (1 + BUILDINGS.parkering.ticket[S.buildings.parkering]));
  if (nm.type !== 'vc' && !nm.home) ticket = Math.round(biljetter * BORTA_DEL);   // balansen 23 dec: bortamatcher gav bara pengar vid vinst
  if (nm.home) {
    ticket = biljetter;
    kiosk = Math.round(att * BUILDINGS.kiosk.perFan[S.buildings.kiosk]);
    report.attendance = att;
    arena = arenaPerMatch(S);      // VIP-logen och storbildsskärmen (s6)
  }
  const vcVidare = nm.type === 'vc' && (win || (draw && R.stats[0].shots >= R.stats[1].shots));   // världscupen (s9)
  const prize = nm.type === 'vc' ? VC.prispengar(nm.vcRound, vcVidare) : nm.type === 'cup' ? (win ? 1500 * (5 - S.div) * (nm.cupRound + 1) : 0) : (win ? D.prize : draw ? Math.round(D.prize * 0.4) : 0);
  const wages = wageBill(S), staff = personalLon(S), resa = VC.resa(nm);
  S.cash += ticket + kiosk + arena + prize - wages - staff - resa;
  report.money = { ticket, kiosk, arena, prize, wages, staff, resa, net: ticket + kiosk + arena + prize - wages - staff - resa };
  // supportrarna: tillväxten avtar mot seriens tak (s2), ett överskott ebbar ut med 2 % per match.
  // Storbildsskärmen (s6) höjer taket och ger fler nya supportrar efter en vinst.
  const sk = S.buildings.skarm | 0, tak = (D.fansTak || Infinity) * (1 + BUILDINGS.skarm.fansTak[sk]), fyll = S.fans / tak;
  const g = win ? 0.05 * (1 + BUILDINGS.skarm.fansVinst[sk]) * Math.max(0, 1 - fyll * fyll) : draw ? 0.01 * Math.max(0, 1 - fyll) : -0.015;
  S.fans = Math.max(50, Math.round(S.fans * (1 + g) * (fyll > 1 ? 0.98 : 1) + (win ? 6 : 1)));
  // spelarna: kondition, form, erfarenhet, mål
  for (const x of R.ratings.filter((q) => q.team === 0)) {
    const p = S.squad.find((q) => q.id === x.id); if (!p) continue;
    p.fit = clamp(x.fit, 0.1, 1); p.apps++; p.goals += x.goals;
    p.form = clamp(Math.round((p.form * 0.5 + (x.rating - 6.4) * 0.9) * 10) / 10, -2, 2);
    // matchträning: lite bättre av att spela
    const main = p.pos === 'GK' ? 'gk' : p.pos === 'DF' ? 'def' : p.pos === 'MF' ? 'pas' : 'att';
    if (p[main] < p.pot) p[main] = clamp(Math.round((p[main] + 0.25 + (x.rating - 6) * 0.1) * 10) / 10, 1, 99);
  }
  // avstängningar och skador: de som missade matchen har en match mindre kvar, sedan läggs de nya på
  const played = new Set(R.ratings.filter((q) => q.team === 0).map((q) => q.id));
  for (const p of S.squad) {
    if (p.ban > 0 && !played.has(p.id)) p.ban--;
    if (p.inj > 0 && !played.has(p.id)) p.inj--;
  }
  report.cards = []; report.injured = [];
  for (const [id, n] of Object.entries(R.cards || {})) {
    const p = S.squad.find((q) => q.id === +id); if (!p) continue;
    const red = R.reds.some((x) => x.team === 0 && x.id === p.id);
    p.yc = (p.yc || 0) + (red && n >= 2 ? 0 : n);
    p.cy = (p.cy || 0) + n;
    report.cards.push({ id: p.id, y: n, r: red });
  }
  for (const x of R.reds.filter((q) => q.team === 0)) {
    const p = S.squad.find((q) => q.id === x.id); if (!p) continue;
    p.cr = (p.cr || 0) + 1; p.ban = (p.ban || 0) + 1;
    if (!report.cards.some((c) => c.id === p.id)) report.cards.push({ id: p.id, y: 0, r: true });
  }
  for (const p of S.squad) if ((p.yc || 0) >= 5) { p.yc -= 5; p.ban = (p.ban || 0) + 1; const c = report.cards.find((q) => q.id === p.id); if (c) c.five = true; }
  for (const x of (R.injuries || []).filter((q) => q.team === 0)) {
    const p = S.squad.find((q) => q.id === x.id); if (!p) continue;
    const games = Math.max(1, x.games - Math.floor(upp5(personal(S, 'fys')) / 2));   // fystränaren kortar skadan (s2)
    p.inj = Math.max(p.inj || 0, games); report.injured.push({ id: p.id, games });
  }
  S.fitTick = Date.now();
  S.stats.matches++; S.stats.gf += gf; S.stats.ga += ga;
  if (win) { S.stats.wins++; if (!S.stats.firstWin) S.stats.firstWin = Date.now(); } else if (draw) S.stats.draws++; else S.stats.losses++;

  if (nm.type === 'league') {
    nm.fixture.s = nm.home ? [gf, ga] : [ga, gf];
    addRow(S, nm.fixture.h, nm.fixture.a, nm.fixture.s);
    // de andra matcherna i omgången
    const r = rng((M.seed ^ 0x9e3779b9) >>> 0);
    for (const f of S.fixtures[S.round]) {
      if (f.s) continue;
      const th = teamById(S, f.h), ta = teamById(S, f.a);
      f.s = quickResult(th.str + 2, ta.str, r);
      addRow(S, f.h, f.a, f.s);
    }
    S.round++;
    if (BREAK_AFTER.includes(S.round)) report.callup = nationalCall(S);
  } else if (nm.type === 'vc') {
    Object.assign(report, VC.efterMatch(S, gf, ga, vcVidare));   // världscupen (s9): nästa runda, pokalen eller utslagna
  } else {
    S.cup.playedAt = [...(S.cup.playedAt || []), S.round];
    if (win || (draw && R.stats[0].shots >= R.stats[1].shots)) {   // oavgjort: laget med flest skott går vidare (straffar kommer senare)
      S.cup.round++;
      report.cupThrough = true;
      if (S.cup.round >= 3) { S.cup.won = true; S.cup.alive = false; S.stats.cups++; report.cupWon = true; S.fans = Math.round(S.fans * 1.15); }
      else S.cup.opp = S.cup.teams[1 + S.cup.round * 2] ?? S.cup.teams[S.cup.round + 1];
    } else { S.cup.alive = false; report.cupOut = true; }
  }
  report.pos = myPos(S);
  TR.efterMatch(S, report);   // datorlagens bud och påminnelsen om kontrakten (s7)
  S.lastMatch = report;
  news(S, 'match', { opp: nm.oppName, s: [gf, ga], type: nm.type });
  HIST.efterMatch(S, report);
  MAL.efterMatch(S, report);
  AK.utveckla(S);                     // akademins talanger växer efter varje match (s8)
  return report;
}
// landslagsuppehåll: varje spelare som är bland de bästa i sitt land (betyg minst landets gräns) tas ut.
// Spelaren får en landskamp och lite erfarenhet, kommer hem lite trött, och förbundet betalar klubben.
export function nationalCall(S) {
  const called = S.squad.filter((p) => ovr(p) >= (CALLUP[p.nat] ?? 99));
  const per = 250 * (5 - S.div);
  for (const p of called) {
    p.caps = (p.caps || 0) + 1;
    p.fit = clamp((p.fit ?? 1) * 0.85, 0.1, 1);
    const main = p.pos === 'GK' ? 'gk' : p.pos === 'DF' ? 'def' : p.pos === 'MF' ? 'pas' : 'att';
    if (p[main] < p.pot) p[main] = clamp(Math.round((p[main] + 0.5) * 10) / 10, 1, 99);
  }
  const money = called.length * per, fans = called.length * 12 * (5 - S.div);
  S.cash += money; S.fans += fans;
  HIST.landskamp(S, called);
  MAL.kolla(S);
  S.stats.callups = (S.stats.callups || 0) + called.length;
  if (called.length) news(S, 'callup', { n: called.length });
  return { players: called.map((p) => ({ id: p.id, nat: p.nat, caps: p.caps })), money, fans, round: S.round };
}
// närmast landslaget: spelarna som inte är uttagna men nära sin gräns
export function nearCallup(S, n = 3) {
  return S.squad.map((p) => ({ p, line: CALLUP[p.nat] ?? 99, o: ovr(p) })).filter((x) => x.o < x.line).sort((a, b) => (b.o - b.line) - (a.o - a.line)).slice(0, n);
}
function addRow(S, h, a, s) {
  const H = S.table[h], A = S.table[a];
  if (!H || !A) return;
  H.p++; A.p++; H.gf += s[0]; H.ga += s[1]; A.gf += s[1]; A.ga += s[0];
  if (s[0] > s[1]) { H.w++; A.l++; H.pts += 3; } else if (s[0] < s[1]) { A.w++; H.l++; A.pts += 3; } else { H.d++; A.d++; H.pts++; A.pts++; }
}
// formen: andel poäng av de senaste fem
function recentForm(S) {
  const mine = [];
  for (let i = S.round - 1; i >= 0 && mine.length < 5; i--) {
    const f = S.fixtures[i]?.find((m) => m.h === 'me' || m.a === 'me'); if (!f?.s) continue;
    const [x, y] = f.h === 'me' ? f.s : [f.s[1], f.s[0]];
    mine.push(x > y ? 3 : x === y ? 1 : 0);
  }
  return mine.length ? mine.reduce((a, b) => a + b, 0) / (mine.length * 3) : 0.5;
}

// ---------- säsongsslutet ----------
export function endSeason(S) {
  const tab = sortedTable(S), pos = myPos(S), div = S.div;
  const up = pos <= 2 && div > 0, down = pos === TEAMS_PER_DIV && div < 4, champion = pos === 1;
  const res = { season: S.season, div, pos, up, down, champion, reward: 0, retired: [] };
  res.mal = MAL.sasongSlut(S, pos);   // styrelsens mål: placeringen avgörs nu
  // belöning efter placering
  res.reward = Math.round(DIVS[div].prize * (TEAMS_PER_DIV + 1 - pos) * 1.5) + (up ? DIVS[div].promo : 0);   // seriens egen promo: Byserien 3 500 … Riksettan 60 000
  S.cash += res.reward;
  if (champion) S.stats.titles++;
  if (up) { S.stats.promotions++; S.fans = Math.round(S.fans * 1.4 + 100); }
  if (down) S.fans = Math.round(S.fans * 0.85);
  const rad = S.table.me;
  HIST.sasongSlut(S, rad);
  res.vc = VC.resultat(S);   // världscupen: 0 inte med … 4 vann (s9)
  S.history.push({ season: S.season, div, pos, cup: !!S.cup?.won, gf: rad?.gf, ga: rad?.ga, pts: rad?.pts, ...(res.vc ? { vc: res.vc } : {}) });
  TR.sasongSlut(S, res);   // lånen tillbaka, kontrakten som går ut (s7)
  // upp och ner i alla serier: vår serie efter tabellen, de andra efter styrka och lite tur
  const r = rng(freshSeed());
  const moves = [];
  for (let d = 0; d < DIVS.length; d++) {
    const ts = divTeams(S, d);
    let order;
    if (d === div) order = tab.map((x) => teamById(S, x.id));
    else order = ts.slice().sort((a, b) => (b.str + r.norm() * 5) - (a.str + r.norm() * 5));
    if (d > 0) moves.push(...order.slice(0, 2).map((t) => [t, d - 1]));
    if (d < 4) moves.push([order[order.length - 1], d + 1]);
  }
  // varje serie ska ha 8 lag: två upp och en ner betyder att en till åker ur i serien ovanför
  for (const [t, nd] of moves) t.div = nd;
  balanceDivs(S, r);
  S.div = myTeam(S).div;
  S.bestDiv = Math.min(S.bestDiv, S.div);
  // lagens styrka drar mot sin nya serie
  for (const t of S.teams) if (t.id !== 'me') t.str = Math.round(t.str * 0.5 + (serieStyrka(S, t.div) + r.norm() * 4) * 0.5);
  // spelarna blir ett år äldre; unga växer, äldre tappar, de äldsta slutar
  for (const p of S.squad.slice()) {
    p.age++;
    const f = p.age <= 22 ? 2.2 : p.age <= 26 ? 0.8 : p.age <= 30 ? 0 : p.age <= 32 ? -1.5 : -3;
    for (const k of ['att', 'def', 'pas', 'spd', 'gk']) if (k !== 'gk' || p.pos === 'GK') p[k] = clamp(Math.round((p[k] + (f > 0 ? Math.min(f, Math.max(0, p.pot - p[k])) : f)) * 10) / 10, 1, 99);
    if (p.age >= 35 && r.chance(0.5) && S.squad.length > SQUAD_MIN) { res.retired.push(`${p.fn} ${p.ln}`); S.squad.splice(S.squad.indexOf(p), 1); HIST.lamnar(S, p); }
    p.goals = 0; p.apps = 0; p.form = 0; p.yc = 0;
  }
  S.season++;
  res.akademi = AK.sasongSlut(S, { max: SQUAD_MAX });   // talangerna åldras, 20-åringarna går ut, årets kull (s8)
  S.lineup = S.lineup.filter((id) => S.squad.some((p) => p.id === id));
  autoLineup(S);
  newSeasonFixtures(S, r);
  refreshDaily(S, Date.now(), true);
  MAL.nyaMal(S);
  news(S, 'season', res);
  ev('sasong_klar', { plats: 's' + Math.min(res.season, 30) });   // vilken säsong som spelades klart (tratten per säsong)
  return res;
}
function balanceDivs(S, r) {
  for (let pass = 0; pass < 10; pass++) {
    let changed = false;
    for (let d = 0; d < DIVS.length; d++) {
      const ts = divTeams(S, d);
      if (ts.length > TEAMS_PER_DIV) {
        // för många: den svagaste (aldrig vi, om vi just gått upp) ner, eller den starkaste upp om det är botten
        const cand = ts.filter((t) => t.id !== 'me').sort((a, b) => a.str - b.str);
        const t = d < DIVS.length - 1 ? cand[0] : cand[cand.length - 1];
        t.div = d < DIVS.length - 1 ? d + 1 : d - 1; changed = true;
      } else if (ts.length < TEAMS_PER_DIV) {
        const below = divTeams(S, d + 1).filter((t) => t.id !== 'me').sort((a, b) => b.str - a.str);
        const above = divTeams(S, d - 1).filter((t) => t.id !== 'me').sort((a, b) => a.str - b.str);
        const t = below[0] || above[0]; if (t) { t.div = d; changed = true; }
      }
    }
    if (!changed) break;
  }
}

// ---------- nyheterna ----------
export function news(S, type, data) {
  S.log.unshift({ t: Date.now(), type, data });
  if (S.log.length > 40) S.log.length = 40;
}

// ---------- sparfilen ----------
export function serialize(S) { return JSON.stringify(S); }
export function deserialize(json, lang = 'en', locale = '') {
  const S = JSON.parse(json);
  if (!S || S.v !== SAVE_V) return null;
  migrate(S, lang, locale);
  let maxId = 0; for (const p of [...S.squad, ...(S.transfers?.list || []), ...(S.youth?.list || []), ...(S.akademi?.list || [])]) maxId = Math.max(maxId, p.id);
  for (const p of TR.sparadeSpelare(S)) if (p.id < AI_ID) maxId = Math.max(maxId, p.id);
  setPid(maxId + 1);
  return S;
}
// sparfiler från 0.1: klubben får landet för spelets språk, spelarna en nationalitet och ett namn från sitt land
export function migrate(S, lang, locale = '') {
  if (!S.club.nat) S.club.nat = nationForLang(lang, locale);
  if (!S.h2h) h2hFranSchema(S);
  const home = S.club.nat;
  const fix = (p, div) => {
    if (p.nat) return;
    const r = rng((p.id * 2654435761) >>> 0);
    p.nat = p.star ? 'SE' : pickNation(r, home, div);
    if (!p.star) { const nm = pickName(r, p.nat); p.fn = nm.fn; p.ln = nm.ln; }
    if (p.caps == null) p.caps = 0;
  };
  for (const p of S.squad) fix(p, S.div);
  for (const p of S.transfers?.list || []) fix(p, S.div);
  for (const p of S.youth?.list || []) fix(p, 4);
  if (!S.personal) S.personal = { tranare: 0, fys: 0, scout: 0 };   // 0.3: personalen (s2)
  for (const k of NYA) if (S.buildings[k] == null) S.buildings[k] = 0;   // 0.3: de nya byggnaderna (s6)
  MAL.sakerstall(S);                  // 0.3: säsongsmål och dagens uppdrag
  HIST.sakerstall(S);                 // 0.3: rekord och legendarer räknas härifrån
  TR.sakerstall(S);                   // 0.3: kontrakt för gamla spelare (s7)
  AK.sakerstall(S);                   // 0.3: akademins trupp och inriktning (s8)
}
export { ovr, value, wage, DIVS, ROUNDS, CUP_AFTER, playAll };
