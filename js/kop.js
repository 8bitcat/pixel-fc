// Köpen i appen: vilka produkter som finns och vad som är köpt.
// Det köpta sparas för sig (toytycoon.kop), inte i sparfilen, så att «Börja om» aldrig tar bort ett köp.
// Kassorna och startpaketets pengar går till tomten som spelas just nu (eller nästa nya spel, om ingen finns).
// Inget köp låser progressionen: allt går att klara utan att betala, köpen gör det bara snabbare.
export const KOP_KEY = 'toytycoon.kop';

// usd = reservpriset som visas tills StoreKit har svarat (StoreKit visar spelarens egen valuta)
// late = köpet kom efter första versionen: i appen syns det först när StoreKit har svarat med det (godkänt av Apple)
export const PRODUCTS = {
  allt: { once: true, usd: '$3.99', cash: 15000, gives: ['starter', 'research', 'recruit'], name: 'Allt', desc: 'Startpaketet, forskningsbidraget och toppkandidaterna', icon: 'trophy' },
  starter: { once: true, usd: '$1.99', cash: 15000, name: 'Startpaketet', desc: '15 000 kr i kassan och statyn Guldnallen (+trivsel, +rykte)', icon: 'teddy' },
  research: { once: true, usd: '$1.99', name: 'Forskningsbidraget', desc: 'Labbet forskar 50 % snabbare på alla tomter', icon: 'flask' },
  recruit: { once: true, usd: '$1.99', name: 'Toppkandidater', desc: 'Bland de sökande finns alltid en med fem stjärnor', icon: 'people' },
  retro: { once: true, late: true, usd: '$1.99', name: 'Retropaketet', desc: 'Guldlack, glittermönster och tre ikoniska delar i designern: dinosauriehuvud, strålpistol och rymdraket', icon: 'sparkle' },
  kassa1: { usd: '$1.99', cash: 10000, name: 'Liten kassa', desc: '10 000 kr i kassan', icon: 'coin' },
  kassa2: { usd: '$3.99', cash: 25000, name: 'Kassa', desc: '25 000 kr i kassan', icon: 'coin' },
  kassa3: { usd: '$9.99', cash: 80000, name: 'Kassavalvet', desc: '80 000 kr i kassan', icon: 'bag' },
};
export const ORDER = ['allt', 'starter', 'research', 'recruit', 'retro', 'kassa1', 'kassa2', 'kassa3'];

function read() {
  try { const k = JSON.parse(localStorage.getItem(KOP_KEY) || '{}'); return { own: k.own || {}, tx: k.tx || [], cash: k.cash || 0 }; } catch { return { own: {}, tx: [], cash: 0 }; }
}
export const kop = read();
export function persistKop() { try { localStorage.setItem(KOP_KEY, JSON.stringify(kop)); } catch { /* ingen lagring */ } }
// «Allt» ger startpaketet, forskningsbidraget och toppkandidaterna också
export const owns = (k) => !!kop.own[k] || (k !== 'allt' && !!kop.own.allt && (PRODUCTS.allt.gives.includes(k)));

// main.js kopplar in den pågående sparfilen
let getSave = () => null, saveNow = () => {};
export function bindSave(get, persist) { getSave = get; saveNow = persist; }

// kassa som köptes utan sparfil läggs i nästa nya spel
export function claimPendingCash(s) {
  if (!s || !kop.cash) return;
  s.cash += kop.cash; kop.cash = 0; persistKop();
}

// ger köpet; → true om något nytt gavs
export function grantProduct(k) {
  const p = PRODUCTS[k];
  if (!p) return false;
  if (p.once && kop.own[k]) return false;
  // erbjudandet (offer.js): startpaketet eller Allt inom 72 timmar ger 5 000 kr extra, samma pris
  let bonus = 0;
  try { const o = JSON.parse(localStorage.getItem('toytycoon.offer') || '{}'); if ((k === 'starter' || k === 'allt') && !kop.own.starter && !kop.own.allt && o.until > Date.now()) bonus = 5000; } catch { /* ingen lagring */ }
  if (p.once) kop.own[k] = true;
  const cash = (p.cash || 0) + bonus;
  if (cash) {
    const s = getSave();
    if (s) { s.cash += cash; saveNow(); } else kop.cash += cash;
  }
  persistKop();
  return true;
}
