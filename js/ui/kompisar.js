// KOMPISAR (apprapporten s10 och s12): vänmatch med kod och kompisligan. Öppnas från knappen Kompisar på klubbskärmen
// och från Meny. Klubbens bild laddas upp först när spelaren själv skapar sin klubbkod (kompisnat.js).
//   Vänmatch: skriv in en väns kod → vännens klubb hämtas → matchen spelas här i den vanliga matchvyn (taktik och byten
//   går, serien, kassan och konditionen påverkas inte) → resultatet skickas till servern och vännen får en push.
//   Kompisligan: skapa en liga (namn → kod) eller gå med med en kod (2–10 klubbar). Servern spelar en omgång om dagen
//   med spelets matchmotor; här syns tabellen och omgångarna, och varje match kan ses i efterhand med samma frö och
//   samma bilder, så att den blir exakt som servern räknade fram den (mål och kontrollsumma jämförs efteråt).
import { t, num, LANG } from '../i18n.js';
import { icon, crest } from './gfx.js';
import { sheet, closeSheet, toast, sheetOpen } from './skarmar.js';
import { esc } from './lagkort.js';
import { play } from '../sound.js';
import { freshSeed } from '../game/rng.js';
import { ovr } from '../game/data.js';
import { BUILDINGS } from '../game/sim.js';
import { bildStyrka, stadaKod, stadaNamn, KOD_RE, matchKontroll } from '../game/kompis.js';
import { result as matchResult } from '../game/match.js';
import { APP_STORE_ID } from '../config.js';
import { K, anrop, inloggad, med, laddaUpp, minBild, sparaVan, lokalServer } from '../kompisnat.js';

const $ = (s, el = document) => el.querySelector(s);
const NATFEL = () => t('Inget nät. Försök igen senare.', 'No connection. Try again later.');
const felText = (r) => (r.natfel ? NATFEL() : r.status === 404 ? t('Hittade ingen med den koden.', 'Nothing found with that code.') : r.status === 429 ? t('För många försök. Vänta en stund.', 'Too many tries. Wait a while.')
  : r.status === 409 ? t('Det går inte just nu.', 'That is not possible right now.') : t('Något gick fel. Försök igen.', 'Something went wrong. Try again.'));
const kodRuta = (id, v = '', ph = 'ABC123') => `<input id="${id}" class="kodin" value="${esc(v)}" maxlength="6" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="${ph}" inputmode="text">`;
const lagRad = (namn, kit, cr, sub = '', extra = '', attr = '', cls = '') => `<div class="rad ${cls}" ${attr}>${kit ? crest(kit, cr || [0, 0], 2) : icon('kompis')}<span class="txt"><b>${esc(namn)}</b>${sub ? `<small>${sub}</small>` : ''}</span>${extra}</div>`;
const tidText = (ms) => { try { return new Date(ms).toLocaleString(window.sprakLokal?.() || LANG, { weekday: 'short', hour: '2-digit', minute: '2-digit' }); } catch { return new Date(ms).toLocaleString(); } };
async function dela(text) {
  const r = await window.flerspel8?.dela({ id: APP_STORE_ID, text }).catch(() => 'avbruten');
  if (r === 'kopierad') toast(t('Kopierat! Klistra in till din vän.', 'Copied! Paste it to your friend.'));
}

// ---------- start: pushar som öppnar rätt ruta ----------
export function startKompisar(G) {
  window.addEventListener('pfc-push', (e) => {
    const d = e.detail || {};
    if (G.scene !== 'klubb' || !G.S) return;
    if (d.typ === 'liga' && KOD_RE.test(String(d.liga || ''))) openLiga(G, d.liga);
    else openKompisar(G, 'van');
  });
}

