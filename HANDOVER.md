# Överlämning – Pixel FC: Soccer Club Tycoon (2026-12-22)

Skriven när tornet stängde fönstret 22 dec kl. 15:37. Inget arbete pågår, och ingen vakt eller loop körs.

Repot ligger på **C:\GamesProjects\fotboll-manager-tycoon-i-pixelgardens-sp** (branch main, pushat till 8bitcat/pixel-fc).
D:-mappen med samma namn är ingen länk och har bara en gammal IDE.md. Öppna alltid C:-mappen.

## Balansrundan 23 dec (grenen `balans`, inte släppt)
- Allt är mätt och provat, se BESLUT.md. Nästa version är **0.4.0**, från main.
- **Släppet väntar på `js/game/namn.js`.** Windows Defender har satt filen i karantän. Den finns oskadd i git, men måste tillåtas i Windows-säkerhet innan paketet kan byggas.
- Mätt och provat med en påhittad namnlista. Kör om `tools/prov.mjs` (sv och ar) och `node krav.mjs pixelfc` med den riktiga filen före släppet.

## LÄGET 23 dec 2026 – läs detta först, det gäller före texten nedanför
- **1.2 bygge 3 ligger hos App Review**, inskick **f842b10a**, AFTER_APPROVAL, skickad 23 dec. Ny grafik, ny appikon, 180 nya butiksbilder på 15 språk.
- **SLÄPP INGEN SJÄLVUPPDATERING medan 1.2 granskas**, koppla inte om bygget och dra inte tillbaka inskicket. Nya ändringar byggs som 1.2 bygge 4 till TestFlight.
- **1.1 är godkänd och ute.** Alla 11 köp är APPROVED (rapportens p8 och p9 är därmed klara).
- **Självuppdateringen 0.4.0 är ute** (ny grafik + balansrundan). «I BALANS», mätt 23 dec 19:39 UTC.
- **TestFlight:** 1.2 (3) står som IN_BETA_TESTING, Carl är INSTALLED.
- **Omritningen är klar.** Före och efter: https://kingensdator.taildec823.ts.net/rapport/fotboll-manager-tycoon-i-pixelgardens-sp-omritning/
- **PPO-testet** i docs/p3-butikssidan.md är inte startat. Butiksbilderna byttes i 1.2 (23 dec), så jämför siffrorna före och efter det datumet.
- **Inte bekräftat:** inget riktigt köp är sett i TestFlight. Alla 11 köp är provade i webbläsaren med låtsasbutik (`tools/kop-prov.mjs`, `--bara=gamla` för de sju från 1.0).
- **Likhetskollen** kördes senast 21 dec (1–7 %), inte om för 1.2.
- **Före varje inskick:** `node tools/asc-app.mjs bildkoll`. `koll` räknar bara bilderna. 23 dec hade en bild fastnat i UPLOAD_COMPLETE trots att `koll` såg rätt ut.
- `js/game/namn.js` spärrades av Windows Defender 23 dec och är nu tillåten av Carl. Spärras den igen: stanna och säg till Carl, och kör aldrig `git add -A`.
- **Verktyg:** `tools/omritning-bilder.mjs` (KOR=…, PP_PORT, VW, VH, SPRAK), `tools/art-bilder.mjs`, `tools/ark.py`, `tools/femman.py` (kör en gång på originaltypsnittet).

## Läget 22 dec (äldre, delvis passerat)
- **1.0 är ute** (READY_FOR_SALE).
- **1.1 bygge 2 ligger hos App Review**, inskick **059a5f57**, AFTER_APPROVAL, skickad 22 dec. De fyra nya köpen ingår i samma inskick:
  klubbpass 6850408226 ($4.99, consumable), drakter 6850408396 ($1.99), bollar 6850408568 ($0.99) och arenor 6850408655 ($1.99).
