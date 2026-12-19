# Pixel FC: Soccer Club Tycoon – plan

Carls idé (Kontrolltornet 2026-12-19 15:05): «Fotboll manager tycoon i pixelgårdens spelstil, man ska kunna se
matcherna som man spelar.»

## Namn
- **App Store:** «Pixel FC: Soccer Club Tycoon» (28 tecken). Exakt namn finns inte i App Store (sökt us 19 dec).
  «Football Manager» är ett varumärke och används aldrig. Undertitel: «Build a club, watch every match».
- **Svenska:** «Pixel FC: Fotbollsklubb Tycoon», undertitel «Bygg klubben, se varje match».
- Bundle-id `io.eightbitcat.pixelfc`, statistiknamn `pixel-fc`, sparnycklar `pixelfc.*`.
- Klubben, lagen och spelarna är påhittade. Inga riktiga ligor, klubbar, spelare eller märken.

## Stil
Drömgården-stilen (pixel, rules/pixelstil.md): varma färger, 2×2-bildpunkter, sel-out-kontur, ljus uppifrån vänster.
Planen sedd snett uppifrån som en gräsmatta på en bondgård, med tribuner i trä och kiosk, by-klubbhus och
publik. Allt ritas i kod med `kit.js`.

## Vad spelaren gör
Du tar över en liten byklubb på en lerig äng och ska ta den till högsta serien.

1. **Matchdag: se matchen.** 22 pixelspelare springer, passar, skjuter och firar mål på planen. Matchen är 90
   sekunder (×2 och ×4 finns), med kommentarsrad, resultattavla och halvtidspaus där du byter taktik
   (Försvar / Balans / Anfall) och gör byten. Resultatet räknas fram av spelarnas förmåga och taktiken, och det du
   ser på planen är samma händelser.
2. **Laget.** 11 på planen + bänk. Välj uppställning (4-4-2, 4-3-3, 3-5-2, 5-3-2). Spelarna har position, förmåga
   (1–99), form och kondition. De blir bättre av träning och matcher.
3. **Träning.** En träningsplan per vecka (Kondition, Teknik, Avslut, Försvar). Träningen går i realtid
   (2–10 min) och ger förmåga.
4. **Värvningar.** Transferlistan visar 6 spelare som byts varje dag. Köp med klubbkassan, sälj de du inte behöver.
5. **Klubben (tycoon-delen).** Bygg ut arenan på ängen: tribuner (fler åskådare), kiosk och korvgrill (intäkt per
   match), klubbhus, träningsplan (snabbare träning), ungdomsakademi (en ny talang per vecka), strålkastare
   (kvällsmatcher ger mer), parkering. Varje byggnad har 5 nivåer och syns på kartan.
6. **Serien.** 8 lag per division, dubbelmöte = 14 omgångar. Topp 2 går upp, sista åker ur. 5 divisioner:
   Byserien → Distriktet → Regionen → Riksettan → Pixelligan. Varje säsong en cup (utslagning, 8 lag).

## Tre skäl att komma tillbaka
1. **Nästa match är klar.** Laget behöver vila: efter en match tar det 20 min (realtid) innan nästa omgång kan
   spelas, eller så spelar man direkt med trötta spelare. Notis: «Laget är utvilat – matchdag!»
2. **Kassan växer när du är borta.** Kiosken, klubbhuset och sponsorerna tjänar pengar varje timme (upp till 8 h).
   Träningen blir klar. Notis när kassan är full.
3. **Dagens belöning och veckans cup.** Sju dagskort med streak (SPELMENYER), en ny talang från akademin, och nya
   spelare på transferlistan varje dag.

## Progression som syns
- Divisionsstegen (5 steg) överst på startskärmen: «Byserien – 3:a – 2 poäng till uppflyttning».
- Klubbnivå (stjärnor) räknas ur arenans byggnader. Nästa byggnad som går att bygga lyser.
- Säsongsmål: «Sluta topp 2», «Vinn cupen», «Bygg tribun nivå 2».

## Vad som kostar pengar (köp i appen, med 1.0)
Samma prisnivåer som tycoon-spelen (Toy Tycoon, School Tycoon):

| Id | Köp | Pris | Innehåll |
|---|---|---|---|
| `allt` | Allt | $3.99 | Startpaketet + Proffstränaren + Scoutnätverket |
| `starter` | Startpaketet | $1.99 | 15 000 i kassan + stjärnan «Zlatko Kvarn» (förmåga 70) |
| `coach` | Proffstränaren | $1.99 | Träningen går dubbelt så fort och ger +50 % |
| `scout` | Scoutnätverket | $1.99 | Transferlistan har alltid en guldspelare, 9 i stället för 6 spelare |
| `kassa1` | Liten kassa | $1.99 | 10 000 |
| `kassa2` | Kassa | $3.99 | 25 000 |
| `kassa3` | Kassavalvet | $9.99 | 80 000 |

Spelet går att klara utan att betala. Inget köp ger slumpbelöning. Ingen reklam. Startpaketet visas som
erbjudande en gång efter första vinsten, från session 3, i 72 timmar (G2).

## Grundreglerna – så uppfylls de i 1.0
| # | Regel | Hur |
|---|---|---|
| 0 | 15 språk | i18n från start, alla texter i `js/i18n-*.js`, butikstexter på 15 språk |
| 1 | Egna menyer | pergament, trä och gräs i Drömgården-stilen, ritade för det här spelet |
| 1c | Guiden gör | 6 steg: tryck Laget → Uppställning → Spela match → se målet → Bygg tribun → Träning |
| 2 | Korta vägar | Spela match, Dagens gåva och Butik direkt på startskärmen |
| 3 | Lokal AI-ljud | våra egna AI-ljud (publikjubel, visselpipa, spark, mål), musik från ai-ljud |
| 4 | Notiser | utvilat lag, full kassa, träning klar, streak kl. 18 |
| 5 | Servernotiser | pushservern pixelfc.8bitcat.io (som Toy Tycoon), «vi saknar dig» 3/7/14 dagar |
| 6 | Progression | divisionsstegen + klubbstjärnor + säsongsmål |
| 7 | Köp | tabellen ovan, skickas med i samma inskick som 1.0 |
| 8 | Betyg | efter vunnen match/uppflyttning/cuptitel, minst 3 glada ögonblick, högst var 120:e dag |
| 9 | Fler spel | flerspel8.js från appar.8bitcat.io, i Inställningar och på start |
| 10 | Statistik | stats8 `pixel-fc`: intro_klar, forsta_vinst, forsta_match, forsta_bygge, forsta_varvning, kop, betyg_fragad |

## Ordning
1. Plan och beslut (den här filen) ✓
2. Skalet från Toy Tycoon: kop, stats8, flerspel8, notiser, betyg, ljud, självuppdatering, app/ och ios-linux/
3. Spelet: data (lag, spelare, namn), serien, matchmotorn, matchvyn, klubben, träning, värvningar
4. Grafiken (Fable, kit.js): spelare i lagfärger med animationer, plan, arena, byggnader, ikoner och menyer
5. Menyer, guide, gåvor, butik, inställningar, Fler spel, 15 språk
6. Playwright-prov och skärmbilder
7. App Store Connect: app, köp, texter, bilder, privacy. Bygge hemma (BYGGKO), TestFlight, inskick
