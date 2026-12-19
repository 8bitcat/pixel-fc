# Beslut (rekommenderat val, en rad per beslut)

- 2026-12-19 15:57 Tornets startskript hittade ingen chatt (bud.log 15:05 «SAKNAS») och gav upp. Ingen arbetade med idén förrän Carl frågade kl. 15:56. Sessionen heter nu «Pixel FC: Soccer Club Tycoon» och står i kontrolltorn/sessioner.json.
- 2026-12-19 Mappen: repot ligger på NVMe-disken i `C:\GamesProjects\fotboll-manager-tycoon-i-pixelgardens-sp`. D:-mappen kunde inte bytas mot en junction eftersom VS Code har den öppen («Device or resource busy»). När fönstret stängts: `rmdir` D:-mappen (bara IDE.md + .vscode) och `mklink /J` till C:.
- 2026-12-19 Namnet: «Pixel FC: Soccer Club Tycoon», ledigt i App Store (exakt namn ej funnet). «Football Manager» undviks (varumärke). Nyckelord först enligt NAMNVAL-mönstret: «Soccer Club Tycoon».
- 2026-12-19 Stil: pixel = Drömgården-stilen, eftersom Carl själv skrev «pixelgårdens spelstil».
- 2026-12-19 Motor: egen managermotor + matchvy i canvas. Appskalet (köp, statistik, Fler spel, notiser, betyg, ljud, självuppdatering, app/, ios-linux/) kopieras från Toy Tycoon, som är det senaste tycoonspelet som gått hela vägen till App Store.
- 2026-12-19 Matchen tar 90 sekunder i normalfart (×2, ×4). Händelserna räknas fram först och spelas sedan upp på planen, så att det spelaren ser alltid stämmer med resultatet.
- 2026-12-19 Köpen: samma prisnivåer som Toy Tycoon (Allt $3.99, tre engångsköp à $1.99, kassor $1.99/$3.99/$9.99). Inga slumpköp, ingen reklam.
- 2026-12-19 Kompisar (SPELMENYER) ingår inte i 1.0, samma beslut som Toy Tycoon och School Tycoon. Kom-tillbaka-push från pixelfc.8bitcat.io ingår.
