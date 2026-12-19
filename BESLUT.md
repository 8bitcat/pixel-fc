# Beslut (rekommenderat val, en rad per beslut)

- 2026-12-19 15:57 Tornets startskript hittade ingen chatt (bud.log 15:05 «SAKNAS») och gav upp. Ingen arbetade med idén förrän Carl frågade kl. 15:56. Sessionen heter nu «Pixel FC: Soccer Club Tycoon» och står i kontrolltorn/sessioner.json.
- 2026-12-19 Mappen: repot ligger på NVMe-disken i `C:\GamesProjects\fotboll-manager-tycoon-i-pixelgardens-sp`. D:-mappen kunde inte bytas mot en junction eftersom VS Code har den öppen («Device or resource busy»). När fönstret stängts: `rmdir` D:-mappen (bara IDE.md + .vscode) och `mklink /J` till C:.
- 2026-12-19 Namnet: «Pixel FC: Soccer Club Tycoon», ledigt i App Store (exakt namn ej funnet). «Football Manager» undviks (varumärke). Nyckelord först enligt NAMNVAL-mönstret: «Soccer Club Tycoon».
- 2026-12-19 Stil: pixel = Drömgården-stilen, eftersom Carl själv skrev «pixelgårdens spelstil».
- 2026-12-19 Motor: egen managermotor + matchvy i canvas. Appskalet (köp, statistik, Fler spel, notiser, betyg, ljud, självuppdatering, app/, ios-linux/) kopieras från Toy Tycoon, som är det senaste tycoonspelet som gått hela vägen till App Store.
- 2026-12-19 Matchen tar 140 sekunder i normalfart (×2, ×4, «Till slut»), med halvtidspaus för taktik och byten. Motorn är deterministisk per frö och simulerar 22 spelare steg för steg (DT 0,05 s). Skottets utfall avgörs i sparken, så det spelaren ser stämmer alltid med resultatet. 90 s visade sig för kort för att hinna se anfallen.
- 2026-12-19 Köpen: samma prisnivåer som Toy Tycoon (Allt $3.99, tre engångsköp à $1.99, kassor $1.99/$3.99/$9.99). Inga slumpköp, ingen reklam.
- 2026-12-19 Kompisar (SPELMENYER) ingår inte i 1.0, samma beslut som Toy Tycoon och School Tycoon. Kom-tillbaka-push från pixelfc.8bitcat.io ingår.
- 2026-12-19 Stående läge (iPhone och iPad), eftersom planen är lång och menyerna är listor. Info.plist i app/ios och ios-linux/mall ändrade från Toy Tycoons liggande.
- 2026-12-19 Menyerna är HTML ovanpå canvasen, med 9-delade pixelpaneler som ritas i kod (PFA.panel/knapp, ×2). Typsnittet Pixelify Sans (SIL OFL), som Drömgården.
- 2026-12-19 Guiden: 12 steg, och spelaren trycker själv på den lysande knappen (Laget → Uppställning → Spela match → Bygg → Långsidestribun → Träning → Avslut). Bara förklaringsstegen har «Nästa». «Hoppa över» finns alltid, och guiden går att starta igen i Meny.
- 2026-12-19 Balansen: Byserien sänkt från nivå 33 till 28. Med 33 kom en vanlig spelare upp först säsong 5, med 28 i säsong 1–3 (tre körningar av sasong-prov).
- 2026-12-19 App Store Connect: Apple ID 6849587113, App ID io.eightbitcat.pixelfc (push + köp). App Privacy = statistiken (Product Interaction, Device ID, diagnos, köphistorik; Analytics, inte kopplat). Gratis, 174 länder, inte Kina. Åldersgräns 4+. Texter på 15 språk (docs/APPSTORE.md).
- 2026-12-19 Granskningsfilm: ingen, samma val som Toy Tycoon och Farm Dreams, som godkändes utan. Noterna lovar ingen film. Kommer «Guideline 2.1 Information Needed» spelas en film in från TestFlight-bygget.
- 2026-12-19 Repo 8bitcat/pixel-fc (publikt, Pages på main) för integritetssidan och självuppdateringen. Pushservern pixelfc.8bitcat.io (Cloudflare Worker) är driftsatt och svarar.
- 2026-12-19 Fotbollsljuden (visselpipa, spark, jubel, «ooh», publik) görs med Stable Audio i grafikkortets kö (gpu:84). Bygge 1 får dem om de hinner bli klara, annars kommer de som självuppdatering.
- 2026-12-19 Inskickad till App Review: 1.0 bygge 1, inskick e43ebb18, med alla sju köp. AFTER_APPROVAL. Rekommenderade val: gratis, alla länder utom Kina, 4+, skärmbilder på en/sv (övriga 13 språk laddas upp efteråt, Apples anropsspärr), ingen film, fotbollsljuden kommer som självuppdatering.
