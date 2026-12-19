# Avvikelser från KONTRAKT.md och tillägg (js/art/)

Namn, mått och argument i kontraktet gäller oförändrade. Det här är det som skiljer sig eller har lagts till.

## Avvikelser

1. **`cheer` ritas alltid mot kameran.** `PFA.spelare(…, 'cheer', dir, …)` ger framsidan för dir 0, 2 och 3 och ryggen
   för dir 1. Armarna upp i sidled täcker ansiktet på en figur som är 16 bildpunkter bred. Hoppet i bilden är 1 bildpunkt
   (huvudet slår annars i canvasens överkant), så flytta gärna spriten uppåt i spelet för ett högre hopp.
2. **`fall` och `dive` ritas alltid i sidled.** dir 0 ger samma bild som dir 3 (höger) och dir 1 samma som dir 2 (vänster).
3. **`dive` är en lutad kastning, inte en liggande.** En utsträckt keeper är ca 22 bildpunkter lång och ryms inte på
   bredden i 16 × 22. Ruta 0 = hukar, ruta 1 = lutar sig i luften med armarna upp, ruta 2 = landar. Flytta spriten i
   sidled i spelet under kastningen. `dive` för en utespelare (`keeper=false`) ger `fall`.
4. **`PFA.appikon()` ritas på ett rutnät om 32 × 32** (varje ruta = 4 × 4 i 128 × 128, alltså 32 × 32 i 1024 × 1024).
   Då har spelaren, bollen, läktaren och gräset samma pixelstorlek. Canvasen är 1024 × 1024 RGB utan genomskinlighet.
5. **`PFA.byggnad(typ, niva)` ger alltid en canvas med rutans fulla mått** (t.ex. 64 × 56 för klubbhuset), med
   byggnaden stående på nederkanten. Rita den på samma plats oavsett nivå.
6. **Frisyren «tofs»** är en hästsvans (syns åt sidan framifrån, bakåt i profil, nerför ryggen bakifrån).

## Tillägg (bryter inget i kontraktet)

- `PFA.malram(upp, niva = 2)`: andra argumentet väljer trästolpar (nivå 0) eller vita stolpar (nivå 1–4).
- `PFA.MAL = { upp: {x, y}, ner: {x, y}, w, h }`: var i planens koordinater målramen ska ritas, ovanpå spelarna.
- `PFA.PLAN = { w, h, x0, x1, y0, y1, cx, cy, bpPerMeter, malX0, malX1 }`: planens mått (linjerna ligger på x0/x1/y0/y1).
- `PFA.platser(typ, niva)` → `[{x, y, w}]` för `'lang'` och `'kort'`: var publiken får plats i byggnadens canvas,
  bakifrån och framåt. Rita `PFA.publik(Math.floor(w / 6), seed, frame, kit)` på `(x, y − 8)`. Kortsidan ger en
  åskådare per plats (w = 6). Vid spegling av kortsidan: x blir `32 − x − w`.
- `PFA.RUTA`: måtten per byggnadstyp. `PFA.ANIM`: antal rutor per animation. `PFA.IKONER`: alla ikonnamn.
- `PFA.natur('trad' | 'buske', seed)`: seed väljer lövfärg (tre varianter). `PFA.natur('ko', 1)` ger en svartvit ko.
- `PFA.konfetti(frame)`: 12 rutor – 0–5 liggande bit i sex färger, 6–11 samma färger på snedden.
- `PFA.tranare('shout', frame)` har 2 rutor. Domaren har samma animationer som spelarna utom `dive`.