// ---------- Kompisar ----------
export function openKompisar(G, flik = 'van') {
  const S = G.S;
  let lista = null, ligor = null, laddar = false, vanKod = '', ligaNamn = '', ligaKod = '';
  const hamtaListor = async () => {
    if (!inloggad()) return;
    const [a, b] = await Promise.all([anrop('/van/lista', med()), anrop('/liga/mina', med())]);
    lista = a.ok ? a.matcher : a.natfel ? 'natfel' : []; ligor = b.ok ? b.ligor : b.natfel ? 'natfel' : [];
    if (b.ok) { K.ligor = b.ligor.map((l) => l.kod); }
    if (sheetOpen('kompisar')) sh.render();
  };
  const behall = () => { vanKod = $('#van-kod')?.value ?? vanKod; ligaNamn = $('#liga-namn')?.value ?? ligaNamn; ligaKod = $('#liga-kod')?.value ?? ligaKod; };
  const sh = sheet(t('Kompisar', 'Friends'), 'kompis', (acts) => {
    acts.flik = (el) => { behall(); flik = el.dataset.f; play('click'); sh.render(); };
    acts.skapa = async () => {
      if (laddar) return; laddar = true; play('click'); sh.render();
      const r = await laddaUpp(S, true); laddar = false;
      if (r.ok) { play('star'); G.st8('kompis_kod'); toast(t('Din klubbkod är {k}', 'Your club code is {k}', { k: K.kod })); hamtaListor(); } else toast(felText(r));
      if (sheetOpen('kompisar')) sh.render();
    };
    acts.dela = () => dela(t('Spela en vänmatch mot min klubb {lag} i Pixel FC! Skriv in min kod under Kompisar: {kod}', 'Play a friendly against my club {lag} in Pixel FC! Enter my code under Friends: {kod}', { lag: S.club.name, kod: K.kod }));
    acts.hamta = () => { behall(); const k = stadaKod(vanKod); if (!KOD_RE.test(k)) { play('fel'); toast(t('Koden har 6 tecken.', 'The code has 6 characters.')); return; } play('click'); vanForhand(G, k); };
    acts.van = (el) => { play('click'); vanForhand(G, el.dataset.k); };
    acts.nyliga = async () => {
      behall(); const n = stadaNamn(ligaNamn, 24);
      if (!n) { play('fel'); toast(t('Skriv ett namn på ligan.', 'Type a name for the league.')); return; }
      const r = await anrop('/liga/ny', med({ namn: n, tz: new Date().getTimezoneOffset() }));
      if (!r.ok) { toast(felText(r)); return; }
      play('star'); G.st8('kompis_liga'); ligaNamn = ''; openLiga(G, r.liga);
    };
    acts.gamed = async () => {
      behall(); const k = stadaKod(ligaKod);
      if (!KOD_RE.test(k)) { play('fel'); toast(t('Koden har 6 tecken.', 'The code has 6 characters.')); return; }
      const r = await anrop('/liga/ga-med', med({ liga: k }));
      if (!r.ok) { toast(r.status === 409 ? t('Ligan har startat eller är full.', 'The league has started or is full.') : felText(r)); return; }
      play('star'); ligaKod = ''; openLiga(G, k);
    };
    acts.liga = (el) => { play('click'); openLiga(G, el.dataset.k); };
    const flikar = `<div class="flikar"><button id="kf-van" class="${flik === 'van' ? 'akt' : ''}" data-act="flik" data-f="van">${icon('boll', 1)} ${t('Vänmatch', 'Friendly')}</button><button id="kf-liga" class="${flik === 'liga' ? 'akt' : ''}" data-act="flik" data-f="liga">${icon('liga', 1)} ${t('Kompisliga', 'Friends league')}</button></div>`;
    if (!inloggad()) {
      return `<div class="belon"><p>${icon('kompis', 3)}</p><p><b>${t('Spela mot dina vänners klubbar!', "Play against your friends' clubs!")}</b></p>
        <p>${t('Din klubb får en kod. Ge koden till en vän, så kan vännen spela en vänmatch mot din klubb, och ni kan starta en kompisliga där servern spelar en omgång om dagen.', 'Your club gets a code. Give it to a friend, and they can play a friendly against your club, and you can start a friends league where the server plays one round a day.')}</p></div>
        <p class="liten">${t('Det här laddas upp: klubbens namn, dräkt, märke och land, elvan och bänken med förmågor, taktiken och arenan. Inget konto och inga personuppgifter.', 'This is uploaded: the club name, kit, badge and country, the starting XI and bench with skills, the tactics and the stadium. No account and no personal data.')}</p>
        <div class="fot"><button class="knapp gron" id="k-skapa" data-act="skapa" style="width:100%;min-height:52px">${laddar ? t('Hämtar…', 'Loading…') : `${icon('kod', 1)} ${t('Skapa min klubbkod', 'Create my club code')}`}</button></div>`;
    }
    const minKod = `<div class="panel" style="margin:2px 0 6px"><p class="mitt liten" style="margin:0">${t('Din klubbkod', 'Your club code')}</p><div class="kod" id="k-minkod">${esc(K.kod)}</div>
      <button class="knapp gron" data-act="dela" style="width:100%">${icon('dela', 1)} ${t('Dela koden med en vän', 'Share the code with a friend')}</button></div>`;
    if (flik === 'van') {
      const vanner = K.vanner.map((v) => lagRad(v.namn, v.kit, v.crest, v.mal ? t('Senast: {a}–{b}', 'Last: {a}–{b}', { a: v.mal[0], b: v.mal[1] }) : '', `<button class="knapp liten gron" data-act="van" data-k="${esc(v.kod)}">${t('Spela', 'Play')}</button>`)).join('');
      const mot = (Array.isArray(lista) ? lista : []).filter((m) => m.till === K.kod).map((m) => {
        const [x, y] = [m.mal[1], m.mal[0]];   // från min sida: mina mål först
        const txt = x > y ? t('Du vann {a}–{b} mot {lag}', 'You won {a}–{b} against {lag}', { a: x, b: y, lag: esc(m.franNamn) }) : x < y ? t('{lag} slog dig {a}–{b}', '{lag} beat you {a}–{b}', { lag: esc(m.franNamn), a: y, b: x }) : t('{lag} spelade {a}–{b} mot dig', '{lag} drew {a}–{b} with you', { lag: esc(m.franNamn), a: y, b: x });
        return `<div class="rad"><i class="formr ${x > y ? 'V' : x < y ? 'F' : 'O'}">${x > y ? '✓' : x < y ? '✕' : '–'}</i><span class="txt">${txt}</span><button class="knapp liten ${x < y ? 'rod' : ''}" data-act="van" data-k="${esc(m.fran)}">${x < y ? t('Revansch', 'Revenge') : t('Spela', 'Play')}</button></div>`;
      }).join('');
      return flikar + minKod + `<p class="rubrik">${t('Spela mot en vän', 'Play a friend')}</p><p class="liten">${t('Skriv in vännens klubbkod.', "Enter your friend's club code.")}</p>
        <div class="grid2" style="align-items:center">${kodRuta('van-kod', vanKod)}<button class="knapp gron" id="k-hamta" data-act="hamta">${icon('boll', 1)} ${t('Hämta klubben', 'Find the club')}</button></div>
        ${vanner ? `<p class="rubrik">${t('Dina vänner', 'Your friends')}</p>${vanner}` : ''}
        <p class="rubrik">${t('Vänmatcher mot dig', 'Friendlies against you')}</p>${lista == null ? `<p class="tom">${t('Hämtar…', 'Loading…')}</p>` : lista === 'natfel' ? `<p class="tom">${NATFEL()}</p>` : mot || `<p class="tom">${t('Ingen har spelat mot din klubb än. Dela koden!', 'Nobody has played your club yet. Share the code!')}</p>`}
        <p class="liten">${t('En vänmatch påverkar inte serien, kassan eller konditionen.', 'A friendly does not affect the league, the bank or fitness.')}</p>${lokalServer ? '<p class="liten">⚙ dev-server</p>' : ''}`;
    }
    const mina = (Array.isArray(ligor) ? ligor : []).map((l) => lagRad(l.namn, null, null, (l.status === 'vantar' ? t('Väntar på start · {n} klubbar', 'Waiting to start · {n} clubs', { n: l.klubbar }) : l.status === 'klar' ? t('Säsong {n} klar', 'Season {n} finished', { n: l.sasong }) : t('Omgång {n} av {m}', 'Round {n} of {m}', { n: l.omg, m: l.antal })) + ` · ${esc(l.kod)}`, `<b>▶</b>`, `data-act="liga" data-k="${esc(l.kod)}"`)).join('');
    return flikar + `<p class="liten">${t('Starta en liga med 2–10 vänner. Servern spelar en omgång varje dag kl. 18, och du får en notis när din match är spelad.', 'Start a league with 2–10 friends. The server plays one round every day at 6 pm, and you get a notification when your match has been played.')}</p>
      <p class="rubrik">${t('Dina ligor', 'Your leagues')}</p>${ligor == null ? `<p class="tom">${t('Hämtar…', 'Loading…')}</p>` : ligor === 'natfel' ? `<p class="tom">${NATFEL()}</p>` : mina || `<p class="tom">${t('Du är inte med i någon liga än.', 'You are not in a league yet.')}</p>`}
      <p class="rubrik">${t('Skapa en kompisliga', 'Create a friends league')}</p>
      <div class="grid2" style="align-items:center"><input id="liga-namn" class="textin" maxlength="24" value="${esc(ligaNamn)}" placeholder="${esc(t('Ligans namn', 'League name'))}"><button class="knapp gron" id="k-nyliga" data-act="nyliga">${icon('liga', 1)} ${t('Skapa', 'Create')}</button></div>
      <p class="rubrik">${t('Gå med i en liga', 'Join a league')}</p>
      <div class="grid2" style="align-items:center">${kodRuta('liga-kod', ligaKod)}<button class="knapp" id="k-gamed" data-act="gamed">${t('Gå med', 'Join')}</button></div>`;
  }, { name: 'kompisar' });
  hamtaListor();
  return sh;
}

