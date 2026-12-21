// Pixel FC – kompisarna på servern (apprapporten s10 och s12). Körs i hubbens Durable Object (index.js), som har
// 30 s CPU per anrop och larm, så att en hel omgång med spelets riktiga matchmotor ryms (en match ≈ 0,2 s).
//
//   POST /klubb {kod?, nyckel?, bild, token?, lang?, tz?}  → laddar upp klubbens bild. Utan kod: ny klubbkod och nyckel
//                                                           {kod, nyckel}. Med kod och nyckel: uppdaterar bilden.
//   POST /klubb/hamta {kod}                                → {namn, bild} – en väns klubb (vänmatchen)
//   POST /van/resultat {kod, nyckel, mot, mal:[mina, deras]} → sparar vänmatchen och skickar en push till vännen
//   POST /van/lista {kod, nyckel}                          → de senaste vänmatcherna mot eller av klubben
//   POST /liga/ny {kod, nyckel, namn}                      → {liga} – ny kompisliga med en kod, du är med
//   POST /liga/ga-med {kod, nyckel, liga}                  → gå med (2–10 klubbar, innan ligan startar)
//   POST /liga/lamna {kod, nyckel, liga}                   → lämna en liga som inte har startat
//   POST /liga/starta {kod, nyckel, liga}                  → den som skapade ligan startar den (minst 2 klubbar):
//                                                           spelschemat (dubbelmöte) görs och omgång 1 spelas direkt,
//                                                           sedan en omgång om dagen kl. 18 i skaparens tid
//   POST /liga/ny-sasong {kod, nyckel, liga}               → efter säsongen: ny säsong med samma klubbar (skaparen)
//   POST /liga/visa {kod, nyckel, liga}                    → ligan: klubbarna, tabellen, alla omgångar och vinnarna
//   POST /liga/mina {kod, nyckel}                          → ligorna klubben är med i
//   POST /liga/match {kod, nyckel, liga, sasong, omg, i}   → {seed, hem, bort, mal, kontroll}: matchen att spela upp
//   POST /test/liga/spela {nyckel, liga}                   → spelar nästa omgång nu (TEST_NYCKEL)
//   POST /test/pushlogg {nyckel}                           → de senaste pushförsöken (TEST_NYCKEL)
// Inga konton och inga personuppgifter: klubbkoden, en slumpad nyckel (sparad som SHA-256), klubbens bild (namnet är
// det enda fria textfältet, kontrollerat i js/game/kompis.js), pushkoden om spelaren har notiser på, språk och tidszon.
import { validera, spelaKompis, ligaSeed, ligaSchema, ligaTabell, stadaNamn, KOD_RE, KODTECKEN, hash32 } from '../../js/game/kompis.js';

const H = 3600e3, DAG = 24 * H;
const MAXKLUBBAR = 10, LIGA_TIMME = 18;
const TOKEN_RE = /^[0-9a-f]{64,200}$/i;
const SPRAK = ['sv', 'en', 'da', 'nb', 'de', 'nl', 'fr', 'es', 'it', 'pl', 'tr', 'pt', 'ar', 'id', 'vi'];

