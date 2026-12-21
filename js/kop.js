// Köpen i appen: vilka produkter som finns och vad som är köpt.
// Det köpta sparas för sig (pixelfc.kop), inte i sparfilen, så att «Börja om» aldrig tar bort ett köp.
// Kassorna och startpaketets pengar går till klubben som spelas just nu (eller nästa nya klubb, om ingen finns).
// Inget köp låser progressionen: allt går att klara utan att betala, köpen gör det bara snabbare.
export const KOP_KEY = 'pixelfc.kop';

// usd = reservpriset som visas tills StoreKit har svarat (StoreKit visar spelarens egen valuta)
// namnen står som [svenska, engelska] och översätts i butiken (t())
export const PRODUCTS = {
  allt: { once: true, usd: '$3.99', cash: 15000, gives: ['starter', 'coach', 'scout'], name: ['Allt', 'Everything'], desc: ['Startpaketet, Proffstränaren och Scoutnätverket', 'Starter Pack, Pro Coach and Scout Network'], icon: 'pokal' },
  starter: { once: true, usd: '$1.99', cash: 15000, star: true, name: ['Startpaketet', 'Starter Pack'], desc: ['15 000 i kassan och stjärnan Zlatko Kvarn (förmåga 70)', '15,000 in the bank and star striker Zlatko Kvarn (rating 70)'], icon: 'stjarna' },
  coach: { once: true, usd: '$1.99', name: ['Proffstränaren', 'Pro Coach'], desc: ['Träningen går dubbelt så fort och ger 50 % mer', 'Training is twice as fast and gives 50% more'], icon: 'tranare' },
  scout: { once: true, usd: '$1.99', name: ['Scoutnätverket', 'Scout Network'], desc: ['9 spelare på transferlistan varje dag, alltid en guldspelare', '9 players on the transfer list every day, always a gold player'], icon: 'scout' },
  kassa1: { usd: '$1.99', cash: 10000, name: ['Liten kassa', 'Small Purse'], desc: ['10 000 i kassan', '10,000 in the bank'], icon: 'mynt' },
  kassa2: { usd: '$3.99', cash: 25000, name: ['Kassa', 'Club Purse'], desc: ['25 000 i kassan', '25,000 in the bank'], icon: 'kassa' },
  kassa3: { usd: '$9.99', cash: 80000, name: ['Kassavalvet', 'The Vault'], desc: ['80 000 i kassan', '80,000 in the bank'], icon: 'kassa' },
};
export const ORDER = ['allt', 'starter', 'coach', 'scout', 'kassa1', 'kassa2', 'kassa3'];
// kassorna växer med serien (p7, 21 dec): samma skala som Dagens gåva, Byserien ×1 … Pixelligan ×6. Priset och
// produkt-id:t är oförändrade; texten i App Store säger «10 000–60 000 …» (docs/kopstexter-p7.json).
export const kassaMul = (div) => [6, 4, 2.6, 1.6, 1][div] ?? 1;
export const KASSOR = ['kassa1', 'kassa2', 'kassa3'];
// vad köpet ger i kassan för klubben S (engångsköpen och en saknad sparfil: grundbeloppet)
export const kassaBelopp = (k, S) => { const p = PRODUCTS[k]; if (!p?.cash) return 0; return p.once || !S ? p.cash : Math.round(p.cash * kassaMul(S.div)); };

function read() {
  try { const k = JSON.parse(localStorage.getItem(KOP_KEY) || '{}'); return { own: k.own || {}, tx: k.tx || [], cash: k.cash || 0, star: k.star || 0 }; } catch { return { own: {}, tx: [], cash: 0, star: 0 }; }
}
export const kop = read();
export function persistKop() { try { localStorage.setItem(KOP_KEY, JSON.stringify(kop)); } catch { /* ingen lagring */ } }
// «Allt» ger startpaketet, proffstränaren och scoutnätverket också
export const owns = (k) => !!kop.own[k] || (k !== 'allt' && !!kop.own.allt && PRODUCTS.allt.gives.includes(k));

// main.js kopplar in den pågående sparfilen och hur stjärnan läggs till i truppen
let getSave = () => null, saveNow = () => {}, addStar = () => false;
export function bindSave(get, persist, star) { getSave = get; saveNow = persist; if (star) addStar = star; }

// kassa (och stjärnan) som köptes utan sparfil läggs i nästa nya klubb
export function claimPending(s) {
  if (!s) return;
  if (kop.cash) { s.cash += kop.cash; kop.cash = 0; }
  if (kop.star && addStar(s)) kop.star = 0;
  persistKop();
}

// ger köpet; → true om något nytt gavs
export function grantProduct(k) {
  const p = PRODUCTS[k];
  if (!p) return false;
  if (p.once && kop.own[k]) return false;
  // erbjudandet (offer.js): startpaketet eller Allt inom 72 timmar ger 5 000 extra, samma pris
  let bonus = 0;
  try { const o = JSON.parse(localStorage.getItem('pixelfc.offer') || '{}'); if ((k === 'starter' || k === 'allt') && !kop.own.starter && !kop.own.allt && o.until > Date.now()) bonus = 5000; } catch { /* ingen lagring */ }
  // erbjudandet vid uppflyttning (uppflytt.js, p5): Proffstränaren eller Allt inom 48 timmar ger 10 000 extra, samma pris,
  // en gång per erbjudande
  try {
    const U = JSON.parse(localStorage.getItem('pixelfc.upp') || '{}');
    if ((k === 'coach' || k === 'allt') && U.aktiv && !U.aktiv.kopt && U.aktiv.until > Date.now()) { bonus += 10000; U.aktiv.kopt = true; localStorage.setItem('pixelfc.upp', JSON.stringify(U)); }
  } catch { /* ingen lagring */ }
  if (p.once) kop.own[k] = true;
  const s = getSave();
  const cash = kassaBelopp(k, s) + bonus;
  if (cash) { if (s) s.cash += cash; else kop.cash += cash; }
  // stjärnan kommer med startpaketet (och Allt)
  if ((k === 'starter' || (k === 'allt' && !kop.own.starter))) { if (!(s && addStar(s))) kop.star = 1; }
  if (s) saveNow();
  persistKop();
  return true;
}