// ---------- Vänmatchen ----------
// vännens klubb: märke, dräkt, styrka mot din, och Spela
async function vanForhand(G, kod) {
  if (kod === K.kod) { toast(t('Det är din egen kod.', 'That is your own code.')); return; }
  const r = await anrop('/klubb/hamta', { kod });
  if (!r.ok) { play('fel'); toast(felText(r)); return; }
  const S = G.S, min = minBild(S), deras = r.bild;
  sparaVan({ kod, namn: r.namn, kit: deras.kit, crest: deras.crest, mal: K.vanner.find((v) => v.kod === kod)?.mal || null, t: Date.now() });
  sheet(t('Vänmatch', 'Friendly'), 'boll', (acts) => {
    acts.spela = () => { closeSheet(); spelaVanmatch(G, kod, deras); };
    acts.tillbaka = () => openKompisar(G, 'van');
    return `<div class="kompis-forhand"><span>${crest(min.kit, min.crest, 4)}<b>${esc(min.name)}</b><small>${t('Styrka {s}', 'Strength {s}', { s: bildStyrka(min, ovr) })}</small></span><b class="vs">–</b>
        <span>${crest(deras.kit, deras.crest, 4)}<b>${esc(deras.name)}</b><small>${t('Styrka {s}', 'Strength {s}', { s: bildStyrka(deras, ovr) })}</small></span></div>
      <p class="liten mitt">${esc(deras.formation)} · ${t('{n} platser', '{n} seats', { n: num(arenaPlatser(deras)) })}</p>
      <p>${t('Du spelar hemma mot vännens klubb som den såg ut senast vännen öppnade spelet. Serien, kassan och konditionen påverkas inte, och vännen får resultatet som en notis.', "You play at home against your friend's club as it was when your friend last opened the game. The league, the bank and fitness are not affected, and your friend gets the result as a notification.")}</p>
      <div class="fot grid2"><button class="knapp" data-act="tillbaka">${t('Tillbaka', 'Back')}</button><button class="knapp gron" id="k-spela" data-act="spela" style="min-height:52px">${icon('spela', 1)} ${t('Spela vänmatch', 'Play friendly')}</button></div>`;
  }, { name: 'vanforhand' });
}
const arenaPlatser = (b) => 100 + (BUILDINGS.lang.cap[b.arena?.lang | 0] || 0) + (BUILDINGS.kort.cap[b.arena?.kort | 0] || 0);