// pushtexterna. {lag} = vännens klubb, {x} = mottagarens mål, {y} = vännens mål
export const PUSH = {
  sv: { vf: '{lag} slog dig {y}–{x} i en vänmatch. Ta revansch! ⚽', vv: 'Din klubb slog {lag} {x}–{y} i en vänmatch! ⚽', vo: '{lag} spelade {y}–{x} mot din klubb i en vänmatch. ⚽', lo: '{liga}: {h} {a}–{b} {g}. Se matchen! ⚽', lv: '{lag} vann {liga}! 🏆' },
  en: { vf: '{lag} beat you {y}–{x} in a friendly. Get your revenge! ⚽', vv: 'Your club beat {lag} {x}–{y} in a friendly! ⚽', vo: '{lag} drew {y}–{x} with your club in a friendly. ⚽', lo: '{liga}: {h} {a}–{b} {g}. Watch the match! ⚽', lv: '{lag} won {liga}! 🏆' },
  da: { vf: '{lag} slog dig {y}–{x} i en venskabskamp. Tag revanche! ⚽', vv: 'Din klub slog {lag} {x}–{y} i en venskabskamp! ⚽', vo: '{lag} spillede {y}–{x} mod din klub i en venskabskamp. ⚽', lo: '{liga}: {h} {a}–{b} {g}. Se kampen! ⚽', lv: '{lag} vandt {liga}! 🏆' },
  nb: { vf: '{lag} slo deg {y}–{x} i en vennskapskamp. Ta revansj! ⚽', vv: 'Klubben din slo {lag} {x}–{y} i en vennskapskamp! ⚽', vo: '{lag} spilte {y}–{x} mot klubben din i en vennskapskamp. ⚽', lo: '{liga}: {h} {a}–{b} {g}. Se kampen! ⚽', lv: '{lag} vant {liga}! 🏆' },
  de: { vf: '{lag} hat dich {y}:{x} im Freundschaftsspiel geschlagen. Revanche! ⚽', vv: 'Dein Verein hat {lag} {x}:{y} im Freundschaftsspiel geschlagen! ⚽', vo: '{lag} spielte {y}:{x} gegen deinen Verein im Freundschaftsspiel. ⚽', lo: '{liga}: {h} {a}:{b} {g}. Sieh dir das Spiel an! ⚽', lv: '{lag} hat {liga} gewonnen! 🏆' },
  nl: { vf: '{lag} versloeg je met {y}–{x} in een vriendschappelijke wedstrijd. Neem revanche! ⚽', vv: 'Jouw club versloeg {lag} met {x}–{y} in een vriendschappelijke wedstrijd! ⚽', vo: '{lag} speelde {y}–{x} tegen jouw club in een vriendschappelijke wedstrijd. ⚽', lo: '{liga}: {h} {a}–{b} {g}. Bekijk de wedstrijd! ⚽', lv: '{lag} heeft {liga} gewonnen! 🏆' },
  fr: { vf: '{lag} t\'a battu {y}–{x} en match amical. Prends ta revanche ! ⚽', vv: 'Ton club a battu {lag} {x}–{y} en match amical ! ⚽', vo: '{lag} a fait {y}–{x} contre ton club en match amical. ⚽', lo: '{liga} : {h} {a}–{b} {g}. Regarde le match ! ⚽', lv: '{lag} a gagné {liga} ! 🏆' },
  es: { vf: '{lag} te ganó {y}–{x} en un amistoso. ¡Toma la revancha! ⚽', vv: '¡Tu club ganó a {lag} {x}–{y} en un amistoso! ⚽', vo: '{lag} empató {y}–{x} con tu club en un amistoso. ⚽', lo: '{liga}: {h} {a}–{b} {g}. ¡Mira el partido! ⚽', lv: '¡{lag} ganó {liga}! 🏆' },
  it: { vf: '{lag} ti ha battuto {y}–{x} in un\'amichevole. Prenditi la rivincita! ⚽', vv: 'Il tuo club ha battuto {lag} {x}–{y} in un\'amichevole! ⚽', vo: '{lag} ha pareggiato {y}–{x} con il tuo club in un\'amichevole. ⚽', lo: '{liga}: {h} {a}–{b} {g}. Guarda la partita! ⚽', lv: '{lag} ha vinto {liga}! 🏆' },
  pl: { vf: '{lag} pokonał cię {y}:{x} w meczu towarzyskim. Weź rewanż! ⚽', vv: 'Twój klub pokonał {lag} {x}:{y} w meczu towarzyskim! ⚽', vo: '{lag} zremisował {y}:{x} z twoim klubem w meczu towarzyskim. ⚽', lo: '{liga}: {h} {a}:{b} {g}. Zobacz mecz! ⚽', lv: '{lag} wygrał {liga}! 🏆' },
  tr: { vf: '{lag} hazırlık maçında seni {y}-{x} yendi. Rövanş al! ⚽', vv: 'Kulübün hazırlık maçında {lag} takımını {x}-{y} yendi! ⚽', vo: '{lag} hazırlık maçında kulübünle {y}-{x} berabere kaldı. ⚽', lo: '{liga}: {h} {a}-{b} {g}. Maçı izle! ⚽', lv: '{lag}, {liga} şampiyonu oldu! 🏆' },
  pt: { vf: '{lag} venceu você por {y}–{x} num amistoso. Busque a revanche! ⚽', vv: 'Seu clube venceu o {lag} por {x}–{y} num amistoso! ⚽', vo: '{lag} empatou {y}–{x} com seu clube num amistoso. ⚽', lo: '{liga}: {h} {a}–{b} {g}. Veja a partida! ⚽', lv: '{lag} venceu a {liga}! 🏆' },
  ar: { vf: '{lag} فاز عليك {y}–{x} في مباراة ودية. خذ ثأرك! ⚽', vv: 'ناديك فاز على {lag} {x}–{y} في مباراة ودية! ⚽', vo: '{lag} تعادل {y}–{x} مع ناديك في مباراة ودية. ⚽', lo: '{liga}: {h} {a}–{b} {g}. شاهد المباراة! ⚽', lv: '{lag} فاز بـ{liga}! 🏆' },
  id: { vf: '{lag} mengalahkanmu {y}–{x} dalam laga persahabatan. Balas dendam! ⚽', vv: 'Klubmu mengalahkan {lag} {x}–{y} dalam laga persahabatan! ⚽', vo: '{lag} bermain imbang {y}–{x} dengan klubmu dalam laga persahabatan. ⚽', lo: '{liga}: {h} {a}–{b} {g}. Tonton pertandingannya! ⚽', lv: '{lag} memenangkan {liga}! 🏆' },
  vi: { vf: '{lag} thắng bạn {y}–{x} trong trận giao hữu. Phục thù nào! ⚽', vv: 'CLB của bạn thắng {lag} {x}–{y} trong trận giao hữu! ⚽', vo: '{lag} hòa {y}–{x} với CLB của bạn trong trận giao hữu. ⚽', lo: '{liga}: {h} {a}–{b} {g}. Xem trận đấu! ⚽', lv: '{lag} vô địch {liga}! 🏆' },
};
const pushText = (lang, k, v) => (PUSH[lang] || PUSH.en)[k].replace(/\{(\w+)\}/g, (_, n) => String(v[n] ?? ''));