- **TestFlight:** bygge 2 är VALID och står som IN_BETA_TESTING. Carl är INSTALLED (kollat 21 dec).
- **Självuppdateringen 0.3.0 är ute** (version.json på Pages). Ingen självuppdatering får släppas medan 1.1 ligger hos Apple.
- **Servern pixelfc.8bitcat.io** har version 41fd81af (21 dec). Den innehåller namnskyddet och datorlagen. Den gamla appen fungerar mot den.
- **Inga jobb pågår:** ingen byggkö, inget på grafikkortet, ingen vakt och inget bakgrundsskal. Den lokala wrangler-servern är stoppad.

## Klart
- **Apprapporten** (tornet: https://kingensdator.taildec823.ts.net/rapport/pixel-fc/) står på 55 av 58 klara.
  - p3, p8 och p9 står som «väntar» på Apple.
  - p10 hoppas över. p7 är klar i spelet, men kassornas texter i App Store är inte bytta (se Öppna frågor).
- **Kompisar (s10–s12):** vänmatch med kod, lagkortet och kompisligan, där servern spelar en omgång om dagen kl. 18.
- **Datorlag (Carl 21 dec):** ligan fylls upp till 8 klubbar med datorlag när den startar, och den kan startas av en spelare ensam.
  - Den som går med i en pågående liga väljer ett datorlag och tar över dess plats, poäng och matcher.
  - Den som lämnar en pågående liga blir ett datorlag.
- **Namnskydd (App Store 1.2):**
  - Filtret `fultNamn` i js/game/kompis.js kontrolleras på servern.
  - «⚑ Anmäl eller blockera» finns vid varje väns klubb, i vänmatchen och i ligan.
  - Ett namn döljs för alla efter 2 anmälningar.
  - En blockerad klubb kan inte skicka notiser eller vänmatcher.
  - Anmälningarna läses med `POST /test/rapporter {nyckel}` (TEST_NYCKEL i server/.dev.vars).
- **Testklubb för granskaren:** PQ6YXG «App Review FC» på prod-servern. Nyckeln finns i scratchpad, men den behövs inte.
- **1.1 i App Store Connect:**
  - Nyheter på 15 språk och nya granskningsnoter (3 789 tecken, punkt 3 om kompisarna och skyddet).
  - Åldersfrågan om användarinnehåll är ja, och gränsen är fortfarande 4+.
  - Skärmbilder på alla 15 språk för iPhone 6,9" och iPad 13".

- **Matchgenomgången (Carl 22 dec):**
  - `node tools/fasta-prov.mjs 100` fryser 100 hela matcher i ögonblicket före varje fast situation och mäter spelarnas lägen mot reglerna. Det blev 2 665 situationer, och utdatan ligger i `shots/fasta/matning.json`.
  - Fynden finns på sidan https://claude.ai/artifact/GXG63osWZjubFrqfxS4yvJ:
    - straff: 19 av 20 fel (spelare i straffbågen);
    - inspark: 48 % fel (motståndare kvar i straffområdet);
    - frispark: 64 % fel, nästan bara utan mur (motståndare närmare än 9,15 m);
    - avspark: 34 % fel (motståndare i mittcirkeln);
    - muren, hörnorna och inkasten är rätt;
    - 33 av 904 mål kommer utan skott på mål, när målvaktens tipp «till hörna» rullar in i eget mål;
    - hörnor blir det bara 0,2 per match.
  - Ingen kod i spelet är ändrad. Carl har fått frågan om rättningarna ska byggas, men har inte svarat.

## Väntar på
- **Apple:** granskningen av 1.1 och de fyra köpen. Godkänns den släpps den av sig själv.
- **Carl:** om matchrättningarna ska byggas (se punkt 5 nedan).

## Nästa steg (när du väcks)
1. **Om 1.1 avslås:** läs avslaget, rätta och skicka in igen med `node tools/asc-app.mjs skicka`. Läs D:\GamesProjects\APPLE-FEL.md först.
   - Vid 1.2: skyddet är beskrivet i noterna (docs/APPSTORE.md, Notes punkt 3).
   - Vid 2.1 och köpen: köpen syns i Butiken, och klubbpasset syns också överst i Mål.
2. **När 1.1 är godkänd:**
   - Släpp självuppdateringen **0.4.0** med `node tools/slapp.mjs 0.4.0 "Kompisligan med datorlag"` och pusha med 8bitcat-token, se BESLUT.md. Den ger 1.0-spelarna datorlagen och namnskyddet, och köpraderna slutar visa «Kommer snart».
   - Bocka sedan av p8 och p9: `node D:/GamesProjects/kontrolltorn/app/tools/framsteg.mjs --rapport pixel-fc --klar p8,p9`.
   - Skicka en klart-notis.
3. **p3, när 1.1 är ute:**
   - In-App Event «Kompisligan är här» (8 jan–7 feb 2027, synligt från 1 jan) och PPO-testet A = match först, B = klubb först. Planen står i docs/p3-butikssidan.md.
   - Bilderna till evenemangskortet (1920×1080 och 1080×1920) är inte gjorda än. Använd inte «World Cup» i texterna (FIFA).
   - Bocka sedan av p3 och skicka en klart-notis.
4. **p7, kassornas texter:**
   - Apple svarar 409 UNMODIFIABLE på godkända köp. Försök med en ny inAppPurchaseVersion (`asc-iap.mjs beskriv docs/…json` efter att en version har skapats) i nästa appversion.
   - Annars får texterna stå kvar. Butiken visar redan rätt belopp.
5. **Matchrättningarna, när Carl säger ja:**
   - Rättningarna:
     - straff: alla utanför straffområdet och straffbågen, bakom bollen, och skottet väntar tills de står där;
     - inspark: motståndarna lämnar straffområdet först;
     - avspark: motståndarna utanför mittcirkeln;
     - frispark utan mur: 9,15 m, eller en snabb frispark;
     - målvaktens tipp ska gå utanför stolpen;
     - fler hörnor (3–5 per match).
   - Kontrollera med `node tools/fasta-prov.mjs 100` och `node tools/match-prov.mjs 3`.
   - Motorn används också på servern när kompisligans matcher spelas upp. Därför måste ändringen släppas på servern (`bash tools/server-deploy.sh`) och som självuppdatering samtidigt, efter att 1.1 är godkänd.
   - Gamla ligamatcher spelas annars upp annorlunda. Alternativet är att märka motorn med en version.
6. **Gör om D:-mappen till en länk** när inget fönster har den öppen. Ta först bort D:-mappen och kör sedan:
   `cmd /c mklink /J D:\GamesProjects\fotboll-manager-tycoon-i-pixelgardens-sp C:\GamesProjects\fotboll-manager-tycoon-i-pixelgardens-sp`

## Öppna frågor
- Ska matchrättningarna byggas (punkt 5)? Carl har inte svarat.
- Kassornas texter i App Store (p7), se punkt 4.
- Spelet heter «Världscupen» inne i spelet. Det namnet ska inte användas i App Store-texter eller evenemang.

## Bevis
- **BESLUT.md:** alla val med datum, även namnskyddet, datorlagen och inskicket av 1.1.
- **Prov 21 dec:**
  - `node tools/kompis-prov.mjs` och `node tools/kompis-prov.mjs --sprak=ar` (kräver `cd server && npx wrangler dev --port 8991`): 21 av 21 kontroller ✓ och inga konsolfel. Kontrollerna gäller datorlagen, att ta över ett lag, Anmäl, Blockera, namnfiltret och att lämna en pågående liga.
  - `node tools/prov.mjs` (sv och ar): inga konsolfel.
  - `node tools/match-prov.mjs 3`: samma frö ger samma match.
  - `node tools/i18n-lista.mjs`: 958 av 958 texter på alla 13 språken.
  - Likhetskollen: 1–7 % mot cafe-tycoon, burger-tycoon, heroes-tycoon och dromgarden-app.
- **Skärmbilder:** `shots/kompis/` (C-1 till C-5 visar datorlagen och Anmäl). Git ignorerar mappen.
- **Commits:** 4c807ac (namnskydd och datorlag), 4d41536 (texterna till 1.1) commiten som loggar inskicket och 3f00ee0 (fasta-prov, matchgenomgången).
