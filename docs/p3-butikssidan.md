# p3 – App Store-sidan: skärmbilder, In-App Event och PPO-test

Förslag p3 i apprapporten (Försäljning): matchen live som första bild, ett test med två olika första bilder och ett
gratis evenemang i App Store. Inget här är uppladdat. Allt laddas upp i App Store Connect när version 1.1 skapas.
Inga Apple Ads.

## 1. Skärmbilderna (0.3.0)

`node tools/storebilder.mjs` → `store/skarmbilder/<locale>/iphone-1…6.png` (1320×2868) och `ipad-1…6.png` (2064×2752),
15 locales. Klubben spelas fram med spelets egen simulering i landet för varje språk (lagnamn, serier och spelarnamn
stämmer med språket) tills den ligger i Pixelligan med arenan på nivå 8+ och har gått vidare i Världscupen. Inga
rubriker eller texter ovanpå bilderna: de visar spelet precis som på telefonen (APPLE-FEL 2.3.3: appen i bruk,
aldrig startskärmen).

| # | Bild | Vad den visar |
|---|------|---------------|
| 1 | Matchen live | Hemmamatch i Pixelligan: klubbens mål, konfetti, full läktare och storbildsskärm, laget jublar |
| 2 | Klubbskärmen | Arenan utbyggd (nivå 10), VIP-loge, storbildsskärm, museum, spelarhotell, pokalskåpet |
| 3 | Avgörande ögonblick | Straff: panelen med målet, siktet i övre högra hörnet |
| 4 | Kompisligan | Tabellen och omgångarna i en kompisliga med sex klubbar (serversvaren låtsas lokalt) |
| 5 | Transfermarknaden | En toppklubb lägger bud på lagets bästa spelare: pris, styrkan före/efter, Neka/Be om mer/Sälj |
| 6 | Världscupen | Lottningen efter vunnen kvartsfinal, semifinalen väntar |

## 2. In-App Event: «Kompisligan är här»

Kompisligan kom med 0.3.0 och är den största nyheten. Evenemanget läggs upp i App Store Connect samtidigt som 1.1
släpps, så att nyheten och den nya versionen syns tillsammans i sökningen, på produktsidan och under Today/Games.

- **Typ (badge):** Major Update. Kompisligan är en ny funktion som alltid finns kvar, och då är Major Update den
  enda typen som passar. Challenge, Competition och Live Event kräver att något i spelet bara pågår under
  evenemanget.
- **Syfte:** Attract new users och Bring back lapsed users (de som spelat 1.0 får ett skäl att öppna igen).
- **Tidsfönster:** start samma dag som 1.1 är ute (förslag: fredag 8 januari 2027 kl. 00.00 lokal tid) och slut
  31 dagar senare (7 februari 2027, Apples längsta tid). Synlig före start: 7 dagar (från 1 januari 2027).
- **Länder:** alla där appen säljs (174, inte Kina).
- **Djuplänk:** ingen (spelet öppnar klubbskärmen; knappen Kompisar syns där).
- **Bilder som behövs (inte gjorda än):** eventkort 1920×1080 (16:9) och detaljbild 1080×1920 (9:16). Förslag:
  skärmbild 4 (kompisligan) och 1 (matchen) inklippta i spelets pixelram, utan priser eller text om priser.
  De kan tas med `tools/storebilder.mjs` i en egen storlek när evenemanget skapas.
- **Regler som texterna följer:** inga priser, inget «gratis» (laddningen är gratis men köp finns), inget «bäst»
  eller «nr 1», inga versaler för att skrika, inga emojier, inget appnamn i evenemangets namn, inga andra spel eller
  varumärken, och bara det som verkligen finns i spelet (2–10 klubbar, en omgång varje kväll kl. 18, kod för att gå
  med). Namn ≤ 30, kort beskrivning ≤ 50, lång beskrivning ≤ 120 tecken (antalet står inom parentes).

