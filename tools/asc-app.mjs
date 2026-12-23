try { await import('file:///C:/GamesProjects/_lock/asc-vakt.mjs'); } catch { /* gemensam spärr för Apples timkvot, se APPSTORE-AUTOMATION.md */ }
// Pixel FC: Soccer Club Tycoon i App Store Connect (kopierad från dromgarden-app/tools 2026-12-19)
// Farm Dreams-förlagan via App Store Connect API (nyckeln "Codemagic", App Manager).
// Kopierad från eat-a-brainrot/app/tools/asc-app.mjs 2026-12-13 och anpassad: repots rot är appen, texterna för alla
// 15 språk står i docs/APPSTORE.md (ett avsnitt per App Store-locale), och pris rörs inte (bara Kina stängs).
// Appen skapades av tools/ny-app.mjs, namnen av tools/asc-namn.mjs, App Privacy av tools/apple-privacy.rb.
//   node tools/asc-app.mjs texter      kontrollerar texterna i docs/APPSTORE.md (längder, nyckelord) utan att fråga Apple
//   node tools/asc-app.mjs koll        läget: kategori, rättigheter, åldersgräns, språk, texter, granskning, länder, byggen
//   node tools/asc-app.mjs info        App Information: Games → Simulation, Casual, rättigheter, åldersgräns, namn/undertitel/integritets-URL
//   node tools/asc-app.mjs version     1.0: copyright, beskrivning, nyckelord, promo, support-/marknads-URL på alla 15 språk
//   node tools/asc-app.mjs granskning  App Review: kontakt (kopieras från Pixelcity) + Notes
//   node tools/asc-app.mjs lander      Kina (CHN) otillgänglig, inga andra länder rörs
//   node tools/asc-app.mjs bilder [--om] [--sprak sv,de-DE]
//                                      skärmbilderna i store/skarmbilder/<locale>/ (iphone-N.png 1320×2868, ipad-N.png 2064×2752, stående);
//                                      ett språk utan egen mapp får en-US-bilderna
//   node tools/asc-app.mjs film <fil>  skärminspelning till App Review (krävs för nya appar, se APPSTORE-AUTOMATION.md)
//   node tools/asc-app.mjs allt        info + version + granskning + lander (inga bilder, inget bygge, inget inskick)
//   node tools/asc-app.mjs bildkoll    varje bild hos Apple: klar, rätt fil och rätt ordning (kör före skicka)
//   node tools/asc-app.mjs bygge       koppla senaste färdiga bygget till versionen
//   node tools/asc-app.mjs skicka      Add for Review – se ~/.claude/rules/appstore.md innan det körs
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');   // repots rot är appen
const ISS = '08e19ca3-bbeb-4a09-8096-06f1e3eb6e4b', KID = '94H7H2CY53';
const KEYFILE = 'C:/Users/palss/Downloads/AuthKey_94H7H2CY53.p8';
const PIXELCITY = '6818844405';
const APPLE_ID = '6849587113';
const TEXTFIL = 'docs/APPSTORE.md';
const BILDMAPP = path.join(APP, 'store', 'skarmbilder');
const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : d; };
const BUNDLE = opt('bundle', 'io.eightbitcat.pixelfc');
const optVarden = new Set(['bundle', 'sprak'].map((n) => opt(n, '')).filter(Boolean));
const cmd = args.find((a) => !a.startsWith('--') && !optVarden.has(a)) || 'koll';

