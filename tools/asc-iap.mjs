try { await import('file:///C:/GamesProjects/_lock/asc-vakt.mjs'); } catch { /* gemensam spärr för Apples timkvot, se APPSTORE-AUTOMATION.md */ }
// Pixel FC:s köp i App Store Connect (kopierad från dromgarden-app/tools 2026-12-19)
// Förlagan: Farm Dreams köp i App Store Connect via App Store Connect API – kopierad från cafe-tycoon/app/tools/asc-iap.mjs.
// Priser i USD med USA som basland (Apple räknar om övriga länder). Alla länder utom Kina. Spelets sida: src/kop.js
// (PRODUKTER + fliken Paket i Boden). Nyckelfilen läses bara här för att signera anropen – den skrivs aldrig ut.
// Verktyget skickar aldrig in något (de första köpen följer med 1.1 i samma reviewSubmission: tools/asc-app.mjs skicka).
//   node tools/asc-iap.mjs lista            vad som finns: produkter, språk, pris, länder, bild
//   node tools/asc-iap.mjs allt             skapa det som saknas: produkter, språk, pris, länder, bild, Review Notes
//   node tools/asc-iap.mjs bild <fil> [del av produkt-id]   byt/lägg granskningsbild (JPEG 2208×1242)
//   node tools/asc-iap.mjs not "<text>"     Review Notes på alla köp (ersätter)
//   node tools/asc-iap.mjs versioner        köpens versioner och läge
import fs from 'fs';
import crypto from 'crypto';
import path from 'path';
import { fileURLToPath } from 'url';