export function kompisTabeller(sql) {
  sql.exec(`CREATE TABLE IF NOT EXISTS klubbar (kod TEXT PRIMARY KEY, nyckel TEXT NOT NULL, namn TEXT NOT NULL, bild TEXT NOT NULL,
      token TEXT, lang TEXT NOT NULL, tz INTEGER NOT NULL, skapad INTEGER NOT NULL, sedd INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS bilder (hash TEXT PRIMARY KEY, json TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS vanmatcher (id INTEGER PRIMARY KEY AUTOINCREMENT, fran TEXT NOT NULL, till TEXT NOT NULL, mf INTEGER NOT NULL, mt INTEGER NOT NULL, t INTEGER NOT NULL);
    CREATE INDEX IF NOT EXISTS van_till ON vanmatcher (till, t);
    CREATE INDEX IF NOT EXISTS van_fran ON vanmatcher (fran, t);
    CREATE TABLE IF NOT EXISTS ligor (kod TEXT PRIMARY KEY, namn TEXT NOT NULL, agare TEXT NOT NULL, status TEXT NOT NULL, sasong INTEGER NOT NULL,
      omg INTEGER NOT NULL, antal INTEGER NOT NULL, nasta INTEGER, tz INTEGER NOT NULL, skapad INTEGER NOT NULL, andrad INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS medlemmar (liga TEXT NOT NULL, kod TEXT NOT NULL, t INTEGER NOT NULL, PRIMARY KEY (liga, kod));
    CREATE INDEX IF NOT EXISTS medl_kod ON medlemmar (kod);
    CREATE TABLE IF NOT EXISTS matcher (liga TEXT NOT NULL, sasong INTEGER NOT NULL, omg INTEGER NOT NULL, i INTEGER NOT NULL, hem TEXT NOT NULL, bort TEXT NOT NULL,
      seed INTEGER NOT NULL, hbild TEXT, bbild TEXT, mh INTEGER, mb INTEGER, kontroll INTEGER, PRIMARY KEY (liga, sasong, omg, i));
    CREATE TABLE IF NOT EXISTS vinnare (liga TEXT NOT NULL, sasong INTEGER NOT NULL, kod TEXT NOT NULL, namn TEXT NOT NULL, PRIMARY KEY (liga, sasong));
    CREATE TABLE IF NOT EXISTS meta (k TEXT PRIMARY KEY, v INTEGER);`);
}

