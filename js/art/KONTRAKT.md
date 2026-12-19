# Grafikkontraktet – Pixel FC (vad `js/art/` ska ge spelet)

All grafik ritas i kod i Drömgården-stilen (`D:\GamesProjects\grafikstilar\dromgarden\README.md`, exempel i `bilder\`).
Ritverktyget är `js/art/kit.js` (`window.ARK`: `PAL`, `Pix`, `kontur`, `skugga`, `mix`, `mul`, `rng`, `hash`).
Inga bildfiler, inga bildmodeller, inga köpta paket. Inga riktiga klubbar, märken eller spelare.

Spelet laddar skripten i den här ordningen som vanliga `<script>` (inte moduler):
`kit.js` → `spelare.js` → `plan.js` → `arena.js` → `ui.js`. Alla lägger sina funktioner på `window.PFA`
(Pixel FC Art). Varje funktion returnerar en **canvas i bildpunkter** (1 bildpunkt = 1 canvaspixel). Spelet
förstorar ×2 (heltal, utan utjämning). Allt cachas inne i modulen på sina argument (samma argument → samma canvas).

## Gemensamt
- `kit` = lagdräkten: `{ shirt: 0xRRGGBB, shirt2: 0xRRGGBB, shorts: 0xRRGGBB, socks: 0xRRGGBB, pattern: 'plain'|'stripes'|'hoops'|'halves'|'sash' }`.
  Modulen räknar själv fram ljus/skugga-toner (ramp med 3–4 toner) ur basfärgen.
- `look` = utseendet: `{ skin: 0..4, hair: 0..7, hairCol: 0..5, beard: 0|1 }` (hud = `PAL.hud[skin]`).
  Frisyrer: kort, snagg, lockigt, tofs, långt, mittbena, flint, afro. Hårfärger: svart, mörkbrun, brun, blond, röd, grå.
- Riktning `dir`: 0 = mot kameran (ner på skärmen), 1 = bort (upp), 2 = vänster, 3 = höger.

## spelare.js
- `PFA.spelare(kit, look, anim, dir, frame, keeper=false)` → canvas **16 × 22**. Fötterna på rad 20, mitten i x = 8.
  Huvudet ca 1/3 av höjden (som bonden i Drömgården, men i fotbollskläder), tröjnummer behövs inte.
  - `anim`: `'idle'` (2 rutor, andas/gungar 1 bp), `'run'` (4 rutor, benen växlar, kroppen guppar), `'kick'` (3 rutor),
    `'cheer'` (4 rutor, armarna upp, hopp), `'sad'` (2 rutor, huvudet ner), `'dive'` (3 rutor, bara keeper, sidled
    mot `dir` 2/3), `'fall'` (2 rutor, glidtackling/ligger).
  - `keeper=true`: egen tröja (färgen kommer i kit.shirt, spelet skickar en keeperdräkt) och handskar.
  - Ingen markskugga i spritens canvas – spelet ritar skuggan separat (se `PFA.skugga`).
- `PFA.skugga(w)` → platt ellipsskugga (`rgba(30,26,20,.26)`-ton) w bp bred, w/3 hög.
- `PFA.boll(frame)` → **7 × 7**, 4 rutor (rullar), gräddvit (`#fff8ec`) med bruna lappar, sel-out.
- `PFA.portratt(kit, look)` → **16 × 16** huvud + axlar i tröjan, till truppen och värvningslistan.
- `PFA.domare(anim, dir, frame)` → 16 × 22 domare i svart-gult (varm svart = `PAL.kontur`-ton, aldrig #000).
- `PFA.tranare(anim, frame)` → 16 × 22 tränaren vid sidlinjen i jacka och keps (anim `'idle'`, `'cheer'`, `'shout'`).

## plan.js
- `PFA.plan(niva)` → **hela planen** sedd rakt uppifrån, stående: **360 × 560 bp**. Spelytan är 340 × 525 bp
  (68 × 105 m, 5 bp per meter) med 10 bp gräs runt om på sidorna och 17,5 bp bakom mållinjerna (avrunda till hela bp:
  spelytan börjar i x = 10, y = 17 och slutar i x = 350, y = 542). Mål upptill och nertill.
  - Linjer i gräddvitt 1 bp (`#fff8ec`): sidlinjer, mittlinje, mittcirkel (r = 46 bp), mittpunkt, straffområden
    (40,3 × 16,5 m), målområden (18,3 × 5,5 m), straffpunkter, straffbågar, hörnbågar.
  - Målen: målramen 7,32 m bred (≈ 37 bp) med nät i rutmönster, sedda uppifrån med lite djup (nätet bakom linjen).
    Ritas som en del av planen, men ge också `PFA.malram(upp)` → bara ribban + stolparna (ritas OVANPÅ spelarna,
    `upp=true` för det övre målet).
  - `niva` 0–4 = hur fin planen är: 0 = lerig byäng (gräset ojämnt, jordfläckar, en ko-hage-känsla vid kanten,
    linjer lite ojämna/kritade), 1 = klippt gräs, 2 = randklippt (ljusa/mörka band på tvären, 8 band per halva),
    3 = rutklippt, 4 = arenaplan (perfekt rand + rutmönster, skarpa linjer). Mark utan kontur (som i Drömgården).
- `PFA.hornflagga(frame)` → 5 × 12, 2 rutor (fladdrar).
- `PFA.reklam(i, w)` → reklamskylt w × 8 bp med påhittade bymärken (bageri, sågverk, mejeri – bara figurer/ikoner,
  ingen text), `i` = 0..5 olika.

## arena.js – klubbens område (startskärmen)
Startskärmen visar klubbens äng snett uppifrån (Drömgården-vinkeln: ovanifrån med framsidor synliga). Planen syns
**i mitten, liten** (inte samma ritning som matchplanen): `PFA.kartplan(niva)` → **150 × 96 bp**.
Byggnaderna ritas runt den på fasta platser som spelet bestämmer. Alla har markskugga i sin canvas.
- `PFA.byggnad(typ, niva)` → canvas. `niva` 0 = tom tomt med en skylt «bygg här» (en liten trästolpe med en
  hammare-ikon), 1–5 = allt större och finare. Storlek får variera med nivån men ska rymmas i rutan nedan.

| typ | ruta (max bp) | nivå 1 → 5 |
|---|---|---|
| `lang` (långsidestribun, ovanför planen) | 150 × 40 | träbänkar → tak av plank → läktare i tre rader → tegeltak → stor arena-läktare med tak och flaggor |
| `kort` (kortsidestribun, båda gavlarna; ritas en gång, spelet speglar) | 32 × 96 | ståplats på jordvall → trästeg → läktare → med tak → stor |
| `kiosk` | 40 × 40 | korvlåda på hjul → korvkiosk → kiosk med markis → café → restaurang |
| `klubbhus` | 64 × 56 | bod → stuga → klubbhus i trä → klubbhus med veranda → stort klubbhus i tegel med flagga |
| `traning` (träningsplan med koner) | 64 × 48 | äng med två koner → mål + koner → plan med stängsel → med maskiner → med tak/hall |
| `akademi` | 48 × 48 | tält → bod → skolhus → med plan → stor akademi |
| `ljus` (strålkastarmast; spelet ställer ut 4) | 12 × 48 | lykta på stolpe → … → stor mast med 6 lampor |
| `parkering` | 64 × 40 | grusplan → grus med cykelställ → asfalt med rutor → med bilar → med buss |
| `butik` (fanshop) | 40 × 40 | bord med halsdukar → stånd → bod → butik → stor butik |
- `PFA.publik(n, seed, frame, kit)` → en rad små åskådare (6 × 8 bp var, många färger, några i lagets tröjfärg),
  n st på rad, 2 rutor (jubel = armarna upp i ruta 1). Spelet lägger rader på läktarna.
- `PFA.mark(w, h, seed)` → gräs runt arenan (Drömgården-gräs med tuvor och blomprickar, utan kontur), `PFA.stig(w, h)`
  → grusstig.
- `PFA.natur(typ, seed)` → `'trad'` (32 × 40), `'buske'` (16 × 14), `'staket'` (16 × 12, går att lägga i rad),
  `'ko'` (en ko som betar bredvid ängen på nivå 0, 29 × 21).

## ui.js – menyer och ikoner (Drömgården-UI, ritat för fotbollsklubben)
- `PFA.ikon(namn)` → **16 × 16**, sel-out. Namn: `mynt`, `boll`, `pokal`, `sko`, `visselpipa`, `troja`, `stjarna`,
  `las`, `gava`, `butik`, `kugghjul`, `kalender`, `kon` (träning), `hammare`, `tabell`, `spela` (play-triangel på
  en boll), `paus`, `snabb` (två pilar), `pil_upp`, `pil_ner`, `hjarta` (form), `blixt` (kondition), `skold`
  (försvar), `svard` (anfall), `vag` (balans), `fler` (fler spel: tre små lådor), `dela`, `notis`, `ljud`, `musik`,
  `sprak` (jordglob), `guld` (guldspelare: stjärna i guldram), `scout` (kikare), `akademi` (liten mössa),
  `tranare` (keps), `kassa` (sedelbunt), `kiosk`, `klubbhus`, `tribun`, `ljus`, `parkering`, `fanshop`, `stopp`.
- `PFA.panel()` → **24 × 24** pergamentruta (`PAL.papper`) med 1 bp mörkbrun kant, ljus överkant, mörk underkant,
  små hörnprydnader. Spelet 9-delar den med `border-image` (8 bp kant). Ge också `PFA.panelMork()` (trä, `PAL.tra`).
- `PFA.knapp(farg, tryckt)` → **24 × 16** rundad platta med «läpp» (2 rader mörkare underkant) som försvinner när
  `tryckt=true`. `farg`: `'gron'` (huvudknapp: Spela match), `'gul'`, `'rod'`, `'bla'`, `'tra'`. 9-delas med 6 bp kant.
- `PFA.flik(aktiv)` → 24 × 14 flik i trä/pergament till flikraden.
- `PFA.band(w)` → rubrikband (trä eller rött tygband med vikta ändar), w × 14.
- `PFA.tavla(w, h)` → resultattavlan (mörkt trä med gula lampsiffror-känsla) till matchen, w × h.
- `PFA.siffra(n)` → 5 × 7 lampsiffra 0–9 i gult till resultattavlan (och `PFA.kolon()`).
- `PFA.emblem(kit, form, seed)` → **16 × 16** påhittat klubbmärke (sköld, rund, diamant: `form` 0–2) i lagets färger
  med en enkel symbol (boll, stjärna, ek, tupp, ax, fisk – `seed` väljer), sel-out.
- `PFA.appikon()` → **1024 × 1024** RGB utan genomskinlighet: rita i 128 × 128 bp och förstora ×8. Motiv: en
  glad pixelspelare i grön-vit randig tröja som skjuter bollen mot betraktaren, planens gräs och en träläktare
  bakom, varm himmel. Ingen text.
- `PFA.konfetti(frame)` → 4 × 4 bitar i 6 färger till målfirande/uppflyttning.

## Provsidan
Gör `art-prov.html` i projektroten som visar ALLT ovan (alla anim × dir × rutor för två dräkter och tre utseenden,
planen i alla 5 nivåer, alla byggnader i alla nivåer, alla ikoner, paneler, knappar, emblem, appikonen) ×2 utan
utjämning på varm bakgrund. Ta skärmbilder av den med Playwright (`node tools/art-bilder.mjs` → `shots/art/*.png`)
och jämför sida vid sida med `D:\GamesProjects\grafikstilar\dromgarden\bilder\*.png` innan du är klar.
