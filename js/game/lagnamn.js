// LAGNAMN OCH SERIER PER LAND (s5): påhittade orter och klubbnamn i landets egen stil, och seriernas namn på landets
// språk. Inga riktiga klubbar: orterna är hopsatta (Kvarnbacken, Mühlental, Valfiorita …) och mallarna är vanliga
// förkortningar (IF, SV, AC, CD …). Lägre serier har bara lag från hemlandet; ju högre upp, desto fler lag från andra
// länder (samma tanke som spelarnamnen i nationer.js), och de utländska lagen heter som i sitt eget land.
// Sparfiler behåller sina lagnamn: namnen sätts bara när en ny klubb startas (beslut i BESLUT.md 21 dec).

// orter (o) och mallar (m, med {o}); EG har arabiska och latinska varianter i par: 'arabiska|latin'
export const LAG = {
  SE: { o: ['Kvarnbacken', 'Björkvik', 'Lövåsen', 'Stenfors', 'Granhult', 'Ekbacka', 'Myrsjö', 'Tallmora', 'Hagaby', 'Videbäck', 'Sjöhult', 'Rönnås', 'Lindvik', 'Backamo', 'Älvnäs', 'Mossarp', 'Furuhöjd', 'Bäckeby', 'Hästholmen', 'Klövberga', 'Ljungsta', 'Vassmora', 'Örnäs', 'Gransjö', 'Hjortby', 'Svanvik', 'Kråkeby', 'Tranås-Ed', 'Bjälkbo', 'Kohagen'],
    m: ['{o} IF', '{o} BK', '{o} IK', 'IFK {o}', '{o} FF', '{o} SK', '{o} GoIF', '{o} AIS'] },
  EN: { o: ['Brambleford', 'Kettlewick', 'Hollowmere', 'Fernley', 'Stonebrook', 'Marshwood', 'Pennyfield', 'Rookby', 'Hawksmoor', 'Cobbleton', 'Willowdene', 'Foxbury', 'Elderwick', 'Brackenhurst', 'Mossbridge', 'Dunwell', 'Harrowfield', 'Wrenford', 'Sallowby', 'Copperwick', 'Thistleton', 'Ashby Vale', 'Glenmoor', 'Buckthorn', 'Oakhollow', 'Linnet Green', 'Saltcombe', 'Haverly'],
    m: ['{o} Town', '{o} United', '{o} Rovers', '{o} Athletic', '{o} City', '{o} Wanderers', '{o} Albion', '{o} FC'] },
  US: { o: ['Cedar Hollow', 'Silver Creek', 'Maple Falls', 'Elk Valley', 'Copper Springs', 'Red Mesa', 'Bluewater Bay', 'Fox Run', 'Prairie Glen', 'Stone Harbor', 'Pinecrest', 'Eagle Bluff', 'Sandy Ford', 'Oak Ridge Park', 'Lake Willow', 'Granite City', 'Clover Hills', 'Rivermont', 'Sunset Gulch', 'Hickory Bend', 'Bison Plains', 'Twin Pines', 'Harbor Point', 'Juniper Flats', 'Coyote Canyon', 'Bayberry'],
    m: ['{o} FC', '{o} SC', '{o} United', 'FC {o}', '{o} Athletic', 'Real {o}'] },
  CA: { o: ['Birch Lake', 'Moose Hollow', 'Cedarbrook', 'Loon Bay', 'Spruce Valley', 'Ridgeview', 'Maplewood Falls', 'Beaver Creek', 'Pinegate', 'North Harbour', 'Frost River', 'Aspen Point', 'Caribou Flats', 'Tamarack', 'Lakeshore', 'Hemlock Ridge', 'Elm Cove', 'Prairie Rose', 'Granite Bay', 'Willow Bend', 'Saint-Fleuve', 'Bonne-Rive', 'Lac-aux-Pins', 'Cranberry Marsh', 'Otter Rapids', 'Westbrook Bay'],
    m: ['{o} FC', '{o} United', '{o} SC', '{o} Athletic', '{o} City', 'FC {o}'] },
  DK: { o: ['Mølleby', 'Fjordvig', 'Lindholt', 'Stenhøj', 'Hesselund', 'Krogsbølle', 'Sølvhøj', 'Bøgelund', 'Kildemose', 'Ravnsbjerg', 'Egelund', 'Tornby', 'Vestermark', 'Lyngbakke', 'Havreholm', 'Skovsbo', 'Fuglsang', 'Birkely', 'Østerkær', 'Hvidsten', 'Brovig', 'Kløverup', 'Strandvang', 'Rugballe', 'Hedeby', 'Granly'],
    m: ['{o} BK', '{o} IF', '{o} Boldklub', '{o} GF', '{o} FC', '{o} IK', 'B 1909 {o}'] },
  NO: { o: ['Fjellvik', 'Bjørkli', 'Granås', 'Elvebakken', 'Lyngnes', 'Steinvik', 'Myrvoll', 'Furuheim', 'Havrevik', 'Bekkestad', 'Lundeby', 'Sjøvik', 'Ørnes', 'Kvernhaug', 'Tindeli', 'Brattøy', 'Skogheim', 'Vassbotn', 'Lia', 'Fosseby', 'Haugvik', 'Rypestad', 'Grønnli', 'Moholt', 'Ospeli', 'Strandvik'],
    m: ['{o} IL', '{o} FK', '{o} IF', '{o} SK', '{o} BK', 'IK {o}'] },
  DE: { o: ['Mühlental', 'Lindenhain', 'Tannbach', 'Steinhausen', 'Wiesenbach', 'Erlenbrück', 'Kornfeld', 'Bachingen', 'Fichtenau', 'Sonnberg', 'Ahornheim', 'Haselbrunn', 'Birkenwalde', 'Eschendorf', 'Rosental', 'Weidenhof', 'Grünhagen', 'Buchenstein', 'Kieselbach', 'Lerchenau', 'Mooshausen', 'Hofheim am Bach', 'Waldkirchen-Nord', 'Talheim', 'Brunnenfeld', 'Hirschau'],
    m: ['SV {o}', 'TSV {o}', 'FC {o}', 'SC {o}', 'VfB {o}', '{o} 09', 'SpVgg {o}', 'TuS {o}', '1. FC {o}', 'VfL {o}'] },
  NL: { o: ['Weidebroek', 'Molendijk', 'Beekhuizen', 'Lindeveen', 'Heidebos', 'Waterhoek', 'Zonnedorp', 'Eikenburg', 'Duinwijk', 'Kreekdal', 'Polderveld', 'Wilgenhorst', 'Klaverdam', 'Ganzerveen', 'Berkelhout', 'Rietkamp', 'Hazelaar', 'Brugwijk', 'Oosterbeek-Dal', 'Tulpendorp', 'Vlietland', 'Sterrebos', 'IJzerhoek', 'Kerkdijk', 'Meulenveld', 'Lindehof'],
    m: ['VV {o}', 'SV {o}', '{o} Boys', 'RKSV {o}', 'FC {o}', 'VV {o} \'28', 'SC {o}'] },
  FR: { o: ['Saint-Aubin-des-Bois', 'Bellerive', 'Montclair', 'Valfleuri', 'Roche-Haute', 'Les Saulaies', 'Beaumoulin', 'Villeneuve-sur-Lys', 'Champfleury', 'Bois-Joli', 'Pont-Laval', 'Mareuil-les-Prés', 'Fontbelle', 'Haute-Rive', 'Sainte-Colombe-du-Val', 'Clairbois', 'Saint-Fiacre-des-Champs', 'Vaucresson-le-Petit', 'Rochebrune', 'Les Tilleuls', 'Beauchamp-sur-Orge', 'Montvert', 'La Bruyère', 'Port-Lanne', 'Courbevale', 'Givry-la-Forêt'],
    m: ['AS {o}', 'FC {o}', 'US {o}', 'Stade {o}', 'Olympique {o}', 'SC {o}', 'ES {o}', 'Entente {o}'] },
  ES: { o: ['Molino', 'Valdeflores', 'Sierra Alta', 'Arroyo Claro', 'Fuentecilla', 'Robledal', 'Peñalinda', 'Campoalto', 'Riofrío del Llano', 'Villamora', 'Torrecampo', 'Olivares Altos', 'Cañada Verde', 'Puentelargo', 'San Lázaro del Monte', 'Montenegrillo', 'Las Encinas', 'Almendral', 'Navaserena', 'Pozoblanco Bajo', 'Valleluz', 'Castrillo', 'Llanoverde', 'Peñarroja', 'La Alameda', 'Solanilla'],
    m: ['CD {o}', 'Real {o}', 'Atlético {o}', 'UD {o}', 'CF {o}', 'SD {o}', 'Racing {o}', 'Deportivo {o}'] },
  IT: { o: ['Pietralta', 'Valfiorita', 'Montebosco', 'Rivalunga', 'Castelquieto', 'Borgofonte', 'Campolargo', 'Torremolina', 'Acquaviva Bassa', 'Colledoro', 'San Feliciano', 'Monterosello', 'Villafiore', 'Poggiolungo', 'Fontechiara', 'Roccaverde', 'Valdisole', 'Casalbruno', 'Pratolino Alto', 'Serravalle Nuova', 'Lagomoro', 'Castelfranco Basso', 'Olmeto', 'Belcastello', 'Sassorosso', 'Cerreto Piano'],
    m: ['AC {o}', 'US {o}', 'SS {o}', 'FC {o}', 'Virtus {o}', 'Pol. {o}', 'ASD {o}', 'Sporting {o}'] },
  PL: { o: ['Brzozówka', 'Dąbrowa Mała', 'Lipowiec', 'Zielony Gaj', 'Młynówka', 'Jodłowo', 'Sosnowo', 'Wierzbno', 'Kalinówka', 'Olszynka', 'Bukowiec Górny', 'Krzemienica', 'Jarzębina', 'Grabowo', 'Modrzewie', 'Łąkowo', 'Wrzosowo', 'Topolin', 'Leszczyny', 'Borówko', 'Kamionka Wielka', 'Jasieniec', 'Strumyk', 'Klonowa Wola', 'Sokolniki Nowe', 'Bieliny'],
    m: ['LKS {o}', 'KS {o}', 'Orzeł {o}', 'Sokół {o}', 'Iskra {o}', 'Grom {o}', 'Victoria {o}', 'Unia {o}'] },
  TR: { o: ['Çamlıtepe', 'Göldere', 'Kızılkaya', 'Akdere', 'Yeşilyurt', 'Karaağaç', 'Dereköy', 'Kayalıbağ', 'Sarıçiçek', 'Pınarlı', 'Kuşdere', 'Gümüşova', 'Çınarlı', 'Bademli', 'Ilıcaköy', 'Söğütlü', 'Taşbaşı', 'Kocapınar', 'Aydınlık', 'Narlıdere Yeni', 'Akçaova', 'Elmalıtepe', 'Karabayır', 'Ballıca', 'Değirmenbaşı', 'Zeytinova'],
    m: ['{o} Spor', '{o} Gençlik', '{o} Belediyespor', '{o} İdmanyurdu', '{o} SK', '{o} FK', '{o} Gücü'] },
  BR: { o: ['Vila Serrana', 'Riacho Fundo Velho', 'Pedra Clara', 'Campo Dourado', 'Lagoa Azul', 'Morro Alto', 'São Bento da Serra', 'Porto Manso', 'Cachoeira Linda', 'Santa Rita do Vale', 'Boa Vista Nova', 'Palmeiral', 'Rio Claro do Sul', 'Mangueiral', 'Serra Verde', 'Sítio Novo', 'Ipê Amarelo', 'Barra Mansa Velha', 'Coqueiral', 'Vale do Sol', 'Bela Aurora', 'Pau d\'Arco', 'Jacarandá', 'Lajeado Grande', 'Areia Branca do Norte', 'Brejo Alegre'],
    m: ['EC {o}', '{o} FC', 'Atlético {o}', 'União {o}', 'AA {o}', 'SE {o}', 'Sport {o}', 'Esporte {o}'] },
  EG: { o: ['النخيل|Al-Nakheel', 'الواحة|Al-Waha', 'الصفصاف|Al-Safsaf', 'الزيتون الجديد|New Zaytoun', 'الرمال|Al-Rimal', 'الجسر|Al-Jisr', 'النهر|Al-Nahr', 'البستان|Al-Bustan', 'الياسمين|Al-Yasmin', 'الفجر|Al-Fajr', 'السنابل|Al-Sanabel', 'الشروق|Al-Shorouk', 'الوادي الأخضر|Green Valley', 'المنارة|Al-Manara', 'الكروم|Al-Kuroum', 'التلال|Al-Tilal', 'الريحان|Al-Rayhan', 'النسيم|Al-Naseem', 'القمر|Al-Qamar', 'الساقية|Al-Saqia', 'الضفاف|Al-Difaf', 'اللوتس|Al-Lotus', 'الحدائق|Al-Hadaeq', 'الصخرة|Al-Sakhra', 'الربيع|Al-Rabie', 'الكثبان|Al-Kuthban'],
    m: ['نادي {o}|{o} SC', '{o} الرياضي|{o} Sporting', 'اتحاد {o}|Ittihad {o}', 'شباب {o}|Shabab {o}', 'نجوم {o}|{o} Stars'] },
  ID: { o: ['Sungai Biru', 'Bukit Kelapa', 'Danau Indah', 'Pantai Emas', 'Lembah Hijau', 'Kampung Melati', 'Tanjung Pasir', 'Gunung Sari Baru', 'Rawa Teduh', 'Kebun Mangga', 'Batu Putih', 'Teluk Damai', 'Air Mancur', 'Sawah Luas', 'Karang Indah', 'Pulau Kecil', 'Hutan Jati', 'Bambu Kuning', 'Ciherang Baru', 'Mekar Sari', 'Lereng Sejuk', 'Muara Tenang', 'Padi Emas', 'Kali Jernih', 'Tegal Asri', 'Watu Gede'],
    m: ['PS {o}', 'Persatuan {o}', '{o} FC', 'Putra {o}', 'Bina {o}', 'Garuda {o}'] },
  VN: { o: ['Lang Hoa', 'Suoi Mat', 'Doi Thong', 'Ho Sen', 'Bai Cat', 'Vuon Dua', 'Cau Tre', 'Rung Tram', 'Dong Xanh', 'Song Bac', 'Nui Ngoc', 'Ben Thuyen', 'Xom Moi', 'Thung Lung Gio', 'Dong Sen', 'Cau Vong', 'Bai Da', 'Vinh Xanh', 'Rung Thong', 'Dao Ngoc', 'Doi Che', 'Lang Gom', 'Ho Trang', 'Suoi Bac', 'Thon Dao', 'Ben Hoa'],
    m: ['FC {o}', 'CLB {o}', '{o} FC', '{o} United', 'Tre {o}'] },
};
// klubbnamnen som föreslås när en ny klubb startas (skarmar.js KLUBBNAMN): de orterna används inte för datorlagen
const UNDVIK = ['Ängsby', 'Engby', 'Engvik', 'Wiesental', 'De Weide', 'Les Prés', 'Praderas', 'Prato Verde', 'Campina', 'Polana', 'Çayırköy', 'Padang Hijau', 'Dong Co', 'المرج', 'Meadow'];

