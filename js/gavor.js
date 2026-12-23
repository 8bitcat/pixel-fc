// DAGENS GÅVA och sviten (streak). Sju kort, ett per kalenderdag man öppnar klubben: dag 1–4 pengar, dag 5 en
// mysterielåda, dag 6 pengar och dag 7 den stora (pengar + supportrar). En missad dag tar inte bort något: kortserien
// fortsätter där man var. Bonusen ovanpå är +10 % per hämtad gåva och högst +100 %. En missad dag pausar bonusen: den
// ligger kvar och växer vidare nästa gång (balansen 23 dec, förut nollades den). Dagen räknas på telefonens lokala datum.
// Läget sparas för sig (pixelfc.gavor), så att «Börja om» inte tar bort sviten.
const KEY = 'pixelfc.gavor';
export const CARDS = [
  { kind: 'kr', kr: 300 }, { kind: 'kr', kr: 450 }, { kind: 'kr', kr: 600 }, { kind: 'kr', kr: 800 },
  { kind: 'mystery' }, { kind: 'kr', kr: 1000 }, { kind: 'big', kr: 2500, fans: 40 },
];
function read() { try { return { ix: 0, last: '', streak: 0, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { return { ix: 0, last: '', streak: 0 }; } }
export const gv = read();
function persist() { try { localStorage.setItem(KEY, JSON.stringify(gv)); } catch { /* ingen lagring */ } }

export const dayKey = (ms = Date.now()) => { const d = new Date(ms); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

export const giftReady = (now = Date.now()) => gv.last !== dayKey(now);
export const streakNow = () => gv.streak;
export const bonusFor = (streak) => Math.min(1, Math.max(0, streak - 1) * 0.1);
// pengarna växer med serien man spelar i (×1 i Byserien … ×6 i Pixelligan)
const divMul = (div) => [6, 4, 2.6, 1.6, 1][div] ?? 1;
// vad dagens kort ger (med sviten inräknad). Mysterielådan slumpas en gång per dag (fast för dagen).
export function preview(now = Date.now(), div = 4) {
  const card = CARDS[gv.ix % 7], st = giftReady(now) ? streakNow() + 1 : gv.streak, b = bonusFor(st), m = divMul(div);
  if (card.kind === 'mystery') {
    let h = 0; for (const c of dayKey(now)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    const roll = h % 3;
    if (roll === 0) return { card, ix: gv.ix % 7, streak: st, bonus: b, kr: Math.round(1500 * m * (1 + b)), mystery: 'kr' };
    if (roll === 1) return { card, ix: gv.ix % 7, streak: st, bonus: b, kr: Math.round(600 * m * (1 + b)), fans: 30, mystery: 'fans' };
    return { card, ix: gv.ix % 7, streak: st, bonus: b, kr: Math.round(600 * m * (1 + b)), rest: true, mystery: 'rest' };
  }
  return { card, ix: gv.ix % 7, streak: st, bonus: b, kr: Math.round(card.kr * m * (1 + b)), fans: card.fans || 0 };
}
// tar emot dagens kort och lägger det i sparfilen → vad som gavs, eller null om det redan är taget i dag
export function claim(save, now = Date.now()) {
  if (!giftReady(now) || !save) return null;
  const p = preview(now, save.div);
  gv.streak = p.streak; gv.last = dayKey(now); gv.ix = (gv.ix + 1) % 7; gv.best = Math.max(gv.best || 0, gv.streak);
  persist();
  save.cash += p.kr;
  if (p.fans) save.fans += p.fans;
  if (p.rest) for (const pl of save.squad || []) pl.fit = 1;   // mysterielådan: hela truppen utvilad
  return p;
}
export const _gavor = { gv, persist };
