// TRANSFERMARKNADEN (apprapporten s7): bud och motbud, datorlagens bud på dina spelare, värvningar ur datorlagens
// truppar, lån av unga spelare och kontrakt som går ut. Inget här ritar något (skärmarna står i js/ui/bud.js).
//
// Sparfilen får S.tr (litet, inga hela truppar):
//   dag   – dagen buden räknas för (samma nyckel som transferlistan, S.transfers.day)
//   bud   – { nyckel: antal bud i dag }      mot – { nyckel: motbud i dag }
//   ut    – { s: säsong, ids: ['lag:id'] }   spelare som lämnat ett datorlag i år (köpta eller inlånade). Datorlagens
//           trupp räknas fram ur ett frö (sim.aiSquad), och de här tas bort ur den, så att truppen stämmer utan att sparas.
//   in    – [{ lag, s, p }]                  spelare du sålt till ett datorlag i år (syns i deras trupp)
//   utl   – [{ p, lag, r, s }]               dina utlånade spelare (r = omgången då lånet började)
//   erbj  – bud från ett datorlag på en av dina spelare, eller null
//   pam   – säsongen då påminnelsen om kontrakten visades
//   sist  – matchen då det senaste budet kom
// Spelarna får p.kon (säsonger kvar på kontraktet, den pågående inräknad), p.lonx (lönen efter en förlängning) och
// p.lan (inlånad: { lag, id, s }). Stjärnan från startpaketet (p.star) har inget kontrakt och kan aldrig gå.
import { rng, clamp } from './rng.js';
import { ovr, value, wage, nextPid, makePlayer, DIVS, ROUNDS } from './data.js';
import * as SIM from './sim.js';
import * as HIST from './historia.js';
import * as MAL from './mal.js';

export const BUD_PER_DAG = 2;        // försök per spelare och dag
export const LAG_MAX = 3;            // värvningar och lån ur samma datorlag per säsong
export const LAN_IN_MAX = 2, LAN_UT_MAX = 2;
export const LAN_ALDER = 21;         // unga = högst 21 år
export const PAM_OMG = 8;            // påminnelsen om kontrakt som går ut kommer efter omgång 8 av 14
export const LAN_AVG = 0.3;          // låneavgiften: 30 % av värdet, och du betalar halva lönen

// ---------- små hjälpare ----------
const hash = (...xs) => { let h = 2166136261; for (const x of xs) { const s = String(x); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } h = Math.imul(h ^ 0x9e37, 2654435761); } return h >>> 0; };
const slump = (...xs) => rng(hash(...xs));
const r5 = (n) => Math.max(5, Math.round(n / 5) * 5);
const r50 = (n) => Math.max(50, Math.round(n / 50) * 50);
const namn = (p) => `${p.fn} ${p.ln}`;
const ev = (namn, falt) => { try { SIM.hooks.ev?.(namn, falt); } catch { /* statistiken får aldrig stoppa spelet */ } };
const klon = (p) => JSON.parse(JSON.stringify(p));
const egnaGK = (S) => S.squad.filter((q) => q.pos === 'GK' && !q.lan).length;
export const lagNamn = (S, lag) => SIM.teamById(S, lag)?.name || '?';

export function sakerstall(S) {
  if (!S.tr) S.tr = { dag: '', bud: {}, mot: {}, ut: { s: S.season, ids: [] }, in: [], utl: [], erbj: null, pam: 0, sist: 0 };
  const T = S.tr;
  T.bud ||= {}; T.mot ||= {}; T.in ||= []; T.utl ||= [];
  if (!T.ut || T.ut.s !== S.season) T.ut = { s: S.season, ids: [] };
  T.in = T.in.filter((x) => x.s === S.season);
  // kontrakten: gamla spelare och den första truppen får 2–4 säsonger kvar, så att inget går ut samma säsong
  for (const p of S.squad) if (p.kon == null && !p.lan && !p.star) p.kon = 2 + (hash(p.id, 'kon') % 3);
  return T;
}
// buden räknas per dag: ny transferlista = nya försök
function dagen(S) {
  const T = sakerstall(S), d = S.transfers?.day || '';
  if (T.dag !== d) { T.dag = d; T.bud = {}; T.mot = {}; }
  return T;
}
// alla spelarobjekt som ligger i S.tr (till deserialize: nästa lediga id)
export const sparadeSpelare = (S) => [...(S.tr?.utl || []).map((x) => x.p), ...(S.tr?.in || []).map((x) => x.p)];