// landets språk (seriernas namn visas på landets språk när spelet går på det språket)
export const NAT_SPRAK = { SE: 'sv', EN: 'en', US: 'en', CA: 'en', DK: 'da', NO: 'nb', DE: 'de', NL: 'nl', FR: 'fr', ES: 'es', IT: 'it', PL: 'pl', TR: 'tr', BR: 'pt', EG: 'ar', ID: 'id', VN: 'vi' };
// seriernas namn per land, högst först (Pixelligan … Byserien)
export const SERIER = {
  SE: ['Pixelligan', 'Riksettan', 'Regionen', 'Distriktet', 'Byserien'],
  EN: ['Pixel League', 'National One', 'County League', 'District League', 'Village League'],
  US: ['Pixel League', 'National Division', 'State League', 'County League', 'Hometown League'],
  CA: ['Pixel League', 'National Division', 'Provincial League', 'District League', 'Village League'],
  DK: ['Pixel-ligaen', 'Rigsligaen', 'Regionsligaen', 'Distriktsligaen', 'Landsbyligaen'],
  NO: ['Pixel-ligaen', 'Riksligaen', 'Regionsligaen', 'Kretsligaen', 'Bygdeligaen'],
  DE: ['Pixel-Liga', 'Nationalliga', 'Regionalliga', 'Bezirksliga', 'Dorfliga'],
  NL: ['Pixel League', 'Nationale Divisie', 'Regiocompetitie', 'Districtscompetitie', 'Dorpscompetitie'],
  FR: ['Ligue Pixel', 'Division nationale', 'Ligue régionale', 'Ligue de district', 'Ligue du village'],
  ES: ['Liga Pixel', 'División Nacional', 'Liga Regional', 'Liga de Distrito', 'Liga del Pueblo'],
  IT: ['Lega Pixel', 'Serie Nazionale', 'Lega Regionale', 'Lega Distrettuale', 'Lega del Villaggio'],
  PL: ['Liga Pixel', 'Liga Krajowa', 'Liga Regionalna', 'Liga Okręgowa', 'Liga Wiejska'],
  TR: ['Pixel Ligi', 'Ulusal Lig', 'Bölgesel Lig', 'İlçe Ligi', 'Köy Ligi'],
  BR: ['Liga Pixel', 'Série Nacional', 'Liga Regional', 'Liga Distrital', 'Liga da Vila'],
  EG: ['دوري البكسل', 'الدوري الوطني', 'دوري الإقليم', 'دوري المنطقة', 'دوري القرية'],
  ID: ['Liga Pixel', 'Liga Nasional', 'Liga Regional', 'Liga Distrik', 'Liga Desa'],
  VN: ['Giải Pixel', 'Giải Quốc gia', 'Giải Khu vực', 'Giải Quận', 'Giải Làng'],
};
// serien d (0 = Pixelligan … 4 = Byserien) för klubbens land, om spelet går på landets språk; annars null (då används
// den översatta allmänna texten)
export function serieNamn(d, nat, lang) {
  if (!nat || !SERIER[nat] || NAT_SPRAK[nat] !== lang) return null;
  return SERIER[nat][d] ?? null;
}