// ---------- hastighetssparren (i minnet: nollställs när objektet somnar, räcker mot gissning och spam) ----------
const spar = new Map();
export const nollstallSparr = () => spar.clear();   // bara testrutten /test/sparr (TEST_NYCKEL)
function sparr(nyckel, max, fonster, nu) {
  const s = spar.get(nyckel);
  if (!s || nu - s.t > fonster) { spar.set(nyckel, { t: nu, n: 1 }); if (spar.size > 20000) spar.clear(); return false; }
  s.n++;
  return s.n > max;
}

const nyKod = () => { const b = new Uint8Array(6); crypto.getRandomValues(b); return [...b].map((x) => KODTECKEN[x % KODTECKEN.length]).join(''); };
const hex = (buf) => [...new Uint8Array(buf)].map((x) => x.toString(16).padStart(2, '0')).join('');
const sha = async (s) => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
const nyNyckel = () => { const b = new Uint8Array(16); crypto.getRandomValues(b); return hex(b); };
const fel = (fel, status = 400) => ({ status, data: { ok: false, fel } });
const ok = (data = {}) => ({ status: 200, data: { ok: true, ...data } });
const tz = (v) => Math.max(-840, Math.min(840, Math.round(+v || 0)));
// nästa omgång: kl. 18 i skaparens tid, minst 6 timmar fram
export function nastaTid(nu, tzMin) {
  const d = new Date(nu - tzMin * 60000);
  let t = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), LIGA_TIMME) + tzMin * 60000;
  while (t < nu + 6 * H) t += DAG;
  return t;
}