const key = fs.readFileSync(KEYFILE, 'utf8');
const b64 = (o) => Buffer.from(typeof o === 'string' ? o : JSON.stringify(o)).toString('base64url');
function jwt() {
  const now = Math.floor(Date.now() / 1000);
  const h = b64({ alg: 'ES256', kid: KID, typ: 'JWT' }), p = b64({ iss: ISS, iat: now - 60, exp: now + 1140, aud: 'appstoreconnect-v1' });
  return `${h}.${p}.${crypto.sign('sha256', Buffer.from(`${h}.${p}`), { key, dsaEncoding: 'ieee-p1363' }).toString('base64url')}`;
}
const API = 'https://api.appstoreconnect.apple.com';
const vila = (ms) => new Promise((res) => setTimeout(res, ms));
async function call(method, p, body) {
  // 429: nyckeln delas av alla 8bitcat-appar och har en timgräns – vänta och försök igen (högst ~15 min)
  for (let forsok = 0; ; forsok++) {
    const r = await fetch(p.startsWith('http') ? p : API + p, { method, headers: { Authorization: `Bearer ${jwt()}`, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
    const txt = await r.text(); let j = null; try { j = JSON.parse(txt); } catch { /* tomt */ }
    if (r.status === 429 && forsok < 15) { if (forsok === 0) console.log('… Apple säger 429 (för många anrop), väntar'); await vila(60000); continue; }
    if (!r.ok) { const e = new Error(`${method} ${p} → ${r.status}: ${txt.slice(0, 900)}`); e.status = r.status; throw e; }
    return j;
  }
}
async function alla(p) { const out = []; let next = p; while (next) { const j = await call('GET', next); out.push(...(j.data || [])); next = j.links?.next || null; } return out; }
const tyst404 = (pr) => pr.catch((e) => { if (e.status === 404) return null; throw e; });
const rel = (type, id) => ({ data: { type, id } });

// ---------- texterna: docs/APPSTORE.md, «## Gemensamt» + «## <locale>» per språk ----------
const MD = fs.readFileSync(path.join(APP, TEXTFIL), 'utf8').replace(/\r\n/g, '\n');   // git på Windows kan ge CRLF
const avsnitt = {};
for (const del of MD.split(/^## /m).slice(1)) { const nl = del.indexOf('\n'); avsnitt[del.slice(0, nl).trim()] = del.slice(nl + 1); }
function block(text, rubrik) {
  const m = text.match(new RegExp(`\\*\\*${rubrik}\\*\\*[^\\n]*\\n\`\`\`\\n([\\s\\S]*?)\\n\`\`\``));
  return m ? m[1].trim() : null;
}
const G = avsnitt.Gemensamt || '';
const TEXT = { copyright: block(G, 'Copyright'), integritet: block(G, 'Privacy Policy URL'), noter: block(G, 'Notes') };
// «**Notes 1.3**» läggs till granskningsnoterna bara för version 1.3 (1.2 ska inte få höra om sådant som saknas i 1.2)
// Med ett eget block tas de äldre styckena «New in 1.x:» bort, så att noterna håller sig under 4000 tecken.
const noterFor = (ver) => {
  const x = block(G, `Notes ${String(ver).replace(/\./g, '\\.')}`); if (!x) return TEXT.noter;
  const bas = TEXT.noter.split(/\n\n+/).filter((st) => !/^New in \d+\.\d+:/.test(st)).join('\n\n');
  const ut = bas + '\n\n' + x;
  if (ut.length > 4000) throw new Error(`noterna för ${ver} är ${ut.length} tecken (högst 4000)`);
  return ut;
};
for (const [k, v] of Object.entries(TEXT)) if (!v) throw new Error(`${TEXTFIL}: «Gemensamt» saknar ${k}`);
const SPRAK = {};
for (const [loc, text] of Object.entries(avsnitt)) {
  if (loc === 'Gemensamt') continue;
  const T = { namn: block(text, 'Name'), undertitel: block(text, 'Subtitle'), promo: block(text, 'Promotional Text'), beskrivning: block(text, 'Description'),
    nyckelord: block(text, 'Keywords'), support: block(text, 'Support URL'), marknad: block(text, 'Marketing URL'), nytt: block(text, "What's New"),
    // «**What's New 1.3**» gäller bara version 1.3; utan ett eget block används «**What's New**» (så får 1.2 sin text)
    nyttFor: (ver) => block(text, `What's New ${String(ver).replace(/\./g, '\\.')}`) || block(text, "What's New") };
  for (const k of ['namn', 'undertitel', 'promo', 'beskrivning', 'nyckelord']) if (!T[k]) throw new Error(`${TEXTFIL}: ${loc} saknar ${k}`);
  SPRAK[loc] = T;
}
if (!SPRAK['en-US']) throw new Error(`${TEXTFIL}: en-US saknas`);
for (const T of Object.values(SPRAK)) { T.support ||= SPRAK['en-US'].support; T.marknad ||= SPRAK['en-US'].marknad; }
const granser = [['namn', 30], ['undertitel', 30], ['promo', 170], ['beskrivning', 4000], ['nyckelord', 100], ['nytt', 4000]];
for (const [loc, T] of Object.entries(SPRAK)) {
  for (const [k, max] of granser) if (T[k] && [...T[k]].length > max) throw new Error(`${loc} ${k} är ${[...T[k]].length} tecken (högst ${max})`);
  if (/,\s/.test(T.nyckelord)) throw new Error(`${loc}: nyckelorden ska ha komma utan mellanslag`);
}
if (TEXT.noter.length > 4000) throw new Error(`noterna är ${TEXT.noter.length} tecken (högst 4000)`);
// exakt språk – pt-BR och pt-PT är olika lokaliseringar
const lokal = (lista, loc) => lista.find((l) => l.attributes.locale === loc);

// ---------- appen, info, version ----------
async function appen() {
  const j = await call('GET', `/v1/apps?filter[bundleId]=${BUNDLE}`);
  const a = (j.data || []).find((d) => d.attributes.bundleId === BUNDLE);
  if (!a) throw new Error(`Ingen app med bundle-id ${BUNDLE} i App Store Connect`);
  if (BUNDLE === 'io.eightbitcat.pixelfc' && a.id !== APPLE_ID) throw new Error(`oväntat Apple ID ${a.id} (väntade ${APPLE_ID})`);
  return a;
}
async function infoAv(app) {
  const infos = await alla(`/v1/apps/${app.id}/appInfos?limit=10`);
  return infos.find((i) => /PREPARE_FOR_SUBMISSION|DEVELOPER_REJECTED|REJECTED|WAITING|READY_FOR_REVIEW/.test(i.attributes.state || i.attributes.appStoreState || '')) || infos[0];
}
async function versionAv(app) {
  const vs = await alla(`/v1/apps/${app.id}/appStoreVersions?filter[platform]=IOS&limit=10`);
  const v = vs.find((x) => /PREPARE_FOR_SUBMISSION|DEVELOPER_REJECTED|REJECTED|WAITING_FOR_REVIEW|READY_FOR_REVIEW|IN_REVIEW/.test(x.attributes.appStoreState || x.attributes.appVersionState || ''));
  if (!v) throw new Error('ingen iOS-version att fylla i');
  return v;
}

// ---------- kommandon ----------
async function koll() {
  const app = await appen();
  console.log(`App: ${app.attributes.name} (${app.id}) ${app.attributes.bundleId} sku=${app.attributes.sku} språk=${app.attributes.primaryLocale} rättigheter=${app.attributes.contentRightsDeclaration}`);
  for (const i of await alla(`/v1/apps/${app.id}/appInfos?limit=10`)) {
    const inc = await call('GET', `/v1/appInfos/${i.id}?include=primaryCategory,primarySubcategoryOne,primarySubcategoryTwo,ageRatingDeclaration`);
    const r = inc.data.relationships || {};
    const kat = ['primaryCategory', 'primarySubcategoryOne', 'primarySubcategoryTwo'].map((k) => r[k]?.data?.id || '-').join(' / ');
    console.log(`  appInfo ${i.id.slice(0, 8)} ${i.attributes.state || i.attributes.appStoreState}  kategori ${kat}  åldersgräns ${inc.data.attributes.appStoreAgeRating || '?'}`);
    const ald = (inc.included || []).find((x) => x.type === 'ageRatingDeclarations');
    if (ald) {
      const a = ald.attributes, ej = Object.entries(a).filter(([, v]) => v !== false && v !== 'NONE' && v !== null);
      const saknas = Object.entries(a).filter(([k, v]) => v === null && !['kidsAgeBand', 'gracRatingClassificationNumber', 'developerAgeRatingInfoUrl'].includes(k)).map(([k]) => k);
      console.log(`    åldersfrågor: ${Object.keys(a).length} fält, annat än nej/NONE: ${ej.map(([k, v]) => `${k}=${v}`).join(' ') || '-'}${saknas.length ? `, obesvarade: ${saknas.join(' ')}` : ''}`);
    }
    for (const l of await alla(`/v1/appInfos/${i.id}/appInfoLocalizations`)) console.log(`    ${l.attributes.locale}: "${l.attributes.name}" / "${l.attributes.subtitle || ''}" ${l.attributes.privacyPolicyUrl || '(ingen integritets-URL)'}`);
  }
  for (const v of await alla(`/v1/apps/${app.id}/appStoreVersions?filter[platform]=IOS&limit=10`)) {
    console.log(`  version ${v.attributes.versionString} ${v.attributes.appStoreState || v.attributes.appVersionState} release=${v.attributes.releaseType} © ${v.attributes.copyright || '(saknas)'}`);
    const b = await tyst404(call('GET', `/v1/appStoreVersions/${v.id}/build`));
    console.log(`    bygge: ${b?.data ? b.data.attributes.version + ' ' + b.data.attributes.processingState : 'inget'}`);
    for (const l of await alla(`/v1/appStoreVersions/${v.id}/appStoreVersionLocalizations`)) {
      const sets = await alla(`/v1/appStoreVersionLocalizations/${l.id}/appScreenshotSets`);
      const bilder = [];
      for (const s of sets) bilder.push(`${s.attributes.screenshotDisplayType}=${(await alla(`/v1/appScreenshotSets/${s.id}/appScreenshots`)).length}`);
      const A = l.attributes;
      console.log(`    ${A.locale}: beskrivning ${(A.description || '').length}, promo ${(A.promotionalText || '').length}, nyckelord ${(A.keywords || '').length}, support ${A.supportUrl ? 'ja' : '-'}, marknad ${A.marketingUrl ? 'ja' : '-'}, bilder ${bilder.join(' ') || 'inga'}`);
    }
    const rd = await tyst404(call('GET', `/v1/appStoreVersions/${v.id}/appStoreReviewDetail`));
    let film = '';
    if (rd?.data) film = (await alla(`/v1/appStoreReviewDetails/${rd.data.id}/appStoreReviewAttachments`)).map((x) => x.attributes.fileName).join(', ');
    console.log(`    granskning: ${rd?.data ? `${rd.data.attributes.contactFirstName} ${rd.data.attributes.contactLastName} ${rd.data.attributes.contactEmail} tel ${rd.data.attributes.contactPhone ? 'ja' : 'saknas'} demo ${rd.data.attributes.demoAccountRequired} noter ${(rd.data.attributes.notes || '').length} tecken, film ${film || 'ingen'}` : 'inget'}`);
  }
  const ps = await tyst404(call('GET', `/v1/appPriceSchedules/${app.id}/manualPrices?include=appPricePoint`));
  console.log(`  pris: ${ps?.data?.length ? (ps.included || []).map((p) => p.attributes.customerPrice).join(', ') : 'inget prisschema'}`);
  const av = await tyst404(alla(`/v2/appAvailabilities/${app.id}/territoryAvailabilities?include=territory&limit=50`));
  if (av) {
    const ej = av.filter((t) => !t.attributes.available).map((t) => t.relationships?.territory?.data?.id);
    console.log(`  länder: ${av.filter((t) => t.attributes.available).length} av ${av.length}, inte tillgänglig i: ${ej.join(' ') || '-'}`);
    const swe = av.find((t) => t.relationships?.territory?.data?.id === 'SWE');
    if (swe) console.log(`  Sverige: ${JSON.stringify(swe.attributes.contentStatuses)}`);
  }
  const builds = await alla(`/v1/builds?filter[app]=${app.id}&sort=-uploadedDate&limit=5`);
  console.log(`  byggen i ASC: ${builds.map((b) => `${b.attributes.version} ${b.attributes.processingState} ${b.attributes.uploadedDate?.slice(0, 16)}`).join(' | ') || 'inga'}`);
}

// Åldersgränsen, svarad utifrån koden 2026-12-13:
// - violenceCartoonOrFantasy = INFREQUENT_OR_MILD: små pixelslem (från dag 2) och goblins i gruvan kan jagas bort med ett
//   svärd (src/index.html spawnSlimes, sword), utan blod. «Farlig natt» (monster på natten) är av som standard.
// - ingen chatt: spelarna ser bara varandras valda bondnamn och gårdsnamn (src/samspel.js, vanner.js) → messagingAndChat false.
// - ingen reklam, inga köp, inget spel om pengar, inga slumplådor, ingen fri webbläsare, ingen position.
const ALDER = {
  JANEJ: ['messagingAndChat', 'gambling', 'parentalControls', 'advertising', 'healthOrWellnessTopics', 'unrestrictedWebAccess', 'lootBox', 'socialMedia', 'ageAssurance', 'userGeneratedContent', 'socialMediaAgeRestricted', 'sharedLocation', 'datingAndRelationships'],
  GRAD: ['sexualContentGraphicAndNudity', 'horrorOrFearThemes', 'violenceRealisticProlongedGraphicOrSadistic', 'matureOrSuggestiveThemes', 'violenceCartoonOrFantasy', 'medicalOrTreatmentInformation', 'alcoholTobaccoOrDrugUseOrReferences', 'gamblingSimulated', 'violenceRealistic', 'profanityOrCrudeHumor', 'contests', 'gunsOrOtherWeapons', 'sexualContentOrNudity'],
  UNDANTAG: {},   // fotboll: inget våld, inget spel om pengar → 4+
  // 1.1: kompisarna ser varandras fritt valda klubb- och liganamn (filter, anmäl och blockera finns, se docs/APPSTORE.md Notes 3)
  SANT: ['userGeneratedContent'],
};

async function info() {
  const app = await appen(), i = await infoAv(app);
  // All grafik är ritad i kod för spelet; typsnittet Pixelify Sans (SIL OFL) är tredjepartsinnehåll som vi har rätt till
  await call('PATCH', `/v1/apps/${app.id}`, { data: { type: 'apps', id: app.id, attributes: { contentRightsDeclaration: 'USES_THIRD_PARTY_CONTENT' } } });
  console.log('✓ innehållsrättigheter: USES_THIRD_PARTY_CONTENT (typsnittet Pixelify Sans, SIL OFL)');
  await call('PATCH', `/v1/appInfos/${i.id}`, { data: { type: 'appInfos', id: i.id, relationships: { primaryCategory: rel('appCategories', 'GAMES'), primarySubcategoryOne: rel('appCategories', 'GAMES_SIMULATION'), primarySubcategoryTwo: rel('appCategories', 'GAMES_CASUAL') } } });
  console.log('✓ kategori: Games → Simulation, Casual');
  const lok = await alla(`/v1/appInfos/${i.id}/appInfoLocalizations`);
  for (const [loc, T] of Object.entries(SPRAK)) {
    const finns = lokal(lok, loc);
    const attr = { name: T.namn, subtitle: T.undertitel, privacyPolicyUrl: TEXT.integritet };
    if (finns) await call('PATCH', `/v1/appInfoLocalizations/${finns.id}`, { data: { type: 'appInfoLocalizations', id: finns.id, attributes: attr } });
    else await call('POST', '/v1/appInfoLocalizations', { data: { type: 'appInfoLocalizations', attributes: { locale: loc, ...attr }, relationships: { appInfo: rel('appInfos', i.id) } } });
    console.log(`✓ ${loc}: "${T.namn}" / "${T.undertitel}", integritets-URL`);
  }
  const ald = await call('GET', `/v1/appInfos/${i.id}/ageRatingDeclaration`);
  const a = ald.data.attributes, ny = {};
  for (const k of ALDER.JANEJ) ny[k] = (ALDER.SANT || []).includes(k);
  for (const k of ALDER.GRAD) ny[k] = ALDER.UNDANTAG[k] || 'NONE';
  // okända fält i Apples schema som redan har ett värde följer typen på värdet
  for (const [k, v] of Object.entries(a)) {
    if (k in ny || ['kidsAgeBand', 'ageRatingOverride', 'ageRatingOverrideV2', 'koreaAgeRatingOverride', 'gracRatingClassificationNumber', 'developerAgeRatingInfoUrl'].includes(k)) continue;
    if (typeof v === 'boolean') ny[k] = false; else if (typeof v === 'string' && /^(NONE|INFREQUENT_OR_MILD|FREQUENT_OR_INTENSE)$/.test(v)) ny[k] = 'NONE';
  }
  await call('PATCH', `/v1/ageRatingDeclarations/${ald.data.id}`, { data: { type: 'ageRatingDeclarations', id: ald.data.id, attributes: ny } });
  const efter = (await call('GET', `/v1/appInfos/${i.id}`)).data.attributes;
  console.log(`✓ åldersgräns: ${Object.keys(ny).length} fält (mild tecknad/fantasivåld, allt annat nej) → ${efter.appStoreAgeRating || '?'}`);
}

async function version() {
  const app = await appen(), v = await versionAv(app);
  // releaseType lämnas orörd (AFTER_APPROVAL är satt sedan tidigare)
  await call('PATCH', `/v1/appStoreVersions/${v.id}`, { data: { type: 'appStoreVersions', id: v.id, attributes: { copyright: TEXT.copyright } } });
  console.log(`✓ ${v.attributes.versionString}: copyright «${TEXT.copyright}» (release ${v.attributes.releaseType}, orörd)`);
  const lok = await alla(`/v1/appStoreVersions/${v.id}/appStoreVersionLocalizations`);
  for (const [loc, T] of Object.entries(SPRAK)) {
    const finns = lokal(lok, loc);
    const attr = { description: T.beskrivning, keywords: T.nyckelord, promotionalText: T.promo, supportUrl: T.support, marketingUrl: T.marknad };
    // What's New finns inte på första versionen (Apple svarar fel), bara på uppdateringar
    const nytt = T.nyttFor(v.attributes.versionString);
    if (nytt && v.attributes.versionString !== '1.0') attr.whatsNew = nytt;
    if (finns) await call('PATCH', `/v1/appStoreVersionLocalizations/${finns.id}`, { data: { type: 'appStoreVersionLocalizations', id: finns.id, attributes: attr } });
    else await call('POST', '/v1/appStoreVersionLocalizations', { data: { type: 'appStoreVersionLocalizations', attributes: { locale: loc, ...attr }, relationships: { appStoreVersion: rel('appStoreVersions', v.id) } } });
    console.log(`✓ ${loc}: beskrivning (${T.beskrivning.length}), nyckelord (${T.nyckelord.length}), promo (${T.promo.length})${attr.whatsNew ? `, nytt (${attr.whatsNew.length})` : ''}`);
  }
}

// ---------- skärmbilder ----------
const BILDSET = [
  { typ: 'APP_IPHONE_67', prefix: 'iphone-', namn: 'iPhone 6,9" stående (1320×2868)' },
  { typ: 'APP_IPAD_PRO_3GEN_129', prefix: 'ipad-', namn: 'iPad 13" stående (2064×2752)' },
];
async function laddaUppBild(setId, fil) {
  const buf = fs.readFileSync(fil), fileName = path.basename(fil);
  const r = await call('POST', '/v1/appScreenshots', { data: { type: 'appScreenshots', attributes: { fileName, fileSize: buf.length }, relationships: { appScreenshotSet: rel('appScreenshotSets', setId) } } });
  for (const op of r.data.attributes.uploadOperations) {
    const h = {}; for (const x of op.requestHeaders) h[x.name] = x.value;
    const u = await fetch(op.url, { method: op.method, headers: h, body: buf.subarray(op.offset, op.offset + op.length) });
    if (!u.ok) throw new Error(`uppladdningen av ${fileName}: ${u.status} ${await u.text()}`);
  }
  await call('PATCH', `/v1/appScreenshots/${r.data.id}`, { data: { type: 'appScreenshots', id: r.data.id, attributes: { uploaded: true, sourceFileChecksum: crypto.createHash('md5').update(buf).digest('hex') } } });
  for (let i = 0; i < 30; i++) {
    await vila(3000);
    const st = (await call('GET', `/v1/appScreenshots/${r.data.id}`)).data.attributes.assetDeliveryState;
    if (st?.state === 'COMPLETE') return 'COMPLETE';
    if (st?.state === 'FAILED') return `FAILED ${JSON.stringify(st.errors)}`;
  }
  return 'väntar fortfarande';
}
// mappen för ett språk: store/skarmbilder/<locale>/, annars en-US (spelets språk-id, t.ex. «de», duger också som mappnamn)
const SPELSPRAK = { sv: 'sv', 'en-US': 'en', da: 'da', 'de-DE': 'de', 'es-ES': 'es', 'fr-FR': 'fr', id: 'id', it: 'it', no: 'nb', 'nl-NL': 'nl', pl: 'pl', 'pt-BR': 'pt', tr: 'tr', vi: 'vi', 'ar-SA': 'ar' };
function bildmappFor(loc) {
  for (const namn of [loc, SPELSPRAK[loc], 'en-US', 'en']) if (namn && fs.existsSync(path.join(BILDMAPP, namn))) return path.join(BILDMAPP, namn);
  return null;
}
async function bilder() {
  const app = await appen(), v = await versionAv(app);
  const lok = await alla(`/v1/appStoreVersions/${v.id}/appStoreVersionLocalizations`);
  const bara = opt('sprak', '') ? opt('sprak', '').split(',') : null;
  for (const loc of Object.keys(SPRAK).filter((l) => !bara || bara.includes(l))) {
    const l = lokal(lok, loc);
    if (!l) { console.log(`✗ ingen lokalisering ${loc} – kör version först`); continue; }
    const mapp = bildmappFor(loc);
    if (!mapp) { console.log(`✗ ${loc}: varken store/skarmbilder/${loc}/ eller en-US/ finns`); continue; }
    console.log(`${loc}: ${path.relative(APP, mapp)}`);
    await bilderFor(l, mapp);
  }
}
async function bilderFor(lok, mapp) {
  const sets = await alla(`/v1/appStoreVersionLocalizations/${lok.id}/appScreenshotSets`);
  for (const B of BILDSET) {
    const filer = fs.readdirSync(mapp).filter((f) => f.startsWith(B.prefix) && f.endsWith('.png')).sort((a, b) => parseInt(a.slice(B.prefix.length)) - parseInt(b.slice(B.prefix.length))).slice(0, 10);
    if (!filer.length) { console.log(`✗ inga ${B.prefix}N.png i ${path.relative(APP, mapp)} (${B.namn})`); continue; }
    let set = sets.find((s) => s.attributes.screenshotDisplayType === B.typ);
    if (!set) set = (await call('POST', '/v1/appScreenshotSets', { data: { type: 'appScreenshotSets', attributes: { screenshotDisplayType: B.typ }, relationships: { appStoreVersionLocalization: rel('appStoreVersionLocalizations', lok.id) } } })).data;
    const gamla = await alla(`/v1/appScreenshotSets/${set.id}/appScreenshots`);
    if (gamla.length && !args.includes('--om')) { console.log(`- ${B.typ}: ${gamla.length} bilder finns redan (--om byter ut dem)`); continue; }
    for (const g of gamla) await call('DELETE', `/v1/appScreenshots/${g.id}`);
    for (const f of filer) console.log(`  ${B.typ} ${f}: ${await laddaUppBild(set.id, path.join(mapp, f))}`);
    console.log(`✓ ${B.typ}: ${filer.length} bilder`);
  }
}

// läser varje bilds läge, kontrollsumma och ordning hos Apple (koll räknar bara antalet)
async function bildkoll() {
  const app = await appen(), v = await versionAv(app); let fel = 0, ok = 0;
  const lok = await alla(`/v1/appStoreVersions/${v.id}/appStoreVersionLocalizations`);
  for (const loc of Object.keys(SPRAK)) {
    const l = lokal(lok, loc), mapp = bildmappFor(loc);
    if (!l || !mapp) { fel++; console.log(`✗ ${loc}: lokalisering eller bildmapp saknas`); continue; }
    const sets = await alla(`/v1/appStoreVersionLocalizations/${l.id}/appScreenshotSets`);
    for (const B of BILDSET) {
      const filer = fs.readdirSync(mapp).filter((f) => f.startsWith(B.prefix) && f.endsWith('.png')).sort((a, b) => parseInt(a.slice(B.prefix.length)) - parseInt(b.slice(B.prefix.length))).slice(0, 10);
      const set = sets.find((s) => s.attributes.screenshotDisplayType === B.typ);
      const hos = set ? await alla(`/v1/appScreenshotSets/${set.id}/appScreenshots`) : [];
      if (hos.length !== filer.length) { fel++; console.log(`✗ ${loc} ${B.typ}: ${hos.length} hos Apple, ${filer.length} här`); }
      hos.forEach((h, i) => {
        const a = h.attributes, st = a.assetDeliveryState?.state, md5 = filer[i] && crypto.createHash('md5').update(fs.readFileSync(path.join(mapp, filer[i]))).digest('hex');
        if (st === 'COMPLETE' && a.fileName === filer[i] && a.sourceFileChecksum === md5) ok++;
        else { fel++; console.log(`✗ ${loc} ${B.typ} plats ${i + 1}: ${a.fileName} ${st}, väntade ${filer[i]}, summa ${a.sourceFileChecksum === md5 ? 'rätt' : 'fel'}`); }
      });
    }
  }
  console.log(`${fel ? '✗' : '✓'} bildkoll: ${ok} bilder klara och rätt, ${fel} fel`);
  if (fel) process.exitCode = 1;
}

// ---------- granskning, länder, bygge, skicka, film ----------
async function granskning() {
  const app = await appen(), v = await versionAv(app);
  // kontaktuppgifterna kopieras från Pixelcitys senaste version (samma person)
  const pv = (await alla(`/v1/apps/${PIXELCITY}/appStoreVersions?filter[platform]=IOS&limit=3`))[0];
  const prd = pv ? await tyst404(call('GET', `/v1/appStoreVersions/${pv.id}/appStoreReviewDetail`)) : null;
  const k = prd?.data?.attributes || {};
  const attr = { contactFirstName: k.contactFirstName || 'Carl', contactLastName: k.contactLastName || 'Palsson', contactEmail: k.contactEmail || 'hello@8bitcat.io', demoAccountRequired: false, notes: noterFor(v.attributes.versionString) };
  if (k.contactPhone) attr.contactPhone = k.contactPhone; else console.log('- telefonnumret lämnas inte ut av API:t – Carl fyller i Contact phone under App Review Information');
  const rd = await tyst404(call('GET', `/v1/appStoreVersions/${v.id}/appStoreReviewDetail`));
  if (rd?.data) await call('PATCH', `/v1/appStoreReviewDetails/${rd.data.id}`, { data: { type: 'appStoreReviewDetails', id: rd.data.id, attributes: attr } });
  else await call('POST', '/v1/appStoreReviewDetails', { data: { type: 'appStoreReviewDetails', attributes: attr, relationships: { appStoreVersion: rel('appStoreVersions', v.id) } } });
  console.log(`✓ granskning: ${attr.contactFirstName} ${attr.contactLastName}, ${attr.contactEmail}, telefon ${attr.contactPhone ? 'ja' : 'saknas'}, noter ${attr.notes.length} tecken`);
}
// Kina (fastlandet) otillgänglig: spel kräver licens där, och Apples Kina-deklarationer blockerar inskicket och saknar API.
// Priset och alla andra länder rörs inte.
async function lander() {
  const app = await appen();
  const av = await alla(`/v2/appAvailabilities/${app.id}/territoryAvailabilities?include=territory&limit=50`);
  const chn = av.find((t) => t.relationships?.territory?.data?.id === 'CHN');
  if (!chn) { console.log('✗ CHN finns inte i territoryAvailabilities – kontrollera i ASC'); return; }
  if (!chn.attributes.available) { console.log('✓ Kina (CHN) är redan otillgänglig – inget ändrat'); return; }
  await call('PATCH', `/v1/territoryAvailabilities/${chn.id}`, { data: { type: 'territoryAvailabilities', id: chn.id, attributes: { available: false } } });
  console.log('✓ Kina (CHN) satt till otillgänglig');
}
// Pixel FC: gratis (basland Sverige), alla länder utom Kina – från Toy Tycoons asc-app.mjs
async function pris() {
  const app = await appen();
  const punkter = await alla(`/v1/apps/${app.id}/appPricePoints?filter[territory]=SWE&limit=200`);
  const gratis = punkter.find((p) => +p.attributes.customerPrice === 0);
  if (!gratis) throw new Error('hittar ingen gratis-prispunkt för SWE');
  await call('POST', '/v1/appPriceSchedules', { data: { type: 'appPriceSchedules', relationships: { app: rel('apps', app.id), baseTerritory: rel('territories', 'SWE'), manualPrices: { data: [{ type: 'appPrices', id: '${gratis}' }] } } }, included: [{ type: 'appPrices', id: '${gratis}', attributes: { startDate: null }, relationships: { appPricePoint: rel('appPricePoints', gratis.id) } }] });
  console.log('✓ pris: gratis (basland Sverige)');
  const terr = await alla('/v1/territories?limit=200');
  // utom Kina (fastlandet): spel kräver licens där, och Apples Kina-deklarationer blockerar inskick och saknar API
  const ids = terr.map((t) => t.id);
  await call('POST', '/v2/appAvailabilities', { data: { type: 'appAvailabilities', attributes: { availableInNewTerritories: true }, relationships: { app: rel('apps', app.id), territoryAvailabilities: { data: ids.map((t) => ({ type: 'territoryAvailabilities', id: '${' + t + '}' })) } } }, included: ids.map((t) => ({ type: 'territoryAvailabilities', id: '${' + t + '}', attributes: { available: t !== 'CHN' }, relationships: { territory: rel('territories', t) } })) });
  console.log(`✓ tillgänglig i ${ids.length - 1} länder, inte Kina (och nya länder automatiskt)`);
}
async function bygge() {
  const app = await appen(), v = await versionAv(app);
  // bara ett bygge med samma versionsnummer (1.1-bygget får aldrig hamna på 1.0)
  const b = (await alla(`/v1/builds?filter[app]=${app.id}&filter[preReleaseVersion.version]=${v.attributes.versionString}&sort=-uploadedDate&limit=3`)).find((x) => x.attributes.processingState === 'VALID');
  if (!b) { console.log('- inget färdigt bygge i ASC än'); return false; }
  await call('PATCH', `/v1/appStoreVersions/${v.id}/relationships/build`, { data: { type: 'builds', id: b.id } });
  console.log(`✓ bygge ${b.attributes.version} (${b.attributes.uploadedDate?.slice(0, 10)}) kopplat till ${v.attributes.versionString}`);
  return true;
}
const KOP_FRAN = {};   // köp som först följer med en senare version: { nyckel: '1.1' }
const verNr = (s) => String(s).split('.').map(Number).reduce((a, n, i) => a + n * [1e6, 1e3, 1][i], 0);
async function skicka() {
  const app = await appen(), v = await versionAv(app);
  const b = await tyst404(call('GET', `/v1/appStoreVersions/${v.id}/build`));
  if (!b?.data) throw new Error('inget bygge kopplat – kör bygge först');
  // 1. ett utkast till inskick (återanvänd ett osänt, så att omförsök inte lämnar nya utkast efter sig)
  //    Efter ett avslag ligger versionen kvar i det gamla inskicket (UNRESOLVED_ISSUES) och kan inte läggas i ett nytt
  //    (ITEM_PART_OF_ANOTHER_SUBMISSION) – då skickas det gamla om, och tomma utkast städas bort (Console Empire 1.1, 13 dec).
  const alla_rs = await alla(`/v1/reviewSubmissions?filter[app]=${app.id}&filter[platform]=IOS&limit=50`);
  let rs = null;
  for (const r of alla_rs.filter((x) => x.attributes.state === 'UNRESOLVED_ISSUES')) {
    const it = await alla(`/v1/reviewSubmissions/${r.id}/items?include=appStoreVersion&limit=50`);
    if (it.some((i) => i.relationships?.appStoreVersion?.data?.id === v.id)) { rs = r; console.log(`- versionen ligger i det avslagna inskicket ${r.id.slice(0, 8)} – det skickas om`); break; }
  }
  const utkast = alla_rs.filter((r) => r.attributes.state === 'READY_FOR_REVIEW');
  if (rs) for (const u of utkast) {   // (ett tomt utkast kan inte alltid avbrytas – "not in cancellable state" – och gör ingen skada)
    try { await call('PATCH', `/v1/reviewSubmissions/${u.id}`, { data: { type: 'reviewSubmissions', id: u.id, attributes: { canceled: true } } }); console.log(`- tomt utkast ${u.id.slice(0, 8)} borttaget`); }
    catch { console.log(`- tomt utkast ${u.id.slice(0, 8)} lämnas (går inte att avbryta)`); }
  }
  rs ||= utkast[0] || (await call('POST', '/v1/reviewSubmissions', { data: { type: 'reviewSubmissions', attributes: { platform: 'IOS' }, relationships: { app: rel('apps', app.id) } } })).data;
  // 2. versionen i utkastet
  const items = await alla(`/v1/reviewSubmissions/${rs.id}/items?include=appStoreVersion,inAppPurchaseVersion&limit=50`);
  // efter ett avslag står versionens rad som REJECTED – markera den åtgärdad, annars "Version is not ready to be submitted"
  for (const i of items.filter((x) => x.relationships?.appStoreVersion?.data?.id === v.id && x.attributes.state === 'REJECTED')) {
    await call('PATCH', `/v1/reviewSubmissionItems/${i.id}`, { data: { type: 'reviewSubmissionItems', id: i.id, attributes: { resolved: true } } });
    console.log('✓ avslaget markerat som åtgärdat');
  }
  if (!items.some((i) => i.relationships?.appStoreVersion?.data?.id === v.id)) await call('POST', '/v1/reviewSubmissionItems', { data: { type: 'reviewSubmissionItems', relationships: { reviewSubmission: rel('reviewSubmissions', rs.id), appStoreVersion: rel('appStoreVersions', v.id) } } });
  console.log(`✓ version ${v.attributes.versionString} i inskicket ${rs.id.slice(0, 8)}`);
  // 3. köpen som är redo – deras "versioner" läggs i SAMMA inskick som appversionen (reviewSubmissionItems med
  //    inAppPurchaseVersion). Det är så första köpen av en typ följer med en appversion via det officiella API:t
  //    (inAppPurchaseSubmissions ger FIRST_CONSUMABLE_MUST_BE_SUBMITTED_ON_VERSION; lärt av tddworks/asc-cli PR #27).
  const iInskick = new Set(items.map((i) => i.relationships?.inAppPurchaseVersion?.data?.id).filter(Boolean));
  for (const iap of await alla(`/v1/apps/${app.id}/inAppPurchasesV2?limit=200`)) {
    // nya köp (READY_TO_SUBMIT) och godkända köp med en ändrad version (t.ex. nya språk 2026-12-02: köpet står kvar
    // som APPROVED, den nya versionen är PREPARE_FOR_SUBMISSION) – men inte köp som redan granskas
    if (['WAITING_FOR_REVIEW', 'IN_REVIEW'].includes(iap.attributes.state)) continue;
    // köp som bara finns i koden från en viss appversion följer inte med en äldre version (Festpasset kom i 1.3)
    const fran = KOP_FRAN[iap.attributes.productId.split('.').pop()];
    if (fran && verNr(v.attributes.versionString) < verNr(fran)) { console.log(`- ${iap.attributes.productId}: hör till ${fran}, väntar`); continue; }
    const iv = (await alla(`/v2/inAppPurchases/${iap.id}/versions?limit=20`)).find((x) => ['PREPARE_FOR_SUBMISSION', 'REJECTED', 'DEVELOPER_REJECTED'].includes(x.attributes.state));
    if (!iv) { console.log(`- ${iap.attributes.productId}: ingen version att skicka`); continue; }
    if (iInskick.has(iv.id)) { console.log(`✓ köp redan i inskicket: ${iap.attributes.productId}`); continue; }
    try { await call('POST', '/v1/reviewSubmissionItems', { data: { type: 'reviewSubmissionItems', relationships: { reviewSubmission: rel('reviewSubmissions', rs.id), inAppPurchaseVersion: rel('inAppPurchaseVersions', iv.id) } } }); console.log(`✓ köp med i inskicket: ${iap.attributes.productId}`); }
    catch (e) { throw new Error(`köpet ${iap.attributes.productId} kunde inte läggas i inskicket – skickar INTE: ${e.message.replace(/\s+/g, ' ').slice(0, 400)}`); }
  }
  // 4. skicka
  await call('PATCH', `/v1/reviewSubmissions/${rs.id}`, { data: { type: 'reviewSubmissions', id: rs.id, attributes: { submitted: true } } });
  console.log(`✓ inskickad till App Review: ${v.attributes.versionString} med bygge ${b.data.attributes.version}`);
}

// ny App Store-version (t.ex. 1.1) när den förra är ute – texterna och bilderna fylls sedan med version/bilder
async function nyversion() {
  const app = await appen(), vs = opt('version', '');
  if (!/^\d+\.\d+(\.\d+)?$/.test(vs)) throw new Error('ange --version 1.1');
  const alla_ = await alla(`/v1/apps/${app.id}/appStoreVersions?filter[platform]=IOS&limit=10`);
  const f = alla_.find((x) => x.attributes.versionString === vs);
  if (f) { console.log(`- ${vs} finns redan (${f.attributes.appStoreState || f.attributes.appVersionState})`); return; }
  await call('POST', '/v1/appStoreVersions', { data: { type: 'appStoreVersions', attributes: { platform: 'IOS', versionString: vs, copyright: TEXT.copyright, releaseType: 'AFTER_APPROVAL' }, relationships: { app: rel('apps', app.id) } } });
  console.log(`✓ ${app.attributes.name} ${vs} skapad (PREPARE_FOR_SUBMISSION)`);
}
//   node tools/asc-app.mjs film <fil.mov|mp4>
async function film() {
  const fil = args.find((a) => !a.startsWith('--') && a !== cmd && !optVarden.has(a));
  if (!fil || !fs.existsSync(fil)) throw new Error('ange filen: node tools/asc-app.mjs film <fil.mov>');
  const app = await appen(), v = await versionAv(app);
  const rd = await tyst404(call('GET', `/v1/appStoreVersions/${v.id}/appStoreReviewDetail`));
  if (!rd?.data) throw new Error('ingen App Review-information – kör granskning först');
  for (const g of await alla(`/v1/appStoreReviewDetails/${rd.data.id}/appStoreReviewAttachments`)) {
    await call('DELETE', `/v1/appStoreReviewAttachments/${g.id}`); console.log(`- gammal bilaga borttagen: ${g.attributes.fileName}`);
  }
  const buf = fs.readFileSync(fil), fileName = path.basename(fil);
  const r = await call('POST', '/v1/appStoreReviewAttachments', { data: { type: 'appStoreReviewAttachments', attributes: { fileName, fileSize: buf.length }, relationships: { appStoreReviewDetail: rel('appStoreReviewDetails', rd.data.id) } } });
  for (const op of r.data.attributes.uploadOperations) {
    const h = {}; for (const x of op.requestHeaders) h[x.name] = x.value;
    const u = await fetch(op.url, { method: op.method, headers: h, body: buf.subarray(op.offset, op.offset + op.length) });
    if (!u.ok) throw new Error(`uppladdningen av ${fileName}: ${u.status} ${await u.text()}`);
  }
  await call('PATCH', `/v1/appStoreReviewAttachments/${r.data.id}`, { data: { type: 'appStoreReviewAttachments', id: r.data.id, attributes: { uploaded: true, sourceFileChecksum: crypto.createHash('md5').update(buf).digest('hex') } } });
  for (let i = 0; i < 40; i++) {
    await vila(3000);
    const st = (await call('GET', `/v1/appStoreReviewAttachments/${r.data.id}`)).data.attributes.assetDeliveryState;
    if (st?.state === 'COMPLETE') { console.log(`✓ film uppladdad: ${fileName} (${(buf.length / 1e6).toFixed(1)} MB)`); return; }
    if (st?.state === 'FAILED') throw new Error(`filmen avvisades: ${JSON.stringify(st.errors)}`);
  }
  throw new Error('filmen blev inte klar inom två minuter – kör koll senare');
}

// texterna kontrolleras (längder, nyckelordens form) utan att fråga Apple
function texter() {
  for (const [loc, T] of Object.entries(SPRAK)) console.log(`${loc.padEnd(6)} namn ${[...T.namn].length}  undertitel ${[...T.undertitel].length}  promo ${[...T.promo].length}  beskrivning ${[...T.beskrivning].length}  nyckelord ${[...T.nyckelord].length}`);
  console.log(`noter ${TEXT.noter.length} · copyright «${TEXT.copyright}» · integritet ${TEXT.integritet} · ${Object.keys(SPRAK).length} språk`);
}

const K = { koll, texter, info, version, granskning, lander, pris, bilder, bildkoll, film, bygge, skicka, nyversion,
  allt: async () => { await info(); await version(); await granskning(); await pris().catch((e) => console.log('- pris:', e.message.slice(0, 200))); await lander(); console.log('Kvar före inskick: skärmbilder (bilder), film (film <fil>) och ett bygge (bygge).'); } };
if (!K[cmd]) { console.log('okänt kommando', cmd); process.exit(1); }
await K[cmd]();