// ---------- kontrakten ----------
// en ny spelare: äldre får kortare kontrakt
export function nyttKontrakt(p) {
  if (p.star) return;
  delete p.lan; delete p.lonx;
  p.kon = p.age >= 31 ? 2 : p.age >= 27 ? 3 : 3 + (hash(p.id, 'ny') % 2);
}
export const garUt = (S) => S.squad.filter((p) => !p.lan && !p.star && (p.kon ?? 2) <= 1);
// vad spelaren vill ha för att förlänga: högre lön, mer om formen är bra, om den är ung eller bland de bästa i laget
export function krav(S, p) {
  const rang = S.squad.filter((q) => !q.lan && ovr(q) > ovr(p)).length;
  let f = 1.15 + (p.form > 0.5 ? 0.08 : 0) + (p.age <= 24 ? 0.07 : 0) + (rang < 3 ? 0.1 : 0) + (p.gold ? 0.05 : 0) - (p.age >= 31 ? 0.1 : 0);
  f = Math.round(Math.max(f, (p.lonx || 1) + 0.05) * 100) / 100;
  const ar = p.age >= 31 ? 1 : p.age >= 28 ? 2 : 3;
  return { ar, lonx: f, nu: wage(p), lon: wage({ ...p, lonx: f }) };
}
export function forlang(S, pid) {
  const p = S.squad.find((q) => q.id === pid);
  if (!p || p.lan || p.star || (p.kon ?? 2) > 1) return null;
  const k = krav(S, p);
  p.kon = Math.min(5, (p.kon ?? 1) + k.ar); p.lonx = k.lonx;
  SIM.news(S, 'forlangd', { name: namn(p), ar: k.ar, lon: k.lon });
  return k;
}

// ---------- bud på andras spelare ----------
// mal = { kalla: 'lista' | 'lag', p, lag?, elva?, pris } – vad budet gäller och det begärda priset
const nyckel = (mal) => (mal.kalla === 'lag' ? `${mal.lag}:${mal.p.id}` : 't' + mal.p.id);
export const forsokKvar = (S, mal) => Math.max(0, BUD_PER_DAG - (dagen(S).bud[nyckel(mal)] || 0));
export const motbud = (S, mal) => dagen(S).mot[nyckel(mal)] || 0;
// datorlagets läge: ett lag som slåss om uppflyttning släpper ogärna en spelare, ett lag i botten säljer gärna
function lagetsLage(S, lag) {
  const T = SIM.teamById(S, lag); if (!T) return 0;
  if (T.div === S.div) {
    const pos = SIM.sortedTable(S).findIndex((x) => x.id === lag) + 1;
    return pos && pos <= 2 ? 0.06 : pos >= 7 ? -0.07 : 0;
  }
  const lvl = SIM.serieStyrka(S, T.div);
  return T.str > lvl + 3 ? 0.04 : T.str < lvl - 3 ? -0.05 : 0;
}
// säljarens lägsta pris: äldre säljs billigare, unga och guldspelare dyrare, en spelare ur elvan dyrare, och varje bud
// som redan lagts i dag gör säljaren lite envisare. Fast per spelare och dag, så att det inte går att lotta om.
function lagsta(S, mal) {
  const T = dagen(S), p = mal.p, k = nyckel(mal);
  let f = p.age >= 31 ? 0.7 : p.age >= 28 ? 0.78 : p.age <= 21 ? 0.9 : 0.83;
  if (p.gold) f += 0.06;
  if (mal.kalla === 'lag') f += lagetsLage(S, mal.lag) + (mal.elva ? 0.04 : 0);
  f += 0.03 * (T.bud[k] || 0);
  f += (slump(S.seed, k, T.dag)() - 0.5) * 0.08;
  return clamp(f, 0.6, 0.97) * mal.pris;
}
// lägg ett bud: { svar: 'ja' | 'mot' | 'nej' | 'slut' | 'kassa', pris, kvar }
export function bud(S, mal, belopp) {
  const T = dagen(S), k = nyckel(mal);
  belopp = Math.round(belopp);
  if (forsokKvar(S, mal) <= 0) return { svar: 'slut', kvar: 0 };
  if (S.cash < belopp) { ev('kassa_racker_inte', { plats: 'bud' }); return { svar: 'kassa', kvar: forsokKvar(S, mal) }; }
  const min = lagsta(S, mal);
  T.bud[k] = (T.bud[k] || 0) + 1;
  const kvar = forsokKvar(S, mal);
  if (belopp >= min) return { svar: 'ja', pris: belopp, kvar };
  if (belopp >= min * 0.85) {
    const mot = Math.min(mal.pris, r5(Math.max(belopp + 5, min + (mal.pris - min) * 0.35)));
    T.mot[k] = Math.min(T.mot[k] || Infinity, mot);
    return { svar: 'mot', pris: T.mot[k], kvar };
  }
  return { svar: 'nej', kvar };
}