function spelaVanmatch(G, kod, deras) {
  const min = minBild(G.S);
  G.st8('vanmatch');
  G.playKompis({
    hem: min, bort: deras, seed: freshSeed(), mig: 0, interaktiv: true, rubrik: t('Vänmatch!', 'Friendly!'),
    slut: (M) => {
      const mal = M.score.slice();
      anrop('/van/resultat', med({ mot: kod, mal })).then((r) => { if (r.natfel) toast(t('Inget nät: resultatet skickades inte.', 'No connection: result not sent.')); });
      const v = K.vanner.find((x) => x.kod === kod); if (v) { v.mal = mal; sparaVan(v); }
      G.kompisSenast = { typ: 'van', mal };
      kompisRapport(G, M, 0, { igen: () => spelaVanmatch(G, kod, deras), tillbaka: () => openKompisar(G, 'van') });
    },
  });
}

// rapporten efter en kompismatch (vänmatch eller ligamatch): resultat, mål, siffror och matchens lirare
function kompisRapport(G, M, mig, opt = {}) {
  const R = matchResult(M), namn = [M.teams[0].name, M.teams[1].name];
  const [a, b] = R.score, mina = mig === 1 ? b : a, deras = mig === 1 ? a : b;
  const rub = mig < 0 ? t('Slutresultat', 'Final score') : mina > deras ? t('Seger!', 'Victory!') : mina === deras ? t('Oavgjort', 'Draw') : t('Förlust', 'Defeat');
  const alla = [...M.pl, ...M.off], spel = new Map(alla.map((s) => [s.p.id, s.p]));
  const mvp = R.ratings.slice().sort((x, y) => y.rating - x.rating)[0], mp = mvp && spel.get(mvp.id);
  const goals = R.events.filter((e) => e.type === 'goal');
  sheet(rub, mig >= 0 && mina > deras ? 'pokal' : 'boll', (acts) => {
    acts.ok = () => closeSheet();
    acts.igen = () => { closeSheet(); opt.igen?.(); };
    acts.tillbaka = () => opt.tillbaka?.();
    return `<p class="mitt stor">${esc(namn[0])} ${a}–${b} ${esc(namn[1])}</p>
      <div class="mal-lista">${goals.map((e) => `<div class="rad" style="padding:3px 4px">${icon('boll', 1)} <span class="txt">${e.min}' ${esc(e.name || '')}</span><small>${esc(namn[e.team])}</small></div>`).join('') || `<p class="tom">${t('Inga mål', 'No goals')}</p>`}</div>
      <p class="liten mitt">${t('Skott {a}–{b} · bollinnehav {p} %', 'Shots {a}–{b} · possession {p}%', { a: R.stats[0].shots, b: R.stats[1].shots, p: R.stats[0].possPct })}</p>
      ${mp ? `<div class="rad"><span>${icon('stjarna')}</span><span class="txt"><b>${t('Matchens lirare: {n}', 'Player of the match: {n}', { n: esc(`${mp.fn} ${mp.ln}`) })}</b><small>${esc(namn[mvp.team])} · ${t('Betyg {r}', 'Rating {r}', { r: mvp.rating })}</small></span></div>` : ''}
      ${opt.not ? `<p class="liten mitt">${opt.not}</p>` : ''}
      <div class="fot grid2">${opt.tillbaka ? `<button class="knapp" data-act="tillbaka" id="kr-tillbaka">${opt.tillbakaText || t('Kompisar', 'Friends')}</button>` : '<span></span>'}${opt.igen ? `<button class="knapp gron" data-act="igen" id="kr-igen">${t('Spela igen', 'Play again')}</button>` : `<button class="knapp gron" data-act="ok" id="kr-ok">${t('Fortsätt', 'Continue')}</button>`}</div>`;
  }, { name: 'kompisrapport' });
  play(mig >= 0 && mina > deras ? 'fanfare' : 'click');
}

// ---------- Kompisligan ----------
export async function openLiga(G, kod) {
  let L = null, fel = null;
  const ladda = async () => { const r = await anrop('/liga/visa', med({ liga: kod })); if (r.ok) { L = r; fel = null; } else fel = felText(r); if (sheetOpen('liga')) sh.render(); };
  const sh = sheet(t('Kompisliga', 'Friends league'), 'liga', (acts) => {
    acts.tillbaka = () => openKompisar(G, 'liga');
    acts.dela = () => dela(t('Gå med i min kompisliga {liga} i Pixel FC! Skriv in koden under Kompisar: {kod}', 'Join my friends league {liga} in Pixel FC! Enter the code under Friends: {kod}', { liga: L.liga.namn, kod }));
    acts.starta = async (el) => {
      const r = await anrop(el.dataset.ny ? '/liga/ny-sasong' : '/liga/starta', med({ liga: kod }));
      if (!r.ok) { toast(felText(r)); return; }
      play('whistle'); toast(t('Ligan har startat!', 'The league has started!')); ladda();
    };
    acts.lamna = async () => { const r = await anrop('/liga/lamna', med({ liga: kod })); if (r.ok) openKompisar(G, 'liga'); else toast(felText(r)); };
    acts.se = (el) => { play('click'); seLigamatch(G, kod, L.liga.sasong, +el.dataset.o, +el.dataset.i, L.liga.namn); };
    if (fel) return `<p class="tom">${fel}</p><div class="fot"><button class="knapp" data-act="tillbaka" style="width:100%">${t('Tillbaka', 'Back')}</button></div>`;
    if (!L) return `<p class="tom">${t('Hämtar…', 'Loading…')}</p>`;
    const Li = L.liga, kl = Object.fromEntries(L.klubbar.map((k) => [k.kod, k]));
    const nm = (k) => esc(kl[k]?.namn || '?');
    let status = '';
    if (Li.status === 'vantar') {
      status = `<p>${t('Väntar på start. {n} av 10 klubbar är med.', 'Waiting to start. {n} of 10 clubs have joined.', { n: L.klubbar.length })}</p>` +
        (Li.agare ? (L.klubbar.length >= 2 ? `<p><button class="knapp gron" id="l-starta" data-act="starta" style="width:100%;min-height:52px">${icon('visselpipa', 1)} ${t('Starta ligan', 'Start the league')}</button></p>` : `<p class="liten">${t('Dela koden: ligan kan starta när minst 2 klubbar är med.', 'Share the code: the league can start when at least 2 clubs have joined.')}</p>`)
          : `<p class="liten">${t('Den som skapade ligan startar den.', 'The person who created the league starts it.')}</p>`);
    } else if (Li.status === 'pagar') status = `<p class="mitt"><b>${t('Omgång {n} av {m} spelad', 'Round {n} of {m} played', { n: Li.omg, m: Li.antal })}</b><br><small class="liten">${t('Nästa omgång: {tid}', 'Next round: {tid}', { tid: esc(tidText(Li.nasta)) })}</small></p>`;
    else {
      const v = L.vinnare.find((x) => x.sasong === Li.sasong);
      status = `<div class="belon"><p>${icon('pokal', 3)}</p><p class="stor">${t('{lag} vann ligan!', '{lag} won the league!', { lag: esc(v?.namn || '?') })}</p><p class="liten">${t('Säsong {n} klar', 'Season {n} finished', { n: Li.sasong })}</p></div>` +
        (Li.agare ? `<p><button class="knapp gron" id="l-starta" data-act="starta" data-ny="1" style="width:100%;min-height:52px">${icon('visselpipa', 1)} ${t('Starta säsong {n}', 'Start season {n}', { n: Li.sasong + 1 })}</button></p>` : '');
    }
    const tab = L.tabell.length ? `<table class="tabell"><tr><th>#</th><th style="text-align:left">${t('Lag', 'Team')}</th><th>${t('S', 'P')}</th><th>${t('+/-', 'GD')}</th><th>${t('P', 'Pts')}</th></tr>` +
      L.tabell.map((r, i) => `<tr class="${kl[r.kod]?.jag ? 'jag' : ''}"><td>${i + 1}</td><td class="lag">${kl[r.kod]?.kit ? crest(kl[r.kod].kit, kl[r.kod].crest, 1) + ' ' : ''}${nm(r.kod)}</td><td>${r.p}</td><td>${r.gf - r.ga > 0 ? '+' : ''}${r.gf - r.ga}</td><td><b>${r.pts}</b></td></tr>`).join('') + '</table>'
      : L.klubbar.map((k) => lagRad(k.namn, k.kit, k.crest, k.agare ? t('Skapade ligan', 'Created the league') : '', '', '', k.jag ? 'jag ligarad' : 'ligarad')).join('');
    // omgångarna, den senaste spelade först; dina matcher i guld och alla matcher går att se
    const spelade = L.omgangar.map((rd, o) => ({ rd, o })).filter((x) => x.rd.some((m) => m.mal)).reverse();
    const omg = spelade.map(({ rd, o }) => `<p class="rubrik">${t('Omgång {n}', 'Round {n}', { n: o + 1 })}</p>` + rd.map((m) => {
      const min = kl[m.hem]?.jag || kl[m.bort]?.jag;
      return `<div class="rad smal ${min ? 'ligarad jag' : ''}"><span class="txt">${nm(m.hem)} <b style="display:inline">${m.mal[0]}–${m.mal[1]}</b> ${nm(m.bort)}</span><button class="knapp liten ${min ? 'gron' : ''}" data-act="se" data-o="${o}" data-i="${m.i}">${icon('spela', 1)} ${t('Se', 'Watch')}</button></div>`;
    }).join('')).join('');
    const vinn = L.vinnare.length ? `<p class="rubrik">${t('Vinnare', 'Winners')}</p>` + L.vinnare.map((v) => `<div class="rad smal">${icon('pokal', 1)}<span class="txt">${t('Säsong {n}', 'Season {n}', { n: v.sasong })}</span><b>${esc(v.namn)}</b></div>`).join('') : '';
    return `<p class="mitt" style="margin:0"><b class="stor">${esc(Li.namn)}</b></p>
      <div class="panel" style="margin:2px 0 6px"><p class="mitt liten" style="margin:0">${t('Ligakod', 'League code')}</p><div class="kod" id="l-kod">${esc(kod)}</div>
      ${Li.status !== 'pagar' && L.klubbar.length < 10 ? `<button class="knapp gron" data-act="dela" style="width:100%">${icon('dela', 1)} ${t('Bjud in vänner', 'Invite friends')}</button>` : ''}</div>
      ${status}${tab}${omg}${vinn}
      <div class="fot ${Li.status === 'vantar' ? 'grid2' : ''}"><button class="knapp" data-act="tillbaka" ${Li.status === 'vantar' ? '' : 'style="width:100%"'}>${t('Tillbaka', 'Back')}</button>${Li.status === 'vantar' ? `<button class="knapp rod" data-act="lamna">${t('Lämna ligan', 'Leave the league')}</button>` : ''}</div>`;
  }, { name: 'liga' });
  await ladda();
}

