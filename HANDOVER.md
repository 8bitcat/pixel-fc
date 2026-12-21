# Överlämning – Pixel FC: Soccer Club Tycoon (2026-12-21)

## Läget nu
- **1.0 bygge 1 ligger hos App Review** (inskick e43ebb18) med alla sju köp, AFTER_APPROVAL. Den stod som WAITING_FOR_REVIEW den 20 dec. Väntar på Apple.
- **TestFlight:** bygge 1 är VALID och står som IN_BETA_TESTING. Carl har det INSTALLED (kollat 20 dec med `asc-testflight.mjs`).
- **Självuppdateringen 0.2.3 är ute** (commit 7b2e1f4, släppt 20 dec). version.json på Pages visar 0.2.3, och kontrollsumman stämmer (7a8322cb…).
- Inga jobb pågår: ingen byggkö, inget på grafikkortet, ingen vakt, loop eller bakgrundsskal i sessionen.

## Klart
- **Spelet:** matcher live på planen, arena och byggnader, träning, värvning, 5 serier, cup, landslag, 17 länder med namn och flaggor, guide, köp och 15 språk. Grafiken är ritad i kod i Drömgården-stilen.
- **Självuppdateringar:**
  - 0.1.1: fotbollsljud.
  - 0.2.0: länder och flaggor, landslaget, fel plats, spelarkort, egen dräkt och märken, träningsresultat, seriestegen och bollmynt.
  - 0.2.1: träningsslinga på klubbskärmen.
  - 0.2.2: dribblingar med gul ring, tacklingsval, frisparkar med mur och skott, straffar, gula och röda kort med avstängning, skador med automatiskt byte, domare på planen och fler inkast i lägre serier. Arenapubliken och effekterna är riktiga CC0-inspelningar (CREDITS.md).
  - 0.2.3:
    - Fliken Matchanalys i rapporten: lyckade passningar, tacklingar, finter och skott per lag och spelare.
    - Resultatet i en liten ruta i övre vänstra hörnet och kommentaren ovanför knapparna.
    - Kameran ställer hela målet mitt i bild vid skott och mål.
    - En ram per mål, där det förut syntes två ribbor.
    - Avsparken väntar tills alla är på egen planhalva. Förut stod 6 spelare fel.
- **App Store Connect:**
  - Apple ID 6849587113, bundle io.eightbitcat.pixelfc.
  - Texter på 15 språk, gratis, alla länder utom Kina, åldersgräns 4+, App Privacy och DSA ifyllda.
  - 7 köp på 15 språk.
  - Skärmbilder på en-US och sv.
- Repot 8bitcat/pixel-fc är publikt med Pages. Pushservern pixelfc.8bitcat.io svarar.

## Väntar på
- **Apple:** granskningen av 1.0. Godkänns den släpps den av sig själv, så inget mer behövs.
- **Om Apple avslår:** läs avslaget och rätta. Vid «Guideline 2.1 Information Needed», spela in en granskningsfilm från TestFlight-bygget.

## Nästa steg (när du väcks)
1. **När 1.0 är godkänd eller släppt:** ladda upp skärmbilderna för de övriga 13 språken.
   - De ligger klara i `store/skarmbilder/<locale>/`. Kommando: `node tools/asc-app.mjs bilder`.
   - Uppladdningen görs mot nästa version (1.0.1 eller 1.1), eftersom 1.0 är låst.
   - Ger Apple 429 (anropsspärr, nyckeln delas av alla appar): vänta och kör igen.
   - Ta helst nya skärmbilder som visar matchens nya läge: resultatet i hörnet, kort, mur, matchanalysen.
2. **Gör om D:-mappen till en länk till NVMe-disken** när inget VS Code-fönster har den öppen.
   - D:-mappen innehåller bara en gammal IDE.md, och repot ligger på C:.
   - Ta bort D:-mappen och kör `cmd /c mklink /J D:\GamesProjects\fotboll-manager-tycoon-i-pixelgardens-sp C:\GamesProjects\fotboll-manager-tycoon-i-pixelgardens-sp`.
   - Öppna sedan alltid C:-mappen i VS Code.
3. Nästa självuppdatering måste vara **0.2.4** eller högre (`node tools/slapp.mjs 0.2.4 "…"`, pusha med 8bitcat-token).

## Öppna frågor
- **Balansen sent i spelet:** kassan växer sig mycket stor efter flera säsonger (cirka 640 000–975 000 efter säsong 6 i `sasong-prov`). Spelet behöver fler saker att lägga pengar på, eller dyrare byggnader. Inte bråttom.
- **Lagnamnen** är engelska fantasinamn i alla länder. Lagnamn per land är en möjlig utbyggnad.
- **Ljudet:** «ooh» och träningsslingan kommer från Stable Audio, allt annat i matchen är inspelat. Vill Carl ha bara inspelat ljud kan «ooh» bytas mot freesound 870651 (CC0, redan hämtat till `ljudbibliotek/ra/freesound/fotboll/`).
- **Tacklingarna** visas i analysen som 18 % lyckade, eftersom varje närkamp inom 2,1 m räknas som ett försök. Tycker Carl att siffran ser konstig ut kan bara de riktiga tacklingsförsöken räknas. Motorn behöver inte ändras.

## Bevis
- **BESLUT.md:** alla val med datum, även kalibreringen mot riktig statistik och mätningarna av avsparken.
- **CREDITS.md:** ljudkällorna. Fullständig lista: `C:\GamesProjects\ljudbibliotek\ra\freesound\fotboll\kallor.json`.
- **Prov 20 dec (0.2.3):**
  - `node tools/prov.mjs --sprak=sv|en|de|ar`: inga konsolfel, guiden klar.
  - `node tools/ljud-prov.mjs`: 30 av 30 filer avkodade.
  - `node tools/match-prov.mjs 150`, per match vid normala tacklingar:
    - 3,5 gula, 0,15 röda, 12,9 frisparkar, 5,7 inkast och 2,15 mål.
    - Per lag lyckas 83 % av passningarna, 55 % av finterna och 58 % av skotten går på mål.
    - Avsparken: 0 spelare på fel planhalva av 472 avsparkar, väntan median 5,8 s.
    - Samma frö ger samma match.
  - `node tools/sasong-prov.mjs`: 6 säsonger utan fel.
  - `node tools/match-kamera.mjs [--sprak=ar]`: bilder av skott, mål, avsparkar och rapportens båda flikar i `shots/kamera/` och `shots/kamera-ar/`.
  - `node tools/match-bilder.mjs`: bilder av kort, straff, mur, dribbling, inkast och utvisning i `shots/match/`.
- **Skärmbilder:** `shots/`, som git ignorerar.
- **Pages:** https://8bitcat.github.io/pixel-fc/version.json visar 0.2.3.