// ---------- datorlagens truppar ----------
// ett datorlags trupp i år: fröets trupp utan dem som lämnat, med dem du sålt dit och dina utlånade
export function justera(S, lag, sq) {
  const T = S.tr; if (!T) return sq;
  let out = sq;
  if (T.ut?.s === S.season && T.ut.ids.length) {
    const bort = new Set(T.ut.ids.filter((x) => x.startsWith(lag + ':')).map((x) => +x.split(':')[1]));
    if (bort.size) out = out.filter((p) => !bort.has(p.id));
  }
  for (const x of T.in || []) if (x.lag === lag && x.s === S.season) out.push({ ...x.p, _fran: 'salt' });
  for (const x of T.utl || []) if (x.lag === lag) out.push({ ...x.p, _fran: 'lan' });
  return out;
}
export const lagKvar = (S, lag) => LAG_MAX - (sakerstall(S).ut.ids.filter((x) => x.startsWith(lag + ':')).length);
// det begärda priset för en spelare i ett datorlag: dyrare än transferlistan, mest för en spelare ur elvan
export const aiPris = (S, lag, p, elva) => r5(value(p) * (elva ? 1.6 : 1.3) * ((SIM.teamById(S, lag)?.div ?? 4) < S.div ? 1.1 : 1));
// en spelare i ett datorlag: { p, elva, pris } eller null
export function aiSpelare(S, lag, pid) {
  const L = SIM.aiLineup(S, lag), p = [...L.xi, ...L.bench].find((q) => q.id === pid);
  if (!p) return null;
  const elva = L.xi.some((q) => q.id === pid);
  return { p, elva, pris: aiPris(S, lag, p, elva), gk: [...L.xi, ...L.bench].filter((q) => q.pos === 'GK').length };
}
// varför det inte går att köpa: null = det går
export function kanKopa(S, mal) {
  if (S.squad.length >= SIM.SQUAD_MAX) return 'full';
  if (mal.kalla !== 'lag') return null;
  if (mal.p._fran === 'lan') return 'lanad';
  if (mal.p._fran !== 'salt' && lagKvar(S, mal.lag) <= 0) return 'lagmax';
  if (mal.p.pos === 'GK' && (aiSpelare(S, mal.lag, mal.p.id)?.gk ?? 2) <= 1) return 'aimv';
  return null;
}
// köp till ett pris (begärt, bud eller motbud). Ger den nya spelaren i truppen, eller null.
export function kop(S, mal, pris) {
  if (kanKopa(S, mal)) return null;
  if (S.cash < pris) { ev('kassa_racker_inte', { plats: mal.kalla === 'lag' ? 'lagkort' : 'varva' }); return null; }
  const T = sakerstall(S);
  let p;
  if (mal.kalla === 'lag') {
    if (mal.p._fran === 'salt') T.in = T.in.filter((x) => !(x.lag === mal.lag && x.p.id === mal.p.id));
    else T.ut.ids.push(`${mal.lag}:${mal.p.id}`);
    // ny id: datorlagens id:n används av samma lag igen nästa säsong (och i matchen mot det laget)
    p = klon(mal.p); delete p._fran; p.id = nextPid();
  } else {
    const L = S.transfers.list, ix = L.findIndex((q) => q.id === mal.p.id);
    if (ix < 0) return null;
    p = L.splice(ix, 1)[0];
  }
  S.cash -= pris; p.fit = 1; nyttKontrakt(p);
  S.squad.push(p); S.stats.signed++;
  delete T.mot[nyckel(mal)];
  SIM.news(S, 'signed', { name: namn(p), price: pris, lag: mal.kalla === 'lag' ? lagNamn(S, mal.lag) : null });
  MAL.handelse(S, 'varva');
  return p;
}