// ---------- anropen ----------
export async function kompisAnrop(hub, vag, d, ip, nu = Date.now()) {
  const sql = hub.sql;
  if (sparr('ip:' + ip, 240, 10 * 60e3, nu)) return fel('för många anrop, vänta en stund', 429);
  const klubb = (kod) => sql.exec('SELECT * FROM klubbar WHERE kod = ?', kod).toArray()[0];
  const bild = (hash) => { const r = sql.exec('SELECT json FROM bilder WHERE hash = ?', hash).toArray()[0]; return r ? JSON.parse(r.json) : null; };
  const sparaBild = async (b) => { const json = JSON.stringify(b), h = (await sha(json)).slice(0, 32); sql.exec('INSERT OR IGNORE INTO bilder (hash, json) VALUES (?, ?)', h, json); return h; };
  // kod + nyckel = klubbens ägare
  const inloggad = async () => {
    const kod = String(d.kod || ''); if (!KOD_RE.test(kod)) return null;
    const k = klubb(kod); if (!k) return null;
    if (k.nyckel !== await sha(String(d.nyckel || ''))) return null;
    return k;
  };
  const ligaRad = (kod) => (KOD_RE.test(String(kod || '')) ? sql.exec('SELECT * FROM ligor WHERE kod = ?', String(kod)).toArray()[0] : null);
  const medlem = (liga, kod) => sql.exec('SELECT 1 FROM medlemmar WHERE liga = ? AND kod = ?', liga, kod).toArray().length > 0;
  const medlemKoder = (liga) => sql.exec('SELECT kod FROM medlemmar WHERE liga = ? ORDER BY t, kod', liga).toArray().map((r) => r.kod);

  if (vag === '/klubb') {
    let b; try { b = validera(d.bild); } catch (e) { return fel('bild: ' + e.message); }
    const lang = SPRAK.includes(d.lang) ? d.lang : 'en', token = TOKEN_RE.test(String(d.token || '')) ? String(d.token) : null;
    const h = await sparaBild(b);
    if (d.kod) {
      const k = await inloggad(); if (!k) return fel('fel kod eller nyckel', 403);
      if (sparr('upp:' + k.kod, 30, H, nu)) return fel('för många uppladdningar', 429);
      sql.exec('UPDATE klubbar SET namn = ?, bild = ?, token = COALESCE(?, token), lang = ?, tz = ?, sedd = ? WHERE kod = ?', b.name, h, token,
        SPRAK.includes(d.lang) ? d.lang : k.lang, d.tz == null ? k.tz : tz(d.tz), nu, k.kod);
      return ok({ kod: k.kod });
    }
    if (sparr('ny:' + ip, 6, H, nu)) return fel('för många nya klubbar', 429);
    let kod = nyKod(); for (let i = 0; i < 20 && klubb(kod); i++) kod = nyKod();
    const nyckel = nyNyckel();
    sql.exec('INSERT INTO klubbar (kod, nyckel, namn, bild, token, lang, tz, skapad, sedd) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)', kod, await sha(nyckel), b.name, h, token, lang, tz(d.tz), nu, nu);
    return ok({ kod, nyckel });
  }
  if (vag === '/klubb/hamta') {
    if (sparr('hamta:' + ip, 60, H, nu)) return fel('för många försök', 429);
    const kod = String(d.kod || ''); const k = KOD_RE.test(kod) && klubb(kod);
    if (!k) { if (sparr('miss:' + ip, 15, H, nu)) return fel('för många försök', 429); return fel('okänd kod', 404); }
    return ok({ kod, namn: k.namn, bild: bild(k.bild) });
  }

  // allt nedan kräver klubbens kod och nyckel
  const jag = await inloggad();
  if (!jag) return fel('fel kod eller nyckel', 403);
  sql.exec('UPDATE klubbar SET sedd = ? WHERE kod = ?', nu, jag.kod);

  if (vag === '/van/resultat') {
    const mot = String(d.mot || ''); const v = KOD_RE.test(mot) && mot !== jag.kod && klubb(mot);
    if (!v) return fel('okänd kod', 404);
    const mal = Array.isArray(d.mal) ? d.mal.map((x) => Math.round(+x)) : [];
    if (mal.length !== 2 || mal.some((x) => !(x >= 0 && x <= 30))) return fel('mal');
    if (sparr('van:' + jag.kod, 40, H, nu)) return fel('för många matcher', 429);
    sql.exec('INSERT INTO vanmatcher (fran, till, mf, mt, t) VALUES (?, ?, ?, ?, ?)', jag.kod, mot, mal[0], mal[1], nu);
    // en push per vän och tionde minut (så att tio matcher i rad inte blir tio notiser)
    let push = false;
    if (v.token && !sparr(`vpush:${jag.kod}:${mot}`, 1, 10 * 60e3, nu)) {
      const [y, x] = mal, k = x > y ? 'vv' : x < y ? 'vf' : 'vo';
      await hub.push(v.token, pushText(v.lang, k, { lag: jag.namn, x, y }), 'van', { kod: jag.kod });
      push = true;
    }
    return ok({ push });
  }
  if (vag === '/van/lista') {
    const rader = sql.exec(`SELECT v.fran, v.till, v.mf, v.mt, v.t, a.namn AS fnamn, b.namn AS tnamn FROM vanmatcher v
      LEFT JOIN klubbar a ON a.kod = v.fran LEFT JOIN klubbar b ON b.kod = v.till WHERE v.till = ? OR v.fran = ? ORDER BY v.t DESC LIMIT 20`, jag.kod, jag.kod).toArray();
    return ok({ matcher: rader.map((r) => ({ fran: r.fran, till: r.till, franNamn: r.fnamn || '?', tillNamn: r.tnamn || '?', mal: [r.mf, r.mt], t: r.t })) });
  }

  if (vag === '/liga/ny') {
    const namn = stadaNamn(d.namn, 24); if (!namn) return fel('namn');
    if (sparr('ligany:' + jag.kod, 6, DAG, nu)) return fel('för många ligor', 429);
    if (sql.exec('SELECT COUNT(*) AS n FROM medlemmar WHERE kod = ?', jag.kod).one().n >= 10) return fel('du är med i 10 ligor redan');
    let kod = nyKod(); for (let i = 0; i < 20 && ligaRad(kod); i++) kod = nyKod();
    sql.exec('INSERT INTO ligor (kod, namn, agare, status, sasong, omg, antal, nasta, tz, skapad, andrad) VALUES (?, ?, ?, ?, 1, 0, 0, NULL, ?, ?, ?)', kod, namn, jag.kod, 'vantar', tz(d.tz ?? jag.tz), nu, nu);
    sql.exec('INSERT INTO medlemmar (liga, kod, t) VALUES (?, ?, ?)', kod, jag.kod, nu);
    return ok({ liga: kod });
  }
  if (vag === '/liga/mina') {
    const rader = sql.exec('SELECT l.kod, l.namn, l.status, l.sasong, l.omg, l.antal, l.nasta, l.agare FROM medlemmar m JOIN ligor l ON l.kod = m.liga WHERE m.kod = ? ORDER BY m.t DESC', jag.kod).toArray();
    return ok({ ligor: rader.map((l) => ({ kod: l.kod, namn: l.namn, status: l.status, sasong: l.sasong, omg: l.omg, antal: l.antal, nasta: l.nasta, agare: l.agare === jag.kod, klubbar: medlemKoder(l.kod).length })) });
  }

  const L = ligaRad(d.liga);
  if (!L) { if (sparr('miss:' + ip, 15, H, nu)) return fel('för många försök', 429); return fel('okänd liga', 404); }
  const agare = L.agare === jag.kod;

  if (vag === '/liga/ga-med') {
    if (sparr('gamed:' + ip, 30, H, nu)) return fel('för många försök', 429);
    if (medlem(L.kod, jag.kod)) return ok({ liga: L.kod, redan: true });
    if (L.status === 'pagar') return fel('ligan har redan startat', 409);
    if (medlemKoder(L.kod).length >= MAXKLUBBAR) return fel('ligan är full', 409);
    if (sql.exec('SELECT COUNT(*) AS n FROM medlemmar WHERE kod = ?', jag.kod).one().n >= 10) return fel('du är med i 10 ligor redan');
    sql.exec('INSERT INTO medlemmar (liga, kod, t) VALUES (?, ?, ?)', L.kod, jag.kod, nu);
    sql.exec('UPDATE ligor SET andrad = ? WHERE kod = ?', nu, L.kod);
    return ok({ liga: L.kod });
  }
  if (!medlem(L.kod, jag.kod)) return fel('du är inte med i ligan', 403);

  if (vag === '/liga/lamna') {
    if (L.status === 'pagar') return fel('ligan pågår', 409);
    sql.exec('DELETE FROM medlemmar WHERE liga = ? AND kod = ?', L.kod, jag.kod);
    const kvar = medlemKoder(L.kod);
    if (!kvar.length) taBortLiga(sql, L.kod);
    else if (agare) sql.exec('UPDATE ligor SET agare = ? WHERE kod = ?', kvar[0], L.kod);   // nästa klubb tar över
    return ok();
  }
  if (vag === '/liga/starta' || vag === '/liga/ny-sasong') {
    if (!agare) return fel('bara den som skapade ligan kan starta den', 403);
    if (L.status === 'pagar') return fel('ligan pågår redan', 409);
    const koder = medlemKoder(L.kod);
    if (koder.length < 2) return fel('minst 2 klubbar', 409);
    const sasong = L.status === 'klar' ? L.sasong + 1 : L.sasong;
    const omg = ligaSchema(koder, ligaSeed(L.kod, sasong, -1, -1));
    sql.exec('DELETE FROM matcher WHERE liga = ? AND sasong = ?', L.kod, sasong);
    omg.forEach((rd, o) => rd.forEach(([h, b], i) => sql.exec('INSERT INTO matcher (liga, sasong, omg, i, hem, bort, seed) VALUES (?, ?, ?, ?, ?, ?, ?)', L.kod, sasong, o, i, h, b, ligaSeed(L.kod, sasong, o, i))));
    sql.exec('UPDATE ligor SET status = ?, sasong = ?, omg = 0, antal = ?, nasta = ?, andrad = ? WHERE kod = ?', 'pagar', sasong, omg.length, nu, nu, L.kod);
    await spelaOmgang(hub, L.kod, nu);           // omgång 1 direkt, sedan en om dagen
    await hub.planera();
    return ok({ sasong, omgangar: omg.length });
  }
  if (vag === '/liga/visa') {
    const koder = medlemKoder(L.kod);
    const klubbar = koder.map((k) => { const r = klubb(k); const b = r ? bild(r.bild) : null; return { kod: k, namn: r?.namn || '?', kit: b?.kit, crest: b?.crest, jag: k === jag.kod, agare: k === L.agare }; });
    const matcher = sql.exec('SELECT omg, i, hem, bort, mh, mb FROM matcher WHERE liga = ? AND sasong = ? ORDER BY omg, i', L.kod, L.sasong).toArray();
    const omgangar = [];
    for (const m of matcher) (omgangar[m.omg] ||= []).push({ i: m.i, hem: m.hem, bort: m.bort, mal: m.mh == null ? null : [m.mh, m.mb] });
    const vin = sql.exec('SELECT sasong, kod, namn FROM vinnare WHERE liga = ? ORDER BY sasong DESC', L.kod).toArray();
    return ok({
      liga: { kod: L.kod, namn: L.namn, status: L.status, sasong: L.sasong, omg: L.omg, antal: L.antal, nasta: L.status === 'pagar' ? L.nasta : null, agare },
      klubbar, tabell: L.status === 'vantar' ? [] : ligaTabell(koder, matcher), omgangar, vinnare: vin,
    });
  }
  if (vag === '/liga/match') {
    const m = sql.exec('SELECT * FROM matcher WHERE liga = ? AND sasong = ? AND omg = ? AND i = ?', L.kod, Math.round(+d.sasong) || 0, Math.round(+d.omg), Math.round(+d.i)).toArray()[0];
    if (!m || m.mh == null) return fel('matchen är inte spelad', 404);
    const nm = (k) => klubb(k)?.namn || '?';
    return ok({ seed: m.seed, hem: bild(m.hbild), bort: bild(m.bbild), mal: [m.mh, m.mb], kontroll: m.kontroll, hemKod: m.hem, bortKod: m.bort, hemNamn: nm(m.hem), bortNamn: nm(m.bort), sasong: m.sasong, omg: m.omg, i: m.i });
  }
  return fel('okänd adress', 404);
}

