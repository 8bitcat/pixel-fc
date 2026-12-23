// Köpen i App Store (StoreKit 2 via @capgo/native-purchases, samma tillägg som Santa Surfer och Kurvkungen).
// Produkterna skapas i App Store Connect med app/tools/asc-iap.mjs (id io.eightbitcat.pixelfc.<nyckel>).
// Engångsköpen går att återställa; kassapåsarna är förbrukningsköp och bokförs per transaktions-id, så att samma
// köp aldrig ger kassa två gånger. Webben har inga köp ("Finns i appen"). ?testkop=1 låtsas köpa (testerna).
import { kop, persistKop, grantProduct, PRODUCTS, passAktiv } from './kop.js';

const PFX = 'io.eightbitcat.pixelfc.';
const consumable = (k) => !PRODUCTS[k]?.once;
const TEST = (() => { try { return new URLSearchParams(location.search).has('testkop'); } catch { return false; } })();
const plug = () => { try { return window.Capacitor?.isNativePlatform?.() ? window.Capacitor.Plugins?.NativePurchases || null : null; } catch { return null; } };
export const canBuy = () => !!plug() || TEST;
const prices = {}, amount = {}, currency = {};             // priset som text, som tal och valutan (från StoreKit)
// statistiken (stats8.js version 2): hela köpvägen – tryck på köp, köp klart, avbrutet, väntar, fel, återställ.
// Platsen (var butiken öppnades) tar stats8 från senaste stats8.butik(), som skärmarna anropar när butiken visas.
const s8 = (fn, ...a) => { try { window.stats8?.[fn]?.(...a); } catch { /* ingen statistik */ } };
const sku = (k) => PFX + k;
const kopKlart = (k, plats) => s8('kop', sku(k), amount[k] ?? PRODUCTS[k].usd, currency[k] || (amount[k] == null ? 'USD' : undefined), plats);
let kopPagar = false;                                    // ett köp via buy() pågår (statistiken räknar det där)
export const priceText = (k) => prices[k] || (plug() ? '...' : PRODUCTS[k].usd);   // kopkollen: inget pris förrän App Store har svarat
// säljs köpet? Ett «late»-köp syns i appen först när StoreKit har svarat med det, så att ett köp som Apple inte har
// godkänt än aldrig visas (självuppdateringen når appen före granskningen). Webben och testerna visar allt.
export const sold = (k) => !PRODUCTS[k]?.late || !plug() || !!prices[k] || !!kop.own[k];
// ett nytt köp som App Store inte har svarat med än (p8, p9): raden visas med «Kommer snart» i stället för en köpknapp
export const kommer = (k) => !sold(k);

function book(tx) {
  const id = String(tx?.productIdentifier || '');
  if (!id.startsWith(PFX)) return null;
  const k = id.slice(PFX.length);
  if (!PRODUCTS[k] || tx.revocationDate) return null;
  const tid = String(tx.transactionId || tx.id || '');
  if (tid && kop.tx.includes(tid)) return null;
  const ok = grantProduct(k);
  if (tid) { kop.tx.push(tid); if (kop.tx.length > 400) kop.tx.splice(0, kop.tx.length - 400); }
  persistKop();
  return ok ? k : null;
}

// → 'ok' | 'cancel' | 'pending' | 'error' | 'web' | 'owned'
export async function buy(k) {
  const p = PRODUCTS[k];
  if (!p) return 'error';
  if (p.once && kop.own[k]) return 'owned';
  if (p.pass && passAktiv()) return 'owned';                 // klubbpasset: redan upplåst den här månaden
  if (!sold(k)) return 'error';                              // finns inte i App Store än
  const NP = plug();
  if (!NP) { if (TEST) { s8('kopStart', sku(k)); grantProduct(k); kopKlart(k); return 'ok'; } return 'web'; }
  kopPagar = true;
  s8('kopStart', sku(k));                                // före StoreKit-rutan
  try {
    const tx = await NP.purchaseProduct({ productIdentifier: PFX + k, productType: 'inapp', quantity: 1, isConsumable: consumable(k) });
    if (!book(tx) && !tx?.transactionId) grantProduct(k);
    kopKlart(k);
    return 'ok';
  } catch (e) {
    const m = String(e?.message || e || '');
    const r = /pending|deferred/i.test(m) ? 'pending' : /cancel/i.test(m) ? 'cancel' : 'error';
    if (r === 'pending') s8('kopVantar', sku(k));
    else if (r === 'cancel') s8('kopAvbrutet', sku(k), undefined, 'avbrutet');
    else s8('kopFel', sku(k), undefined, m.slice(0, 80) || 'okänt');
    return r;
  } finally { kopPagar = false; }
}
// → antal engångsköp som kom tillbaka, eller 'web' / 'error'
export async function restore(quiet = false) {
  const NP = plug();
  if (!quiet) s8('aterstall');                            // bara när spelaren trycker, inte den tysta vid start
  if (!NP) return TEST ? 0 : 'web';
  try {
    if (!quiet) await NP.restorePurchases();
    const r = await NP.getPurchases({ productType: 'inapp', onlyCurrentEntitlements: true });
    let n = 0;
    for (const tx of r?.purchases || []) if (!consumable(String(tx.productIdentifier || '').slice(PFX.length)) && book(tx)) n++;
    return n;
  } catch { return 'error'; }
}
// vid start: priser i rätt valuta och köp som blir klara senare (t.ex. när en förälder godkänner)
export function startShop(onBought) {
  const NP = plug();
  if (!NP) return;
  try { NP.addListener?.('transactionUpdated', (tx) => { const k = book(tx); if (k) { if (!kopPagar) kopKlart(k, 'senare'); onBought?.(k); } }); } catch { /* ok */ }
  NP.getProducts({ productIdentifiers: Object.keys(PRODUCTS).map((k) => PFX + k), productType: 'inapp', vantaTills: true })
    .then((r) => { for (const pr of r?.products || []) { const k = String(pr.identifier || pr.productIdentifier || '').slice(PFX.length); if (!PRODUCTS[k]) continue; if (pr.priceString) prices[k] = pr.priceString; if (typeof pr.price === 'number') amount[k] = pr.price; if (pr.currencyCode) currency[k] = pr.currencyCode; } onBought?.(null); })
    .catch(() => {});
  setTimeout(() => { restore(true).then((n) => { if (n > 0) onBought?.(null); }).catch(() => {}); }, 3000);
}