// ---------- datorlagen vill köpa dina spelare ----------
// efter varje match (sim.applyMatch): gamla bud går ut, påminnelsen om kontrakten, och ibland ett nytt bud.
// Ett bud kommer tidigast efter femte matchen, med minst fyra matcher emellan: 30 % efter en vinst, 12 % efter
// oavgjort och 6 % efter en förlust (ungefär två bud per säsong).
export function efterMatch(S, R) {
  const T = sakerstall(S);
  if (T.erbj && S.stats.matches >= T.erbj.utgar) { SIM.news(S, 'bud_ut', { lag: lagNamn(S, T.erbj.lag) }); T.erbj = null; }
  if (R.type === 'league' && S.round >= PAM_OMG && T.pam !== S.season && garUt(S).length) {
    T.pam = S.season; T.visaPam = true;
    SIM.news(S, 'kontrakt_pam', { n: garUt(S).length });
  }
  if (T.erbj || S.round >= ROUNDS || S.stats.matches < 5 || S.stats.matches - (T.sist || 0) < 4) return;
  const r = slump(S.seed, S.season, S.round, S.stats.matches, 'erbj');
  if (!r.chance(R.win ? 0.3 : R.draw ? 0.12 : 0.06)) return;
  const e = nyttErbj(S, r, R);
  if (!e) return;
  T.erbj = e; T.sist = S.stats.matches;
  R.bud = { lag: e.lag, pid: e.pid, pris: e.pris };
  SIM.news(S, 'bud_in', { lag: lagNamn(S, e.lag), name: namn(S.squad.find((q) => q.id === e.pid)), pris: e.pris });
}
function nyttErbj(S, r, R) {
  // en av de fyra bästa (inte stjärnan från startpaketet och inte de inlånade); den som gjorde en stor match först
  const topp = S.squad.filter((p) => !p.lan && !p.star).sort((a, b) => ovr(b) - ovr(a)).slice(0, 4);
  if (topp.length < 2) return null;
  const betyg = new Map((R.ratings || []).map((x) => [x.id, x.rating]));
  const stjarna = topp.filter((p) => (betyg.get(p.id) || 0) >= 7.3).sort((a, b) => betyg.get(b.id) - betyg.get(a.id))[0];
  const p = stjarna || topp[Math.min(topp.length - 1, Math.floor(r() * r() * topp.length))];
  // köparen: ett lag i samma eller en högre serie som är minst nästan lika bra som spelaren
  let lag = S.teams.filter((t) => t.id !== 'me' && t.div <= S.div && t.div >= S.div - 1 && t.str >= ovr(p) - 8);
  if (!lag.length) lag = S.teams.filter((t) => t.id !== 'me' && t.div === S.div);
  const t = r.pick(lag.sort((a, b) => b.str - a.str).slice(0, 6));
  if (!t) return null;
  const pris = r50(value(p) * (0.95 + r() * 0.35) * (t.div < S.div ? 1.12 : 1));
  return { lag: t.id, pid: p.id, pris, max: r50(pris * (1.08 + r() * 0.3)), fragat: 0, utgar: S.stats.matches + 3, ny: true };
}
// vad laget förlorar om spelaren säljs: lagets styrka före och efter (bästa elvan), ersättaren och om den spelar i elvan
export function forlust(S, pid) {
  const p = S.squad.find((q) => q.id === pid); if (!p) return null;
  const S1 = { ...S, lineup: [] }; SIM.autoLineup(S1);
  const S2 = { ...S, squad: S.squad.filter((q) => q.id !== pid), lineup: [] }; SIM.autoLineup(S2);
  const ers = S.squad.filter((q) => q.pos === p.pos && q.id !== pid && !S.lineup.includes(q.id) && !SIM.unavailable(q)).sort((a, b) => ovr(b) - ovr(a))[0];
  const basta = S.squad.filter((q) => q.pos === p.pos).sort((a, b) => ovr(b) - ovr(a))[0] === p;
  return { p, fore: SIM.squadStr(S1), efter: SIM.squadStr(S2), ers, elva: S.lineup.includes(pid), basta };
}
// varför spelaren inte kan säljas: null = det går
export function kanSalja(S, p) {
  if (!p) return 'borta';
  if (p.lan) return 'lanad';
  if (S.squad.length <= SIM.SQUAD_MIN) return 'trupp';
  if (p.pos === 'GK' && egnaGK(S) <= 1) return 'sistamv';
  return null;
}
// svara på budet: 'ja' (sälj), 'nej' eller 'mer' (be om mer). Ger { svar, pris? }
export function svara(S, val) {
  const T = sakerstall(S), e = T.erbj; if (!e) return { svar: 'borta' };
  const p = S.squad.find((q) => q.id === e.pid);
  if (!p) { T.erbj = null; return { svar: 'borta' }; }
  const lag = lagNamn(S, e.lag);
  if (val === 'nej') { T.erbj = null; SIM.news(S, 'bud_nej', { lag, name: namn(p) }); return { svar: 'nej' }; }
  if (val === 'ja') {
    if (kanSalja(S, p)) return { svar: kanSalja(S, p) };
    S.cash += e.pris; S.squad.splice(S.squad.indexOf(p), 1); HIST.lamnar(S, p);
    S.lineup = S.lineup.filter((id) => id !== p.id); if (S.lineup.length < 11) SIM.autoLineup(S);
    const ut = klon(p); delete ut.kon; delete ut.lonx;
    T.in.push({ lag: e.lag, s: S.season, p: ut }); if (T.in.length > 8) T.in.shift();
    T.erbj = null;
    SIM.news(S, 'sald', { lag, name: namn(p), pris: e.pris });
    return { svar: 'ja', pris: e.pris, p };
  }
  // be om mer: högst två gånger. Har laget mer att ge höjer det, annars drar det sig ur eller står fast.
  if (e.fragat >= 2) return { svar: 'sista', pris: e.pris };
  e.fragat++;
  const r = slump(S.seed, e.lag, e.pid, e.pris, e.fragat, 'mer');
  if (e.max - e.pris >= e.pris * 0.04) { e.pris = Math.min(e.max, r50(e.pris * (1.12 + r() * 0.08))); return { svar: 'hojt', pris: e.pris }; }
  if (r.chance(0.5)) { T.erbj = null; SIM.news(S, 'bud_drog', { lag, name: namn(p) }); return { svar: 'drog' }; }
  e.fragat = 2;
  return { svar: 'sista', pris: e.pris };
}