function taBortLiga(sql, kod) {
  for (const t of ['medlemmar', 'matcher', 'vinnare']) sql.exec(`DELETE FROM ${t} WHERE liga = ?`, kod);
  sql.exec('DELETE FROM ligor WHERE kod = ?', kod);
}

// spelar ligans nästa omgång med spelets matchmotor. Bilderna fryses i matchen (hbild, bbild), så att uppspelningen
// i telefonen använder exakt samma lag som servern även om klubben ändras efteråt.
export async function spelaOmgang(hub, ligaKod, nu = Date.now()) {
  const sql = hub.sql;
  const L = sql.exec('SELECT * FROM ligor WHERE kod = ?', ligaKod).toArray()[0];
  if (!L || L.status !== 'pagar' || L.omg >= L.antal) return 0;
  const matcher = sql.exec('SELECT * FROM matcher WHERE liga = ? AND sasong = ? AND omg = ? ORDER BY i', L.kod, L.sasong, L.omg).toArray();
  const klubb = (kod) => sql.exec('SELECT kod, namn, bild, token, lang FROM klubbar WHERE kod = ?', kod).toArray()[0];
  const bild = (hash) => JSON.parse(sql.exec('SELECT json FROM bilder WHERE hash = ?', hash).one().json);
  const pushar = [];
  for (const m of matcher) {
    if (m.mh != null) continue;
    const kh = klubb(m.hem), kb = klubb(m.bort);
    if (!kh || !kb) { sql.exec('UPDATE matcher SET mh = ?, mb = ?, kontroll = 0 WHERE liga = ? AND sasong = ? AND omg = ? AND i = ?', kh ? 3 : 0, kb ? 3 : 0, L.kod, L.sasong, L.omg, m.i); continue; }
    const r = spelaKompis(bild(kh.bild), bild(kb.bild), m.seed);
    sql.exec('UPDATE matcher SET hbild = ?, bbild = ?, mh = ?, mb = ?, kontroll = ? WHERE liga = ? AND sasong = ? AND omg = ? AND i = ?', kh.bild, kb.bild, r.mal[0], r.mal[1], r.kontroll, L.kod, L.sasong, L.omg, m.i);
    for (const k of [kh, kb]) if (k.token) pushar.push([k.token, k.lang, pushText(k.lang, 'lo', { liga: L.namn, h: kh.namn, g: kb.namn, a: r.mal[0], b: r.mal[1] }), { liga: L.kod, sasong: L.sasong, omg: L.omg, i: m.i }]);
  }
  const omg = L.omg + 1, klar = omg >= L.antal;
  sql.exec('UPDATE ligor SET omg = ?, status = ?, nasta = ?, andrad = ? WHERE kod = ?', omg, klar ? 'klar' : 'pagar', klar ? null : nastaTid(nu, L.tz), nu, L.kod);
  let vinnare = null;
  if (klar) {
    const koder = sql.exec('SELECT kod FROM medlemmar WHERE liga = ?', L.kod).toArray().map((r) => r.kod);
    const alla = sql.exec('SELECT hem, bort, mh, mb FROM matcher WHERE liga = ? AND sasong = ?', L.kod, L.sasong).toArray();
    const topp = ligaTabell(koder, alla)[0];
    vinnare = topp && klubb(topp.kod);
    if (vinnare) sql.exec('INSERT OR REPLACE INTO vinnare (liga, sasong, kod, namn) VALUES (?, ?, ?, ?)', L.kod, L.sasong, vinnare.kod, vinnare.namn);
  }
  // en push per klubb: den egna matchen, eller vinnaren när säsongen är slut
  for (const [token, lang, text, data] of pushar) await hub.push(token, vinnare ? pushText(lang, 'lv', { lag: vinnare.namn, liga: L.namn }) : text, 'liga', data);
  return matcher.length;
}

