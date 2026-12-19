# Överlämning – Pixel FC: Soccer Club Tycoon (2026-12-19 kväll)

## Läget nu
- **1.0 bygge 1 är inskickad till App Review** (inskick e43ebb18) med alla sju köp, AFTER_APPROVAL. Väntar på Apple.
- **TestFlight:** bygget är VALID och står som IN_BETA_TESTING. Carl har det INSTALLED.
- **Självuppdatering 0.1.1** (commit a6b6583) är ute på GitHub Pages med fotbollsljuden. Kontrollsumman är verifierad.
- **Självuppdatering 0.2.0** (commit 75a64e3, Carls önskemål 19 dec kväll) är ute: 17 länder med namn och flaggor, landslaget kallar, avdrag och varning för fel plats, spelarkort med namnbyte, egen dräkt och 144 märken, träningsresultat, seriesystemet som stege, mätare till utvilat, bollmynt. Se BESLUT.md.
- **Självuppdatering 0.2.1** gav klubbskärmen en träningsslinga som bakgrundsljud. **0.2.2** (commit 949cfe0, 20 dec) gav matchen dribblingar med gul ring, tacklingsval, frisparkar med mur och skott, straffar, gula och röda kort (utvisning, avstängning), skador med automatiskt byte, domare på planen och fler inkast i lägre serier. Publiken och effekterna är riktiga CC0-inspelningar (CREDITS.md). Provverktyget för matchbilder: `node tools/match-bilder.mjs`.
- Inga jobb pågår: ingen byggkö, inget på grafikkortet, ingen vakt eller loop i den här sessionen.

## Klart
- Spelet: matcher live på planen, arena och byggnader, träning, värvning, 5 serier, cup, guide, köp och 15 språk. Grafiken är ritad i kod i Drömgården-stilen.
- App Store Connect:
  - Apple ID 6849587113, bundle io.eightbitcat.pixelfc.
  - Texter på 15 språk, gratis, 174 länder (alla utom Kina), åldersgräns 4+, App Privacy, DSA.
  - 7 köp med 15 språk.
  - Skärmbilder på en-US och sv.
- Repot 8bitcat/pixel-fc är publikt med Pages. Pushservern pixelfc.8bitcat.io svarar.
- Fotbollsljuden är gjorda med Stable Audio och ligger i matchen (0.1.1).

## Väntar på
- **Apple:** granskningen av 1.0. Godkänns den släpps den av sig själv, så inget mer behövs.
- **Om Apple avslår:** läs avslaget och rätta. Vid «Guideline 2.1 Information Needed» spelar du in en granskningsfilm från TestFlight-bygget.

## Nästa steg (när du väcks)
1. När 1.0 är godkänd eller släppt: ladda upp skärmbilderna för de övriga 13 språken. De ligger klara i `store/skarmbilder/<locale>/` och laddas upp med `node tools/asc-app.mjs bilder`. Det görs mot nästa version (1.0.1 eller 1.1), eftersom 1.0 är låst. Apples anropsspärr (429) kan slå till, eftersom nyckeln delas av alla appar: vänta och kör igen.
2. Gör om D:-mappen till en länk till NVMe-disken när inget fönster har mappen öppen:
   `cmd /c mklink /J D:\GamesProjects\fotboll-manager-tycoon-i-pixelgardens-sp C:\GamesProjects\fotboll-manager-tycoon-i-pixelgardens-sp`.
   Kolla först att D:-mappen bara är en kopia eller tom.

## Öppna frågor
- Balansen sent i spelet: kassan växer sig mycket stor efter flera säsonger. Den kan behöva fler saker att lägga pengar på, eller dyrare byggnader. Inte bråttom.
- `js/config.js` VERSION är 0.2.2. Nästa självuppdatering måste vara 0.2.3 eller högre.
- Lagnamnen är fortfarande engelska fantasinamn i alla länder. Lagnamn per land är en möjlig nästa utbyggnad.

## Bevis
- BESLUT.md: alla val, med datum.
- `shots/prov/`: spelprovets skärmbilder. `shots/*.log`: loggar för bygge, ASC, köp och bilder.
- `node tools/prov.mjs` gav inga konsolfel. `node tools/ljud-prov.mjs` gav 26 av 26 avkodade.
- version.json på https://8bitcat.github.io/pixel-fc/version.json: 0.1.1.
