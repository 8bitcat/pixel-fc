# Överlämning – Pixel FC: Soccer Club Tycoon (2026-12-20)

## Läget nu
- **1.0 bygge 1 ligger hos App Review** (inskick e43ebb18) med alla sju köp, AFTER_APPROVAL. Väntar på Apple.
- **TestFlight:** bygge 1 är VALID och står som IN_BETA_TESTING. Carl har det INSTALLED (kollat 20 dec med `asc-testflight.mjs`).
- **Självuppdateringen 0.2.3 är ute** (commit 7b2e1f4, 20 dec): fliken Matchanalys i rapporten, resultatet i övre vänstra hörnet, kameran visar hela målet vid skott och mål, en ram per mål och avspark först när alla är hemma. version.json på Pages visar 0.2.3 och kontrollsumman stämmer (7a8322cb…).
- Inga jobb pågår: ingen byggkö, inget på grafikkortet, ingen vakt, loop eller bakgrundsskal i sessionen.

## Klart
- **Spelet:** matcher live på planen, arena och byggnader, träning, värvning, 5 serier, cup, landslag, 17 länder med namn och flaggor, guide, köp och 15 språk. Grafiken är ritad i kod i Drömgården-stilen.
- **Självuppdateringar:**
  - 0.1.1: fotbollsljud.
  - 0.2.0: länder och flaggor, landslaget, fel plats, spelarkort, egen dräkt och märken, träningsresultat, seriestegen, bollmynt.
  - 0.2.1: träningsslinga på klubbskärmen.
  - 0.2.2: dribblingar med gul ring, tacklingsval, frisparkar med mur och skott, straffar, gula och röda kort med utvisning och avstängning (även efter fem gula), skador med automatiskt byte, domare på planen, fler inkast i lägre serier. Publiken och effekterna är riktiga CC0-inspelningar från freesound (Feyenoord och Cambuur), se CREDITS.md.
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
   - Ta gärna nya skärmbilder med matchens nya händelser (kort, mur, dribbling).
2. **Gör om D:-mappen till en länk till NVMe-disken** när inget fönster har den öppen.
   - D:-mappen innehåller bara en gammal IDE.md, och repot ligger på C:.
   - Ta bort D:-mappen och kör `cmd /c mklink /J D:\GamesProjects\fotboll-manager-tycoon-i-pixelgardens-sp C:\GamesProjects\fotboll-manager-tycoon-i-pixelgardens-sp`.
3. Nästa självuppdatering måste vara **0.2.4** eller högre (`node tools/slapp.mjs 0.2.4 "…"`, pusha med 8bitcat-token). Prova matchvyn med `node tools/match-kamera.mjs [--sprak=ar]`.

## Öppna frågor
- Balansen sent i spelet: kassan växer sig mycket stor efter flera säsonger (975 000 efter säsong 6 i `sasong-prov`). Spelet behöver fler saker att lägga pengar på, eller dyrare byggnader. Inte bråttom.
- Lagnamnen är engelska fantasinamn i alla länder. Lagnamn per land är en möjlig utbyggnad.
- «Ooh» och träningsslingan kommer från Stable Audio. Allt annat i matchen är inspelat. Vill Carl ha bara inspelat ljud kan «ooh» bytas mot freesound 870651 (CC0, redan hämtat till `ljudbibliotek/ra/freesound/fotboll/`).

## Bevis
- **BESLUT.md:** alla val med datum, även kalibreringen av kort och frisparkar mot riktig statistik.
- **CREDITS.md:** ljudkällorna. Fullständig lista: `C:\GamesProjects\ljudbibliotek\ra\freesound\fotboll\kallor.json`.
- **Prov 20 dec:**
  - `node tools/prov.mjs --sprak=sv|en|de|ar`: inga konsolfel, guiden klar.
  - `node tools/ljud-prov.mjs`: 30 av 30 filer avkodade.
  - `node tools/match-prov.mjs 150` per match vid normala tacklingar: 3,4 gula, 0,15 röda, 12,5 frisparkar, 0,25 straffar, 5,5 inkast, 2,37 mål. Samma frö ger samma match.
  - `node tools/sasong-prov.mjs`: 6 säsonger utan fel.
  - `node tools/match-bilder.mjs`: bilder av kort, straff, mur, dribbling, inkast och utvisning i `shots/match/`.
- **Skärmbilder:** `shots/prov*/`. Mappen `shots/` ignoreras av git.
- **Pages:** https://8bitcat.github.io/pixel-fc/version.json visar 0.2.2.