// larmet: spela de omgångar som är dags, och städa ibland
export async function kompisLarm(hub, nu = Date.now()) {
  const sql = hub.sql;
  const dags = sql.exec("SELECT kod FROM ligor WHERE status = 'pagar' AND nasta <= ? LIMIT 50", nu).toArray();
  for (const l of dags) await spelaOmgang(hub, l.kod, nu);
  const senast = sql.exec("SELECT v FROM meta WHERE k = 'stadat'").toArray()[0]?.v || 0;
  if (nu - senast > DAG) {
    sql.exec("INSERT OR REPLACE INTO meta (k, v) VALUES ('stadat', ?)", nu);
    // ligor som stått still i 120 dagar, klubbar som inte öppnats på 120 dagar och inte är med i någon liga,
    // vänmatcher äldre än 30 dagar och bilder som ingen använder längre
    for (const l of sql.exec("SELECT kod FROM ligor WHERE status != 'pagar' AND andrad < ?", nu - 120 * DAG).toArray()) taBortLiga(sql, l.kod);
    sql.exec('DELETE FROM klubbar WHERE sedd < ? AND kod NOT IN (SELECT kod FROM medlemmar)', nu - 120 * DAG);
    sql.exec('DELETE FROM vanmatcher WHERE t < ?', nu - 30 * DAG);
    sql.exec('DELETE FROM bilder WHERE hash NOT IN (SELECT bild FROM klubbar) AND hash NOT IN (SELECT hbild FROM matcher WHERE hbild IS NOT NULL) AND hash NOT IN (SELECT bbild FROM matcher WHERE bbild IS NOT NULL)');
  }
}
export const nastaLiga = (sql) => sql.exec("SELECT MIN(nasta) AS n FROM ligor WHERE status = 'pagar'").one().n;
export { hash32 };