// ---------- lån ----------
export const lanAvgift = (p) => r5(value(p) * LAN_AVG);
export const inlanade = (S) => S.squad.filter((p) => p.lan);
// lånelistan: unga (högst 21 år) som sitter på bänken i lagen i serien ovanför (i Pixelligan: de andra lagen i
// Pixelligan), den bästa från varje lag, högst fem. Samma lista hela dagen.
export function lanLista(S) {
  const T = dagen(S), div = Math.max(0, S.div - 1);
  const r = slump(S.seed, T.dag, 'lan');
  const lag = S.teams.filter((t) => t.id !== 'me' && t.div === div && lagKvar(S, t.id) > 0);
  for (let i = lag.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [lag[i], lag[j]] = [lag[j], lag[i]]; }
  const out = [];
  for (const t of lag) {
    const L = SIM.aiLineup(S, t.id);
    const ung = L.bench.filter((p) => p.age <= LAN_ALDER && !p._fran && p.pos !== 'GK').sort((a, b) => ovr(b) - ovr(a))[0];
    if (ung) out.push({ lag: t.id, p: ung, avg: lanAvgift(ung) });
    if (out.length >= 5) break;
  }
  return out;
}
export function kanLanaIn(S) {
  if (inlanade(S).length >= LAN_IN_MAX) return 'max';
  if (S.squad.length >= SIM.SQUAD_MAX) return 'full';
  if (S.round >= ROUNDS) return 'slut';
  return null;
}
export function lanaIn(S, lag, pid) {
  if (kanLanaIn(S)) return null;
  const x = lanLista(S).find((y) => y.lag === lag && y.p.id === pid); if (!x) return null;
  if (S.cash < x.avg) { ev('kassa_racker_inte', { plats: 'lan' }); return null; }
  const T = sakerstall(S);
  const p = klon(x.p); delete p._fran;
  p.id = nextPid(); p.fit = 1; p.lan = { lag, id: x.p.id, s: S.season }; delete p.kon; delete p.lonx;
  T.ut.ids.push(`${lag}:${x.p.id}`);
  S.cash -= x.avg; S.squad.push(p);
  SIM.news(S, 'lan_in', { name: namn(p), lag: lagNamn(S, lag), avg: x.avg });
  return p;
}
// låna ut: egna unga som inte spelar i elvan, till ett lag i serien under (i Byserien: ett annat lag i Byserien)
export function kanLanaUt(S, p) {
  if (!p || p.lan) return 'lanad';
  if (p.star) return 'star';
  if (p.age > LAN_ALDER) return 'alder';
  if (S.lineup.includes(p.id)) return 'elva';
  if ((sakerstall(S).utl || []).length >= LAN_UT_MAX) return 'max';
  if (S.squad.length <= SIM.SQUAD_MIN) return 'trupp';
  if (p.pos === 'GK' && egnaGK(S) <= 1) return 'sistamv';
  if (S.round >= ROUNDS) return 'slut';
  return null;
}
// laget som lånar spelaren: fast per spelare och säsong
export function lanLag(S, p) {
  const div = Math.min(4, S.div + 1);
  const lag = S.teams.filter((t) => t.id !== 'me' && t.div === div);
  return lag[hash(p.id, S.season, 'utlan') % lag.length]?.id;
}
export function lanaUt(S, pid) {
  const p = S.squad.find((q) => q.id === pid);
  if (kanLanaUt(S, p)) return null;
  const T = sakerstall(S), lag = lanLag(S, p);
  if (lag == null) return null;
  S.squad.splice(S.squad.indexOf(p), 1);
  S.lineup = S.lineup.filter((id) => id !== pid);
  T.utl.push({ p, lag, r: S.round, s: S.season });
  SIM.news(S, 'lan_ut', { name: namn(p), lag: lagNamn(S, lag) });
  return { p, lag };
}
// en utlånad kommer hem: den har spelat matcher och blivit bättre (som matchträningen, ungefär 0,3 per match i
// huvudförmågan och lite fart), högst till sin potential
function hem(S, x, slut) {
  const p = x.p, n = Math.max(0, (slut ? ROUNDS : S.round) - x.r);
  const fore = ovr(p), main = p.pos === 'GK' ? 'gk' : p.pos === 'DF' ? 'def' : p.pos === 'MF' ? 'pas' : 'att';
  const ageF = p.age <= 19 ? 1.2 : 1;
  for (const [k, per] of [[main, 0.3], ['spd', 0.1]]) if (p[k] < p.pot) p[k] = clamp(Math.round((p[k] + Math.min(p.pot - p[k], per * n * ageF)) * 10) / 10, 1, 99);
  p.fit = 1; p.lanStat = { lag: x.lag, n, s: x.s };
  S.squad.push(p);
  return { p, n, fore, efter: ovr(p), lag: x.lag };
}
export function kallaHem(S, pid) {
  const T = sakerstall(S), i = T.utl.findIndex((x) => x.p.id === pid);
  if (i < 0) return null;
  const x = T.utl.splice(i, 1)[0], h = hem(S, x, false);
  SIM.news(S, 'lan_hem', { name: namn(h.p), n: h.n });
  return h;
}

