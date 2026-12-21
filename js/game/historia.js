// KLUBBENS HISTORIA (apprapporten s3): pokalerna, klubbens rekord och legendarerna. Inget här ritar något.
// Pokalerna räknas fram ur S.history (finns sedan 0.1, så gamla sparfiler får sina pokaler direkt). Rekorden och
// legendarerna sparas i S.rek och räknas från den version de kom in i (S.rek.fran = säsongen då).
//   S.rek = { fran, seger, publik, malS, poangS, svit, svitNu, fans, leg: { id: [namn, pos, nat, mål, matcher, landskamper, kvar] } }
// Legendarerna sparas kort (en lista per spelare) och högst LEG_MAX som lämnat klubben, så att sparfilen inte växer.
const LEG_MAX = 40;

export function sakerstall(S) {
  if (S.rek && S.rek.leg) return S.rek;
  S.rek = { fran: S.season, seger: null, publik: null, malS: null, poangS: null, svit: null, svitNu: 0, fans: { n: S.fans, s: S.season }, leg: {} };
  // spelarna i truppen börjar med det de gjort hittills i säsongen
  for (const p of S.squad || []) S.rek.leg[p.id] = [`${p.fn} ${p.ln}`, p.pos, p.nat || '', p.goals | 0, p.apps | 0, p.caps | 0, 1];
  return S.rek;
}
const legend = (S, p) => {
  const L = sakerstall(S).leg;
  let x = L[p.id];
  if (!x) x = L[p.id] = [`${p.fn} ${p.ln}`, p.pos, p.nat || '', 0, 0, p.caps | 0, 1];
  x[0] = `${p.fn} ${p.ln}`; x[6] = 1;
  return x;
};

// efter varje match (rapporten från sim.applyMatch)
export function efterMatch(S, R) {
  const rek = sakerstall(S), [gf, ga] = R.score;
  const vs = { opp: R.oppName, s: S.season, typ: R.type };
  if (gf > ga && (!rek.seger || gf - ga > rek.seger.gf - rek.seger.ga || (gf - ga === rek.seger.gf - rek.seger.ga && gf > rek.seger.gf))) rek.seger = { gf, ga, ...vs };
  if (R.attendance != null && R.attendance > (rek.publik?.n || 0)) rek.publik = { n: R.attendance, ...vs };
  rek.svitNu = gf > ga ? (rek.svitNu | 0) + 1 : 0;
  if (rek.svitNu > (rek.svit?.n || 0)) rek.svit = { n: rek.svitNu, s: S.season };
  if (S.fans > (rek.fans?.n || 0)) rek.fans = { n: S.fans, s: S.season };
  // de som spelade: en match till och målen
  for (const x of (R.ratings || [])) {
    const p = S.squad.find((q) => q.id === x.id); if (!p) continue;
    const l = legend(S, p); l[4]++; l[3] += x.goals | 0;
  }
}
// landslagsuppehållet: landskamperna följer med
export function landskamp(S, players) { for (const p of players) legend(S, p)[5] = p.caps | 0; }
// en spelare säljs eller slutar: står kvar som legend (markerad som borta) om den hör till de bästa
export function lamnar(S, p) {
  const L = sakerstall(S).leg, x = L[p.id]; if (!x) return;
  x[6] = 0;
  const borta = Object.entries(L).filter(([, v]) => !v[6]).sort((a, b) => (b[1][3] * 3 + b[1][4]) - (a[1][3] * 3 + a[1][4]));
  for (const [id] of borta.slice(LEG_MAX)) delete L[id];
}
// säsongsslutet (tabellraden innan den nollas): mål och poäng på en säsong
export function sasongSlut(S, rad) {
  const rek = sakerstall(S); if (!rad) return;
  if (rad.gf > (rek.malS?.n || 0)) rek.malS = { n: rad.gf, s: S.season, div: S.div };
  if (rad.pts > (rek.poangS?.n || 0)) rek.poangS = { n: rad.pts, s: S.season, div: S.div };
}

// ---------- att visa ----------
// pokalerna i den ordning de vanns: { typ: 'titel' | 'upp' | 'cup' | 'vc', div, season }
export function pokaler(S) {
  const out = [];
  for (const h of S.history || []) {
    if (h.pos === 1) out.push({ typ: 'titel', div: h.div, season: h.season });
    if (h.pos <= 2 && h.div > 0) out.push({ typ: 'upp', div: h.div - 1, season: h.season });
    if (h.cup) out.push({ typ: 'cup', div: h.div, season: h.season });
    if (h.vc === 4) out.push({ typ: 'vc', div: 0, season: h.season });   // världscupen (s9)
  }
  return out;
}
// legendarerna: [{ id, namn, pos, nat, mal, matcher, landskamper, kvar }] sorterade efter nyckeln
export function legendarer(S, nyckel = 'mal', n = 5) {
  const L = sakerstall(S).leg;
  return Object.entries(L).map(([id, v]) => ({ id: +id, namn: v[0], pos: v[1], nat: v[2], mal: v[3], matcher: v[4], landskamper: v[5], kvar: !!v[6] }))
    .filter((x) => x[nyckel] > 0).sort((a, b) => b[nyckel] - a[nyckel] || b.matcher - a.matcher).slice(0, n);
}
