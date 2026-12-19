// Farm Dreams köp i App Store Connect via App Store Connect API – kopierad från cafe-tycoon/app/tools/asc-iap.mjs.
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
const ISS = '08e19ca3-bbeb-4a09-8096-06f1e3eb6e4b', KID = '94H7H2CY53', APP = '6846420014';   // Farm Dreams: Cozy Co-op
const KEYFILE = 'C:/Users/palss/Downloads/AuthKey_94H7H2CY53.p8';
const BILD = path.join(STORE, 'iap', 'granskning.jpg');   // fliken Paket i Boden, iPhone 2208×1242 (Playwright)
const REVIEW = 'Open the Shop: start a farm (New farm), walk to Greta\'s SHOP stall on the farm, tap USE and choose the Packs tab. Starter Pack: 400 coins, 20 planks and 30 seeds. Meadow Valley Pack: 1,000 coins, 30 planks, tomato/corn/pumpkin seeds and the Sun hat (cosmetic). Hat Box: four cosmetic hats for the farmer (Settings > Change look). Coin Purse, Sack of Coins and Chest of Coins (consumable): 1,500, 4,500 and 10,000 coins.Gold coins (consumable: Handful 100, Sack 550, Chest 1,200) buy cosmetic clothes and hairstyles in the Wardrobe (menu > Wardrobe) and can be exchanged for coins; gold is also earned free every day and from the farm journey.Coins, planks and seeds are added to the player\'s own farm. Non-consumables can be restored with Restore purchases in the Packs tab or in Settings. Nothing in the farm journey can be skipped by buying, and everything can be earned by playing. No account needed. Festival Pass (consumable, 1.3): sold while a seasonal festival runs (Winter Festival until Jan 10, Snow Lantern Festival until Feb 7). Tap the snowflake button in the top bar, then Festival Pass. It gives an extra reward (gold, coins, planks, seeds) for every daily festival task completed during that festival, and a cosmetic hat at the 7th; rewards already earned are paid out at once. Also listed first in the Packs tab while a festival runs.';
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