// andel lag från hemlandet per serie (0 = Pixelligan … 4 = Byserien)
export const LAG_HEMMA = [0.5, 0.7, 0.85, 1, 1];
const EXPORT = { US: 2, CA: 1, BR: 5, FR: 4, ES: 4, DE: 4, NL: 3, EN: 4, IT: 4, TR: 3, PL: 2, DK: 2, SE: 2, NO: 2, EG: 2, ID: 1, VN: 1 };

// alla datorlagens namn för en ny klubb: `n` namn, lag i (0 …) spelar i serien floor(i / perDiv).
// r = slumptal (rng), home = klubbens land, lang = spelets språk (Egyptens lag skrivs med arabiska bokstäver bara på arabiska),
// skip = namn som inte får förekomma (klubbens eget).
export function lagNamn(r, home, n, perDiv, lang = 'en', skip = []) {
  const used = new Set(skip.map((s) => s.toLowerCase()));
  const queue = {};   // per land: orterna i slumpad ordning, så att samma ort inte kommer två gånger förrän alla använts
  const out = new Array(n), iDiv = {};
  // nerifrån: Byserien och Distriktet tar orterna först, så att samma ort bara kan komma igen högre upp (en annan klubb
  // från samma ort, med annat namn), och aldrig två gånger i samma serie
  for (let i = n - 1; i >= 0; i--) {
    const div = Math.min(4, Math.floor(i / perDiv));
    const nat = LAG[home] && r() < (LAG_HEMMA[div] ?? 1) ? home : utland(r, home);
    out[i] = ettNamn(r, nat, lang, used, queue, (iDiv[div] = iDiv[div] || new Set()));
  }
  return out;
}
function utland(r, home) {
  const pool = Object.keys(LAG).filter((n) => n !== home);
  let sum = 0; for (const n of pool) sum += EXPORT[n] || 1;
  let x = r() * sum;
  for (const n of pool) { x -= EXPORT[n] || 1; if (x <= 0) return n; }
  return pool[pool.length - 1];
}
function ettNamn(r, nat, lang, used, queue, iSerien) {
  const L = LAG[nat] || LAG.EN, ar = nat === 'EG' && lang === 'ar';
  const txt = (v) => (v.includes('|') ? v.split('|')[ar ? 0 : 1] : v);
  for (let tries = 0; tries < 200; tries++) {
    let q = queue[nat];
    if (!q || !q.length) {
      q = queue[nat] = L.o.map((o) => txt(o)).filter((o) => !UNDVIK.some((u) => o.includes(u)));
      for (let i = q.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [q[i], q[j]] = [q[j], q[i]]; }
    }
    const o = q.pop(), m = txt(L.m[Math.floor(r() * L.m.length)]);
    const name = m.replace('{o}', o);
    if (iSerien.has(o) && tries < 150) continue;
    if (!used.has(name.toLowerCase())) { used.add(name.toLowerCase()); iSerien.add(o); return name; }
  }
  return 'FC ' + (used.size + 1);
}