| Locale | Namn (≤ 30) | Kort beskrivning (≤ 50) | Lång beskrivning (≤ 120) |
|---|---|---|---|
| en-US | The Friends league is here (26) | Start a league with friends and play every day (46) | Create a league for 2–10 clubs with a code, invite your friends and follow the table as a round is played every evening. (120) |
| sv | Kompisligan är här (18) | Starta en liga med vännerna, spela varje dag (44) | Skapa en liga för 2–10 klubbar med en kod, bjud in vännerna och följ tabellen när en omgång spelas varje kväll. (111) |
| da | Venneligaen er her (18) | Start en liga med vennerne, spil hver dag (41) | Opret en liga for 2–10 klubber med en kode, inviter vennerne og følg tabellen, når en runde spilles hver aften. (111) |
| de-DE | Die Freundesliga ist da (23) | Gründe eine Liga mit Freunden, jeden Tag (40) | Erstelle mit einem Code eine Liga für 2–10 Vereine, lade Freunde ein und verfolge die Tabelle: jeden Abend eine Runde. (118) |
| es-ES | Llega la Liga de amigos (23) | Crea una liga con amigos y juega cada día (41) | Crea con un código una liga de 2 a 10 clubes, invita a tus amigos y sigue la tabla: cada noche se juega una jornada. (116) |
| fr-FR | La Ligue entre amis arrive (26) | Créez une ligue entre amis, un match par jour (45) | Créez avec un code une ligue de 2 à 10 clubs, invitez vos amis et suivez le classement : une journée chaque soir. (113) |
| id | Liga teman telah hadir (22) | Buat liga bersama teman, main setiap hari (41) | Buat liga untuk 2–10 klub dengan kode, undang teman, dan ikuti klasemen saat satu babak dimainkan setiap malam. (111) |
| it | Arriva la Lega tra amici (24) | Crea una lega con gli amici e gioca ogni giorno (47) | Crea con un codice una lega da 2 a 10 club, invita gli amici e segui la classifica: ogni sera si gioca una giornata. (116) |
| no | Venneligaen er her (18) | Start en liga med vennene, spill hver dag (41) | Lag en liga for 2–10 klubber med en kode, inviter vennene og følg tabellen når en runde spilles hver kveld. (107) |
| nl-NL | De Vriendencompetitie is er (27) | Start een competitie met vrienden, elke dag (43) | Maak met een code een competitie voor 2–10 clubs, nodig vrienden uit en volg de stand: elke avond een speelronde. (113) |
| pl | Liga znajomych już jest (23) | Załóż ligę ze znajomymi i graj codziennie (41) | Załóż kodem ligę dla 2–10 klubów, zaproś znajomych i śledź tabelę: co wieczór rozgrywana jest kolejka. (102) |
| pt-BR | Chegou a Liga de amigos (23) | Crie uma liga com amigos e jogue todo dia (41) | Crie com um código uma liga de 2 a 10 clubes, convide os amigos e siga a tabela: uma rodada é jogada toda noite. (112) |
| tr | Arkadaş ligi geldi (18) | Arkadaşlarınla lig kur, her gün oyna (36) | Bir kodla 2–10 kulüplük bir lig kur, arkadaşlarını davet et ve her akşam oynanan haftayla puan durumunu izle. (109) |
| vi | Giải bạn bè đã có mặt (21) | Lập giải cùng bạn bè, thi đấu mỗi ngày (38) | Tạo giải cho 2–10 câu lạc bộ bằng một mã, mời bạn bè và theo dõi bảng xếp hạng khi mỗi tối có một vòng đấu. (107) |
| ar-SA | دوري الأصدقاء وصل (17) | أنشئ دوريًا مع أصدقائك والعب كل يوم (35) | أنشئ برمز دوريًا من 2 إلى 10 أندية، وادعُ أصدقاءك، وتابع الترتيب مع جولة جديدة كل مساء. (87) |

Namnen på ligan följer spelets egna ord på varje språk (i18n: «Friends league»).

### Nästa evenemang: «Världscupen väntar» (bara idé)

| Locale | Namn | Kort | Lång |
|---|---|---|---|
| en-US | The World Cup awaits (20) | Finish top 2 in the Pixel League to qualify (43) | Eight top clubs, three knockout rounds and one golden trophy. Climb to the Pixel League and bring the World Cup home. (117) |
| sv | Världscupen väntar (18) | Sluta topp 2 i Pixelligan för att kvala in (42) | Åtta toppklubbar, tre utslagsrundor och en gyllene pokal. Klättra till Pixelligan och ta hem Världscupen. (105) |

Två förbehåll innan det används:
- Världscupen finns hela tiden i spelet. Ett evenemang som inte är en ny version måste ha något som bara pågår under
  evenemanget, annars avslår Apple det. Ett månatligt evenemang (rapportens «Bycupen») kräver därför först en cup i
  spelet med start- och slutdatum. Till dess passar bara Major Update vid nya versioner.
- «World Cup» är ett ord som FIFA bevakar. I spelet är det en påhittad cup, men i App Store-text är risken för en
  varumärkesfråga (5.2) större. Säkrare namn i butiken: «Pixel World Trophy» / «Pixelpokalen».

## 3. PPO-test (Product Page Optimization): första bilden

Testet körs på 1.1:s produktsida när de nya skärmbilderna är uppladdade. Bara skärmbildernas ordning ändras, så
inga nya filer behövs.

- **A (originalet):** matchen live först: iphone-1, 2, 3, 4, 5, 6 (och ipad i samma ordning).
- **B (behandling):** klubbskärmen först: iphone-2, 1, 3, 4, 5, 6.
- Valfritt **C:** avgörande ögonblick först: iphone-3, 1, 2, 4, 5, 6. Med tre varianter delas den lilla trafiken på
  fler, så C tas bara med om sidan har minst cirka 1 000 visningar i veckan (tumregel).
- **Trafik:** 50 % A, 50 % B. **Språk:** alla 15 (testet räknas samman, och fler språk ger snabbare svar).
- **Tid:** tills App Store Connect visar minst 90 % säkerhet, högst 90 dagar. Med dagens visningar tar det troligen
  4–8 veckor.
- **Mäts:** konverteringen (förstagångsnedladdningar per visning av produktsidan) i App Store Connect → Product Page
  Optimization. Vinnaren blir originalet för nästa version.
- B skickas till granskning som en behandling (Apple granskar behandlingens bilder innan testet kan starta).