// en ligamatch i efterhand: samma frö och samma bilder som servern använde, och efteråt jämförs resultatet
async function seLigamatch(G, liga, sasong, omg, i, ligaNamn) {
  const r = await anrop('/liga/match', med({ liga, sasong, omg, i }));
  if (!r.ok) { toast(felText(r)); return; }
  closeSheet();
  const mig = r.hemKod === K.kod ? 0 : r.bortKod === K.kod ? 1 : -1;
  G.playKompis({
    hem: r.hem, bort: r.bort, seed: r.seed, mig, interaktiv: false, rubrik: `${ligaNamn} · ${t('Omgång {n}', 'Round {n}', { n: omg + 1 })}.`,
    slut: (M) => {
      const kontroll = matchKontroll(M), lika = M.score[0] === r.mal[0] && M.score[1] === r.mal[1] && kontroll === r.kontroll;
      G.kompisSenast = { typ: 'liga', mal: M.score.slice(), kontroll, server: { mal: r.mal, kontroll: r.kontroll }, lika };
      kompisRapport(G, M, mig, { tillbaka: () => openLiga(G, liga), tillbakaText: t('Till ligan', 'To the league'), not: lika ? '' : t('Servern räknade {a}–{b}.', 'The server counted {a}–{b}.', { a: r.mal[0], b: r.mal[1] }) });
    },
  });
}