// ---------- köpen (1.1 Ängsdalen, innehållet som i src/kop.js PRODUKTER). Namn ≤ 30, beskrivning ≤ 45 tecken. ----------
const PFX = 'io.eightbitcat.dromgarden.';
// [namn ≤ 30, beskrivning ≤ 45] per App Store-locale (samma 15 som docs/APPSTORE.md)
const PRODUKTER = [
  { sku: PFX + 'angsdal', typ: 'NON_CONSUMABLE', usd: 2.99, loc: {
    'en-US': ['Meadow Valley Pack', '1,000 coins, planks, seeds and a sun hat'], sv: ['Ängsdalspaketet', '1 000 kr, brädor, frön och en solhatt'],
    da: ['Engdalspakken', '1.000 mønter, brædder, frø og en solhat'], 'de-DE': ['Wiesental-Paket', '1.000 Münzen, Bretter, Samen und Sonnenhut'],
    'es-ES': ['Pack Valle del Prado', '1000 monedas, tablas, semillas y un sombrero'], 'fr-FR': ['Pack Vallée des Prés', '1 000 pièces, planches, graines et un chapeau'],
    id: ['Paket Lembah Padang', '1.000 koin, papan, benih, dan topi matahari'], it: ['Pacchetto Valle dei Prati', '1000 monete, assi, semi e un cappello'],
    no: ['Engdalpakken', '1 000 mynter, planker, frø og en solhatt'], 'nl-NL': ['Weidedal-pakket', '1000 munten, planken, zaden en een zonnehoed'],
    pl: ['Pakiet Łąkowej Doliny', '1000 monet, deski, nasiona i kapelusz'], 'pt-BR': ['Pacote Vale do Prado', '1.000 moedas, tábuas, sementes e um chapéu'],
    tr: ['Çayır Vadisi Paketi', '1.000 altın, tahta, tohum ve güneş şapkası'], vi: ['Gói Thung Lũng Đồng Cỏ', '1.000 xu, ván gỗ, hạt giống và mũ che nắng'],
    'ar-SA': ['حزمة وادي المروج', '1000 عملة وألواح وبذور وقبعة شمس'] } },
  { sku: PFX + 'start', typ: 'NON_CONSUMABLE', usd: 0.99, loc: {
    'en-US': ['Starter Pack', '400 coins, 20 planks and 30 seeds'], sv: ['Startpaketet', '400 kr, 20 brädor och 30 frön'],
    da: ['Startpakke', '400 mønter, 20 brædder og 30 frø'], 'de-DE': ['Startpaket', '400 Münzen, 20 Bretter und 30 Samen'],
    'es-ES': ['Pack de inicio', '400 monedas, 20 tablas y 30 semillas'], 'fr-FR': ['Pack de départ', '400 pièces, 20 planches et 30 graines'],
    id: ['Paket Pemula', '400 koin, 20 papan, dan 30 benih'], it: ['Pacchetto iniziale', '400 monete, 20 assi e 30 semi'],
    no: ['Startpakke', '400 mynter, 20 planker og 30 frø'], 'nl-NL': ['Startpakket', '400 munten, 20 planken en 30 zaden'],
    pl: ['Pakiet startowy', '400 monet, 20 desek i 30 nasion'], 'pt-BR': ['Pacote inicial', '400 moedas, 20 tábuas e 30 sementes'],
    tr: ['Başlangıç Paketi', '400 altın, 20 tahta ve 30 tohum'], vi: ['Gói khởi đầu', '400 xu, 20 ván gỗ và 30 hạt giống'],
    'ar-SA': ['حزمة البداية', '400 عملة و20 لوحًا و30 بذرة'] } },
  { sku: PFX + 'hattar', typ: 'NON_CONSUMABLE', usd: 1.99, loc: {
    'en-US': ['Hat Box', 'Four new hats for your farmer'], sv: ['Hattlådan', 'Fyra nya hattar till din bonde'],
    da: ['Hatteæsken', 'Fire nye hatte til din landmand'], 'de-DE': ['Hutschachtel', 'Vier neue Hüte für deine Figur'],
    'es-ES': ['Caja de sombreros', 'Cuatro sombreros nuevos para tu granjero'], 'fr-FR': ['Boîte à chapeaux', 'Quatre nouveaux chapeaux pour ton fermier'],
    id: ['Kotak Topi', 'Empat topi baru untuk petanimu'], it: ['Cappelliera', 'Quattro cappelli nuovi per il tuo contadino'],
    no: ['Hatteesken', 'Fire nye hatter til bonden din'], 'nl-NL': ['Hoedendoos', 'Vier nieuwe hoeden voor je boer'],
    pl: ['Pudło kapeluszy', 'Cztery nowe kapelusze dla rolnika'], 'pt-BR': ['Caixa de chapéus', 'Quatro chapéus novos para seu fazendeiro'],
    tr: ['Şapka Kutusu', 'Çiftçin için dört yeni şapka'], vi: ['Hộp mũ', 'Bốn chiếc mũ mới cho nông dân của bạn'],
    'ar-SA': ['صندوق القبعات', 'أربع قبعات جديدة لمزارعك'] } },
  { sku: PFX + 'pung', typ: 'CONSUMABLE', usd: 1.99, loc: {
    'en-US': ['Coin Purse', '1,500 coins for your farm'], sv: ['Pengapungen', '1 500 kr till din gård'],
    da: ['Pengepung', '1.500 mønter til din gård'], 'de-DE': ['Geldbeutel', '1.500 Münzen für deinen Hof'],
    'es-ES': ['Bolsa de monedas', '1500 monedas para tu granja'], 'fr-FR': ['Bourse de pièces', '1 500 pièces pour ta ferme'],
    id: ['Kantong Koin', '1.500 koin untuk pertanianmu'], it: ['Borsellino', '1500 monete per la tua fattoria'],
    no: ['Pengepung', '1 500 mynter til gården din'], 'nl-NL': ['Geldbuidel', '1500 munten voor je boerderij'],
    pl: ['Sakiewka', '1500 monet dla twojej farmy'], 'pt-BR': ['Bolsa de moedas', '1.500 moedas para sua fazenda'],
    tr: ['Para Kesesi', 'Çiftliğin için 1.500 altın'], vi: ['Túi tiền', '1.500 xu cho nông trại của bạn'],
    'ar-SA': ['كيس العملات', '1500 عملة لمزرعتك'] } },
  // 1.2: pengasäckar (kop.js), som pung men större
  { sku: PFX + 'pengasack', typ: 'CONSUMABLE', usd: 4.99, loc: {
    'en-US': ['Sack of Coins', '4,500 coins for your farm'], sv: ['Pengasäcken', '4 500 kr till din gård'],
    da: ['Pengesækken', '4.500 mønter til din gård'], 'de-DE': ['Geldsack', '4.500 Münzen für deinen Hof'],
    'es-ES': ['Saco de monedas', '4500 monedas para tu granja'], 'fr-FR': ['Sac de pièces', '4 500 pièces pour ta ferme'],
    id: ['Karung Koin', '4.500 koin untuk pertanianmu'], it: ['Sacco di monete', '4500 monete per la tua fattoria'],
    no: ['Pengesekken', '4 500 mynter til gården din'], 'nl-NL': ['Zak munten', '4500 munten voor je boerderij'],
    pl: ['Worek monet', '4500 monet dla twojej farmy'], 'pt-BR': ['Saco de moedas', '4.500 moedas para sua fazenda'],
    tr: ['Para Çuvalı', 'Çiftliğin için 4.500 altın'], vi: ['Bao tiền', '4.500 xu cho nông trại của bạn'],
    'ar-SA': ['كيس النقود', '4500 عملة لمزرعتك'] } },
  { sku: PFX + 'pengakista', typ: 'CONSUMABLE', usd: 9.99, loc: {
    'en-US': ['Chest of Coins', '10,000 coins for your farm'], sv: ['Pengakistan', '10 000 kr till din gård'],
    da: ['Pengekisten', '10.000 mønter til din gård'], 'de-DE': ['Geldtruhe', '10.000 Münzen für deinen Hof'],
    'es-ES': ['Cofre de monedas', '10 000 monedas para tu granja'], 'fr-FR': ['Coffre de pièces', '10 000 pièces pour ta ferme'],
    id: ['Peti Koin', '10.000 koin untuk pertanianmu'], it: ['Forziere di monete', '10.000 monete per la tua fattoria'],
    no: ['Pengekisten', '10 000 mynter til gården din'], 'nl-NL': ['Kist munten', '10.000 munten voor je boerderij'],
    pl: ['Skrzynia monet', '10 000 monet dla twojej farmy'], 'pt-BR': ['Baú de moedas', '10.000 moedas para sua fazenda'],
    tr: ['Para Sandığı', 'Çiftliğin için 10.000 altın'], vi: ['Rương tiền', '10.000 xu cho nông trại của bạn'],
    'ar-SA': ['صندوق النقود', '10000 عملة لمزرعتك'] } },
  // 1.2: guldmynt till Garderoben (src/garderob.js, kop.js GULD)
  { sku: PFX + 'guld_100', typ: 'CONSUMABLE', usd: 0.99, loc: {
    'en-US': ['Handful of Gold', '100 gold coins for the Wardrobe'], sv: ['En näve guld', '100 guldmynt till Garderoben'],
    da: ['En håndfuld guld', '100 guldmønter til garderoben'], 'de-DE': ['Eine Handvoll Gold', '100 Goldmünzen für den Kleiderschrank'],
    'es-ES': ['Puñado de oro', '100 monedas de oro para el armario'], 'fr-FR': ['Poignée d\'or', '100 pièces d\'or pour la garde-robe'],
    id: ['Segenggam Emas', '100 koin emas untuk Lemari'], it: ['Manciata d\'oro', '100 monete d\'oro per il guardaroba'],
    no: ['En neve gull', '100 gullmynter til garderoben'], 'nl-NL': ['Handvol goud', '100 goudstukken voor de kledingkast'],
    pl: ['Garść złota', '100 złotych monet do szafy'], 'pt-BR': ['Punhado de ouro', '100 moedas de ouro para o guarda-roupa'],
    tr: ['Bir Avuç Altın', 'Gardırop için 100 altın sikke'], vi: ['Một nắm vàng', '100 đồng vàng cho Tủ quần áo'],
    'ar-SA': ['حفنة ذهب', '100 عملة ذهبية لخزانة الملابس'] } },
  { sku: PFX + 'guld_550', typ: 'CONSUMABLE', usd: 4.99, loc: {
    'en-US': ['Sack of Gold', '550 gold coins: 500 and 50 extra'], sv: ['Guldsäcken', '550 guldmynt: 500 och 50 extra'],
    da: ['Guldsækken', '550 guldmønter: 500 og 50 ekstra'], 'de-DE': ['Goldsack', '550 Goldmünzen: 500 und 50 extra'],
    'es-ES': ['Saco de oro', '550 monedas de oro: 500 y 50 extra'], 'fr-FR': ['Sac d\'or', '550 pièces d\'or : 500 et 50 en plus'],
    id: ['Karung Emas', '550 koin emas: 500 dan 50 bonus'], it: ['Sacco d\'oro', '550 monete d\'oro: 500 più 50 extra'],
    no: ['Gullsekken', '550 gullmynter: 500 og 50 ekstra'], 'nl-NL': ['Zak goud', '550 goudstukken: 500 plus 50 extra'],
    pl: ['Worek złota', '550 złotych monet: 500 i 50 gratis'], 'pt-BR': ['Saco de ouro', '550 moedas de ouro: 500 e 50 extras'],
    tr: ['Altın Çuvalı', '550 altın sikke: 500 ve 50 bonus'], vi: ['Bao vàng', '550 đồng vàng: 500 và 50 thêm'],
    'ar-SA': ['كيس ذهب', '550 عملة ذهبية: 500 و50 إضافية'] } },
  { sku: PFX + 'guld_1200', typ: 'CONSUMABLE', usd: 9.99, loc: {
    'en-US': ['Chest of Gold', '1,200 gold coins: 1,000 and 200 extra'], sv: ['Guldkistan', '1 200 guldmynt: 1 000 och 200 extra'],
    da: ['Guldkisten', '1.200 guldmønter: 1.000 og 200 ekstra'], 'de-DE': ['Goldtruhe', '1.200 Goldmünzen: 1.000 und 200 extra'],
    'es-ES': ['Cofre de oro', '1200 monedas de oro: 1000 y 200 extra'], 'fr-FR': ['Coffre d\'or', '1 200 pièces d\'or : 1 000 et 200 en plus'],
    id: ['Peti Emas', '1.200 koin emas: 1.000 dan 200 bonus'], it: ['Forziere d\'oro', '1200 monete d\'oro: 1000 più 200 extra'],
    no: ['Gullkisten', '1 200 gullmynter: 1 000 og 200 ekstra'], 'nl-NL': ['Kist goud', '1200 goudstukken: 1000 plus 200 extra'],
    pl: ['Skrzynia złota', '1200 złotych monet: 1000 i 200 gratis'], 'pt-BR': ['Baú de ouro', '1.200 moedas de ouro: 1.000 e 200 extras'],
    tr: ['Altın Sandığı', '1.200 altın sikke: 1.000 ve 200 bonus'], vi: ['Rương vàng', '1.200 đồng vàng: 1.000 và 200 thêm'],
    'ar-SA': ['صندوق ذهب', '1200 عملة ذهبية: 1000 و200 إضافية'] } },
  // 1.3: Festpasset (rapporten p6, src/fest.js PASS), ett per fest, förbrukas
  { sku: PFX + 'festpass', typ: 'CONSUMABLE', usd: 2.99, loc: {
    'en-US': ['Festival Pass', 'Extra rewards in the festival and a star hat'], sv: ['Festpasset', 'Extra belöningar i festen och en stjärnmössa'],
    da: ['Festpas', 'Ekstra belønninger i festen og en stjernehue'], 'de-DE': ['Festpass', 'Extra-Belohnungen im Fest und eine Sternmütze'],
    'es-ES': ['Pase de la fiesta', 'Premios extra de fiesta y un gorro estrella'], 'fr-FR': ['Pass de fête', 'Récompenses en plus et un bonnet étoilé'],
    id: ['Tiket Festival', 'Hadiah tambahan festival dan kupluk bintang'], it: ['Pass della festa', 'Premi extra della festa e un berretto stella'],
    no: ['Festpass', 'Ekstra belønninger i festen og en stjernelue'], 'nl-NL': ['Feestpas', 'Extra feestbeloningen en een sterrenmuts'],
    pl: ['Karnet festiwalowy', 'Dodatkowe nagrody i czapka z gwiazdą'], 'pt-BR': ['Passe da festa', 'Prêmios extras na festa e um gorro estrela'],
    tr: ['Festival Kartı', 'Festivalde ek ödüller ve yıldızlı bere'], vi: ['Vé lễ hội', 'Thưởng thêm trong lễ hội và mũ len ngôi sao'],
    'ar-SA': ['تذكرة المهرجان', 'مكافآت إضافية في المهرجان وقبعة نجمة'] } },
];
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
if (cmd === 'allt') {
  const list = await befintliga();
  const terr = (await alla('/v1/territories?limit=200')).filter((t) => t.id !== 'CHN');   // utom Kina (se APPSTORE-AUTOMATION.md)
  for (const P of PRODUKTER) {
    let iap = list.find((x) => x.attributes.productId === P.sku);
    if (!iap) {
      const attributes = { name: P.namn, productId: P.sku, inAppPurchaseType: P.typ, ...(REVIEW ? { reviewNote: REVIEW } : {}) };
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
    if (fs.existsSync(BILD)) {
      const bild = await tyst404(call('GET', `/v2/inAppPurchases/${id}/appStoreReviewScreenshot`));
      if (!bild?.data) console.log('  + granskningsbild:', await laddaUppBild(id, BILD));
    }
  }
  console.log('--- läget nu:');
  for (const iap of await befintliga()) console.log(await status(iap));
  if (!fs.existsSync(BILD)) console.log(`(ingen granskningsbild än: lägg ${path.relative(process.cwd(), BILD)} och kör allt igen, eller bild <fil>)`);
}