const HAR = path.dirname(fileURLToPath(import.meta.url)), STORE = path.join(HAR, '..', 'store');
const ISS = '08e19ca3-bbeb-4a09-8096-06f1e3eb6e4b', KID = '94H7H2CY53', APP = '6849587113';   // Pixel FC: Soccer Club Tycoon
const KEYFILE = 'C:/Users/palss/Downloads/AuthKey_94H7H2CY53.p8';
const BILD = path.join(STORE, 'iap', 'granskning.jpg');   // butiken i spelet, iPhone 1242×2208 (tools/iap-bild.mjs)
const REVIEW = 'Open the Shop: start a club (type a name, tap Start the club), then tap the Shop button on the left side of the club screen (also Menu > Shop). Everything: Starter Pack, Pro Coach and Scout Network together plus 15,000 in-game money. Starter Pack: 15,000 in-game money and the star striker Zlatko Kvarn (rating 70) joins the squad. Pro Coach: training sessions finish twice as fast and give 50% more. Scout Network: the daily transfer list shows 9 players instead of 6 and always includes a gold player. Small Purse, Club Purse and The Vault (consumable): 10,000, 25,000 and 80,000 in-game money for the club. Non-consumables can be restored with Restore purchases at the bottom of the Shop. Nothing can only be reached by paying, there is no gambling and there are no loot boxes. No account needed.';
const key = fs.readFileSync(KEYFILE, 'utf8');
const b64 = (o) => Buffer.from(typeof o === 'string' ? o : JSON.stringify(o)).toString('base64url');
function jwt() {
  const now = Math.floor(Date.now() / 1000);
  const h = b64({ alg: 'ES256', kid: KID, typ: 'JWT' }), p = b64({ iss: ISS, iat: now - 60, exp: now + 1140, aud: 'appstoreconnect-v1' });
  return `${h}.${p}.${crypto.sign('sha256', Buffer.from(`${h}.${p}`), { key, dsaEncoding: 'ieee-p1363' }).toString('base64url')}`;
}
const API = 'https://api.appstoreconnect.apple.com';
// 429 (för många anrop): vänta och försök igen
async function call(method, p, body) {
  for (let n = 0; ; n++) {
    const r = await fetch(p.startsWith('http') ? p : API + p, { method, headers: { Authorization: `Bearer ${jwt()}`, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
    const txt = await r.text();
    if (r.status === 429 && n < 8) { const w = 60 + 30 * n; console.log(`(429, väntar ${w} s)`); await new Promise((res) => setTimeout(res, w * 1000)); continue; }
    let j = null; try { j = JSON.parse(txt); } catch { /* tomt svar */ }
    if (!r.ok) { const e = new Error(`${method} ${p} → ${r.status}: ${txt.slice(0, 700)}`); e.status = r.status; throw e; }
    return j;
  }
}
async function alla(p) { const out = []; let next = p; while (next) { const j = await call('GET', next); out.push(...(j.data || [])); next = j.links?.next || null; } return out; }
const tyst404 = (pr) => pr.catch((e) => { if (e.status === 404) return null; throw e; });

// ---------- köpen (innehållet som i js/kop.js PRODUCTS). Namn ≤ 30, beskrivning ≤ 45 tecken. ----------
const PFX = 'io.eightbitcat.pixelfc.';
// [namn ≤ 30, beskrivning ≤ 45] per App Store-locale (samma 15 som docs/APPSTORE.md). De 13 övriga språken
// ligger i store/iap-sprak.json ({ sku-nyckel: { locale: [namn, beskrivning] } }).
const PRODUKTER = [
  { sku: PFX + 'allt', typ: 'NON_CONSUMABLE', usd: 3.99, loc: { 'en-US': ['Everything', 'Starter Pack, Pro Coach and Scout Network'], sv: ['Allt', 'Startpaketet, Proffstränaren och Scoutnätet'] } },
  { sku: PFX + 'starter', typ: 'NON_CONSUMABLE', usd: 1.99, loc: { 'en-US': ['Starter Pack', '15,000 in the bank and a star striker'], sv: ['Startpaketet', '15 000 i kassan och en stjärnanfallare'] } },
  { sku: PFX + 'coach', typ: 'NON_CONSUMABLE', usd: 1.99, loc: { 'en-US': ['Pro Coach', 'Training twice as fast, 50% more effect'], sv: ['Proffstränaren', 'Dubbelt så snabb träning, 50 % mer effekt'] } },
  { sku: PFX + 'scout', typ: 'NON_CONSUMABLE', usd: 1.99, loc: { 'en-US': ['Scout Network', '9 transfer players daily, one gold player'], sv: ['Scoutnätverket', '9 spelare att värva per dag, en guldspelare'] } },
  { sku: PFX + 'kassa1', typ: 'CONSUMABLE', usd: 1.99, loc: { 'en-US': ['Small Purse', '10,000 for your club'], sv: ['Liten kassa', '10 000 till din klubb'] } },
  { sku: PFX + 'kassa2', typ: 'CONSUMABLE', usd: 3.99, loc: { 'en-US': ['Club Purse', '25,000 for your club'], sv: ['Kassa', '25 000 till din klubb'] } },
  { sku: PFX + 'kassa3', typ: 'CONSUMABLE', usd: 9.99, loc: { 'en-US': ['The Vault', '80,000 for your club'], sv: ['Kassavalvet', '80 000 till din klubb'] } },
];
// p8/p9 (21 dec): klubbpasset och utseendepaketen, med egen granskningsanteckning och egen granskningsbild
const NYA = path.join(path.dirname(STORE), 'docs', 'nya-kop-p8-p9.json');
if (fs.existsSync(NYA)) for (const p of JSON.parse(fs.readFileSync(NYA, 'utf8')).produkter) PRODUKTER.push({ sku: p.productId, typ: p.typ, usd: p.usd, loc: p.loc, review: p.granskning, bild: path.join(path.dirname(STORE), 'docs', 'kop-bilder', p.nyckel + '.jpg') });
const IAPSPRAK = path.join(STORE, 'iap-sprak.json');
if (fs.existsSync(IAPSPRAK)) { const x = JSON.parse(fs.readFileSync(IAPSPRAK, 'utf8')); for (const P of PRODUKTER) Object.assign(P.loc, x[P.sku.slice(PFX.length)] || {}); }
for (const P of PRODUKTER) {
  P.namn = P.loc['en-US'][0];   // referensnamnet i App Store Connect
  for (const [l, [n, d]] of Object.entries(P.loc)) if (!n || !d || n.length > 30 || d.length > 45) throw new Error(`fel längd (${P.sku} ${l}): "${n}" ${n?.length}/30, "${d}" ${d?.length}/45`);
}

const befintliga = () => alla(`/v1/apps/${APP}/inAppPurchasesV2?limit=200`);
async function status(iap) {
  const id = iap.id;
  const loc = await alla(`/v2/inAppPurchases/${id}/inAppPurchaseLocalizations?limit=50`);
  const sched = await tyst404(call('GET', `/v2/inAppPurchases/${id}/iapPriceSchedule`));
  const avail = await tyst404(call('GET', `/v2/inAppPurchases/${id}/inAppPurchaseAvailability`));
  const bild = await tyst404(call('GET', `/v2/inAppPurchases/${id}/appStoreReviewScreenshot`));
  let pris = '–', lander = '–';
  if (sched?.data) {
    const mp = await call('GET', `/v1/inAppPurchasePriceSchedules/${sched.data.id}/manualPrices?include=inAppPurchasePricePoint,territory&limit=5`);
    const bas = await tyst404(call('GET', `/v1/inAppPurchasePriceSchedules/${sched.data.id}/baseTerritory`));
    const pp = (mp.included || []).find((x) => x.type === 'inAppPurchasePricePoints');
    pris = `${pp?.attributes?.customerPrice ?? 'satt'} (${bas?.data?.id || '?'})`;
  }
  if (avail?.data) {
    const t = await alla(`/v1/inAppPurchaseAvailabilities/${avail.data.id}/availableTerritories?limit=200`);
    lander = t.length + (avail.data.attributes.availableInNewTerritories ? '+nya' : '') + (t.some((x) => x.id === 'CHN') ? ' MED KINA' : ' utan Kina');
  }
  return { sku: iap.attributes.productId, typ: iap.attributes.inAppPurchaseType, state: iap.attributes.state, sprak: loc.map((l) => l.attributes.locale).sort().join(' ') || '–', pris, lander, bild: bild?.data ? (bild.data.attributes.assetDeliveryState?.state || 'finns') : '–', note: iap.attributes.reviewNote ? 'ja' : '–', id };
}

// Laddar upp en granskningsbild (jpg/png) till ett köp och väntar på Apples besked (COMPLETE eller FAILED + fel).
async function laddaUppBild(id, fil) {
  const buf = fs.readFileSync(fil), fileName = path.basename(fil);
  const r = await call('POST', '/v1/inAppPurchaseAppStoreReviewScreenshots', { data: { type: 'inAppPurchaseAppStoreReviewScreenshots', attributes: { fileName, fileSize: buf.length }, relationships: { inAppPurchaseV2: { data: { type: 'inAppPurchases', id } } } } });
  for (const op of r.data.attributes.uploadOperations) {
    const h = {}; for (const x of op.requestHeaders) h[x.name] = x.value;
    const u = await fetch(op.url, { method: op.method, headers: h, body: buf.subarray(op.offset, op.offset + op.length) });
    if (!u.ok) throw new Error(`uppladdningen: ${u.status} ${await u.text()}`);
  }
  await call('PATCH', `/v1/inAppPurchaseAppStoreReviewScreenshots/${r.data.id}`, { data: { type: 'inAppPurchaseAppStoreReviewScreenshots', id: r.data.id, attributes: { uploaded: true, sourceFileChecksum: crypto.createHash('md5').update(buf).digest('hex') } } });
  for (let i = 0; i < 20; i++) {
    await new Promise((res) => setTimeout(res, 3000));
    const st = (await call('GET', `/v1/inAppPurchaseAppStoreReviewScreenshots/${r.data.id}`)).data.attributes.assetDeliveryState;
    if (st?.state === 'COMPLETE') return `COMPLETE (${fileName})`;
    if (st?.state === 'FAILED') return `FAILED ${JSON.stringify(st.errors)} (${fileName})`;
  }
  return 'väntar fortfarande';
}

const cmd = process.argv[2] || 'lista';
if (cmd === 'lista') {
  const list = await befintliga();
  for (const iap of list) console.log(await status(iap));
  if (!list.length) console.log('(inga köp än)');
}
if (cmd === 'versioner') {
  for (const iap of await befintliga()) {
    const v = await alla(`/v2/inAppPurchases/${iap.id}/versions?limit=20`).catch((e) => [{ attributes: { state: 'FEL ' + e.status } }]);
    console.log(iap.attributes.productId, iap.attributes.state, v.map((x) => x.attributes.state).join(' | '));
  }
}
if (cmd === 'bild') {
  const fil = process.argv[3], filt = process.argv[4] || '';
  if (!fil || !fs.existsSync(fil)) throw new Error('ange bilden: node tools/asc-iap.mjs bild <fil.jpg> [del av produkt-id]');
  for (const iap of (await befintliga()).filter((x) => x.attributes.productId.includes(filt))) {
    const bild = await tyst404(call('GET', `/v2/inAppPurchases/${iap.id}/appStoreReviewScreenshot`));
    if (bild?.data) { await call('DELETE', `/v1/inAppPurchaseAppStoreReviewScreenshots/${bild.data.id}`); console.log(`- gammal bild borttagen (${bild.data.attributes.assetDeliveryState?.state})`); }
    console.log(iap.attributes.productId, await laddaUppBild(iap.id, fil));
  }
}
if (cmd === 'not') {
  const text = process.argv[3];
  if (!text) throw new Error('ange texten: node tools/asc-iap.mjs not "…"');
  for (const iap of await befintliga()) {
    await call('PATCH', `/v2/inAppPurchases/${iap.id}`, { data: { type: 'inAppPurchases', id: iap.id, attributes: { reviewNote: text } } });
    console.log(`✓ Review Notes: ${iap.attributes.productId}`);
  }
}
// byter beskrivningen (inte namnet) på befintliga köp: node tools/asc-iap.mjs beskriv docs/kopstexter-p7.json
// filen: { nyckel: { locale: [namn, beskrivning] } } – nycklar som börjar med _ hoppas över
if (cmd === 'beskriv') {
  const fil = process.argv[3];
  if (!fil || !fs.existsSync(fil)) throw new Error('ange filen: node tools/asc-iap.mjs beskriv <fil.json>');
  const x = JSON.parse(fs.readFileSync(fil, 'utf8'));
  const list = await befintliga();
  for (const [k, locs] of Object.entries(x)) {
    if (k.startsWith('_')) continue;
    const iap = list.find((i) => i.attributes.productId === PFX + k);
    if (!iap) { console.log(`? ${k} finns inte`); continue; }
    const har = await alla(`/v2/inAppPurchases/${iap.id}/inAppPurchaseLocalizations?limit=50`);
    let n = 0;
    for (const [locale, [, description]] of Object.entries(locs)) {
      if (!description || description.length > 55) throw new Error(`fel längd (${k} ${locale}): ${description?.length}/55`);
      const fin = har.find((l) => l.attributes.locale === locale);
      if (!fin) { console.log(`  ? ${k} ${locale} saknas – hoppas över`); continue; }
      if (fin.attributes.description === description) continue;
      await call('PATCH', `/v1/inAppPurchaseLocalizations/${fin.id}`, { data: { type: 'inAppPurchaseLocalizations', id: fin.id, attributes: { description } } });
      n++;
    }
    console.log(`✓ ${k}: ${n} beskrivningar bytta`);
  }
}
if (cmd === 'allt') {
  const list = await befintliga();
  const terr = (await alla('/v1/territories?limit=200')).filter((t) => t.id !== 'CHN');   // utom Kina (se APPSTORE-AUTOMATION.md)
  for (const P of PRODUKTER) {
    let iap = list.find((x) => x.attributes.productId === P.sku);
    if (!iap) {
      const attributes = { name: P.namn, productId: P.sku, inAppPurchaseType: P.typ, ...((P.review || REVIEW) ? { reviewNote: P.review || REVIEW } : {}) };
      iap = (await call('POST', '/v2/inAppPurchases', { data: { type: 'inAppPurchases', attributes, relationships: { app: { data: { type: 'apps', id: APP } } } } })).data;
      console.log(`+ skapad: ${P.sku} (${iap.id}, ${P.typ})`);
    } else console.log(`✓ finns: ${P.sku} (${iap.id})`);
    const id = iap.id;
    // språken
    const har = await alla(`/v2/inAppPurchases/${id}/inAppPurchaseLocalizations?limit=50`);
    for (const [locale, [name, description]] of Object.entries(P.loc)) {
      const fin = har.find((x) => x.attributes.locale === locale);
      if (!fin) { await call('POST', '/v1/inAppPurchaseLocalizations', { data: { type: 'inAppPurchaseLocalizations', attributes: { locale, name, description }, relationships: { inAppPurchaseV2: { data: { type: 'inAppPurchases', id } } } } }); console.log(`  + ${locale}: ${name} – ${description}`); }
      else if (fin.attributes.name !== name || fin.attributes.description !== description) console.log(`  (${locale} finns redan: "${fin.attributes.name}" / "${fin.attributes.description}" – lämnas)`);
    }
    // priset: USA som basland, exakt Apple-prispunkt i USD
    const sched = await tyst404(call('GET', `/v2/inAppPurchases/${id}/iapPriceSchedule`));
    if (!sched?.data) {
      const pts = await alla(`/v2/inAppPurchases/${id}/pricePoints?filter[territory]=USA&limit=200`);
      const pt = pts.find((p) => Math.abs(+p.attributes.customerPrice - P.usd) < 0.001);
      if (!pt) throw new Error(`ingen prispunkt $${P.usd} för ${P.sku}`);
      await call('POST', '/v1/inAppPurchasePriceSchedules', { data: { type: 'inAppPurchasePriceSchedules', relationships: { inAppPurchase: { data: { type: 'inAppPurchases', id } }, baseTerritory: { data: { type: 'territories', id: 'USA' } }, manualPrices: { data: [{ type: 'inAppPurchasePrices', id: '${p0}' }] } } }, included: [{ type: 'inAppPurchasePrices', id: '${p0}', attributes: { startDate: null }, relationships: { inAppPurchasePricePoint: { data: { type: 'inAppPurchasePricePoints', id: pt.id } } } }] });
      console.log(`  + pris $${P.usd} (basland USA)`);
    }
    // alla länder utom Kina, även nya
    const avail = await tyst404(call('GET', `/v2/inAppPurchases/${id}/inAppPurchaseAvailability`));
    if (!avail?.data) { await call('POST', '/v1/inAppPurchaseAvailabilities', { data: { type: 'inAppPurchaseAvailabilities', attributes: { availableInNewTerritories: true }, relationships: { inAppPurchase: { data: { type: 'inAppPurchases', id } }, availableTerritories: { data: terr.map((t) => ({ type: 'territories', id: t.id })) } } } }); console.log(`  + ${terr.length} länder (inte Kina)`); }
    // granskningsbilden, när den finns
    if (fs.existsSync(P.bild || BILD)) {
      const bild = await tyst404(call('GET', `/v2/inAppPurchases/${id}/appStoreReviewScreenshot`));
      if (!bild?.data) console.log('  + granskningsbild:', await laddaUppBild(id, P.bild || BILD));
    }
  }
  console.log('--- läget nu:');
  for (const iap of await befintliga()) console.log(await status(iap));
  if (!fs.existsSync(BILD)) console.log(`(ingen granskningsbild än: lägg ${path.relative(process.cwd(), BILD)} och kör allt igen, eller bild <fil>)`);
}