// ---------- säsongsslutet (sim.endSeason, före åldrandet) ----------
// de utlånade kommer hem, lånen går tillbaka, kontrakten blir ett år kortare och de som går ut lämnar gratis.
// Behövs en spelare för att truppen ska räcka förlängs den ett år. Under 14 spelare fylls truppen med juniorer.
export function sasongSlut(S, res) {
  const T = sakerstall(S);
  res.lanHem = []; res.lanSlut = []; res.gratis = []; res.forlangd = []; res.junior = [];
  for (const x of T.utl.splice(0)) { const h = hem(S, x, true); res.lanHem.push({ name: namn(h.p), lag: lagNamn(S, h.lag), n: h.n, fore: h.fore, efter: h.efter }); }
  for (const p of inlanade(S)) { S.squad.splice(S.squad.indexOf(p), 1); HIST.lamnar(S, p); res.lanSlut.push({ name: namn(p), lag: lagNamn(S, p.lan.lag) }); }
  for (const p of S.squad.slice()) {
    if (p.star || p.lan) continue;
    const k = p.kon ?? 2;
    if (k > 1) { p.kon = k - 1; continue; }
    if (S.squad.length <= SIM.SQUAD_MIN || (p.pos === 'GK' && egnaGK(S) <= 1)) { p.lonx = krav(S, p).lonx; p.kon = 1; res.forlangd.push(namn(p)); continue; }
    S.squad.splice(S.squad.indexOf(p), 1); HIST.lamnar(S, p); res.gratis.push(namn(p));
  }
  const r = slump(S.seed, S.season, 'junior');
  while (S.squad.length < SIM.SQUAD_MIN) {
    const pos = egnaGK(S) < 2 ? 'GK' : r.pick(['DF', 'MF', 'FW', 'MF', 'DF']);
    const p = makePlayer(r, pos, DIVS[S.div].lvl - 8, { age: r.int(17, 19), home: S.club.nat, div: S.div });
    nyttKontrakt(p); S.squad.push(p); res.junior.push(namn(p));
  }
  T.erbj = null; T.visaPam = false; T.in = [];
  T.ut = { s: S.season + 1, ids: [] };
  for (const p of res.gratis) SIM.news(S, 'gratis', { name: p });
}
// det som väntar på spelaren i Värva (pricken på fliken): ett bud på en spelare, eller kontrakt som går ut efter påminnelsen
export const vantar = (S) => !!S.tr?.erbj || (S.tr?.pam === S.season && garUt(S).length > 0);
