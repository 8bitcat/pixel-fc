// Kompisarnas nät: anropen till servern (server/src/kompis.js) och det som sparas om kompisarna i telefonen.
// Inget skickas förrän spelaren själv trycker «Skapa min klubbkod» under Kompisar. Därefter laddas klubbens bild upp
// igen när appen öppnas (högst var 3:e timme om inget ändrats), så att vänner och kompisligan möter dagens lag.
//
// Utvecklarflagga: ?server=http://127.0.0.1:8991 pekar spelet mot en lokal server (npx wrangler dev --port 8991 i
// server/). Bara localhost godtas, och ?server= utan värde tar bort flaggan. CSP:n i index.html tillåter bara port 8991.
import { SERVER as PROD, pushToken } from './notify.js';
import { LANG } from './i18n.js';
import { bildAvKlubb, hash32 } from './game/kompis.js';
import { lineupPlayers, autoLineup } from './game/sim.js';
import { ovr } from './game/data.js';

const SK = 'pixelfc.server', KK = 'pixelfc.kompis';
const LOKAL = /^http:\/\/(127\.0\.0\.1|localhost):\d{2,5}$/;
export const SERVER = (() => {
  try {
    const q = new URLSearchParams(location.search);
    if (q.has('server')) { const v = q.get('server') || ''; if (LOKAL.test(v)) localStorage.setItem(SK, v); else localStorage.removeItem(SK); }
    const v = localStorage.getItem(SK); return v && LOKAL.test(v) ? v : PROD;
  } catch { return PROD; }
})();
export const lokalServer = SERVER !== PROD;

function las() { try { return { kod: '', nyckel: '', vanner: [], ligor: [], block: [], dolda: [], hash: 0, t: 0, ...JSON.parse(localStorage.getItem(KK) || '{}') }; } catch { return { kod: '', nyckel: '', vanner: [], ligor: [], block: [], dolda: [], hash: 0, t: 0 }; } }
export const K = las();
export function sparaK() { try { localStorage.setItem(KK, JSON.stringify(K)); } catch { /* ingen lagring */ } }

// ett anrop: { ok, … } från servern, eller { ok: false, natfel: true } utan nät (8 s)
export async function anrop(vag, body = {}) {
  try {
    const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const tid = ctl && setTimeout(() => ctl.abort(), 8000);
    const r = await fetch(SERVER + vag, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: ctl?.signal });
    if (tid) clearTimeout(tid);
    const j = await r.json().catch(() => ({}));
    return { status: r.status, ...j, ok: !!j.ok && r.ok };
  } catch { return { ok: false, natfel: true }; }
}
export const inloggad = () => !!(K.kod && K.nyckel);
const jag = () => ({ kod: K.kod, nyckel: K.nyckel });
export const med = (o = {}) => ({ ...jag(), ...o });

// klubbens bild just nu (elvan som den står i Laget)
export function minBild(S) {
  if (S.lineup.length < 11) autoLineup(S);
  return bildAvKlubb(S, lineupPlayers(S), ovr);
}
// ladda upp bilden: första gången får klubben sin kod och nyckel
export async function laddaUpp(S, tvinga = false) {
  const bild = minBild(S), h = hash32(JSON.stringify(bild)), tok = pushToken();
  if (inloggad() && !tvinga && h === K.hash && Date.now() - K.t < 3 * 3600e3 && tok === (K.tok || '')) return { ok: true, sammaBild: true };
  const r = await anrop('/klubb', { ...(inloggad() ? jag() : {}), bild, lang: LANG, tz: new Date().getTimezoneOffset(), token: tok || undefined });
  if (r.ok) {
    if (r.nyckel) { K.kod = r.kod; K.nyckel = r.nyckel; }
    K.hash = h; K.t = Date.now(); K.tok = tok; sparaK();
  } else if (r.status === 403 && inloggad()) { K.kod = ''; K.nyckel = ''; sparaK(); }   // servern känner inte koden längre
  return r;
}
// vid start och när appen kommer fram: bara för den som redan har en klubbkod
export function synka(G) { if (inloggad() && G.S) laddaUpp(G.S).catch(() => {}); }
// en vän i listan (senaste först, högst 12)
export function sparaVan(v) {
  K.vanner = [v, ...K.vanner.filter((x) => x.kod !== v.kod)].slice(0, 12); sparaK();
}
