# Designsystem

**Leitbild: Zwei Kreise.** Ocean für Anis, Rosé für Melina, wo sie sich überlappen beginnt das Gemeinsame. Das Zeichen trägt Logo, App-Symbol, leere Zustände, Ladezustand und die Feier bei erreichten Zielen.

| Token | Hell | Dunkel | Einsatz |
| --- | --- | --- | --- |
| `primary` | #193D36 | #A8C3AD | Handlung, aktive Auswahl |
| `bg` / `surface` / `sunken` | #FAF9F6 / #FFFFFF / #F1EFE8 | #0F1815 / #17231F / #1E2C27 | Ebenen |
| `ink` / `muted` | #202825 / #5F6A65 | #EDF1EC / #A0AEA7 | Text |
| `ocean`, `rose`, `sage`, `champagne` (+ `-soft`) | Palette | gleich, Flächen abgedunkelt | Personen, Bereiche |
| `ok`, `warn`, `bad`, `info` | #2F6B4F, #8A5A12, #A33B33, #2F6484 | aufgehellt | Bedeutung |

`muted` ist etwas dunkler als das gewünschte #69746F, damit kleiner Text auf allen Flächen den Kontrast 4,5:1 erreicht.

- **Schrift:** Instrument Serif für Überschriften, große Zahlen und Gefühl; Manrope für alles Bedienbare. Beide liegen in der App, kein Abruf bei Google.
- **Form:** Karten 24 px, Dialoge 28 px, Felder 16 px, Knöpfe rund. Schatten statt Rahmen.
- **Bilder zuerst:** Ohne eigenes Foto erscheint eine gezeichnete Landschaft passend zur Tageszeit, nie ein Stockfoto.
- **Bewegung:** Federn mit kurzem Nachschwingen, Seitenwechsel 280 ms. Bei reduzierter Bewegung entfällt sie.
- **Ton:** Du und Ihr, kurz, ohne Vorwurf. Pausen werden nicht gezählt.
- **Bausteine:** `src/components/ui`. Jede Liste läuft durch `States` (Laden, Fehler, Leer). Dialoge sind am Telefon Bottom Sheets.
- **Zugänglichkeit:** axe ohne Befund für WCAG 2.2 A/AA auf 20 Ansichten in Hell und Dunkel. Jede Wischgeste hat einen Knopf als Alternative.

## Ziele
Titelbild, ein großer Ring, darunter ruhige Flächen. Der äußere feine Ring zeigt die vergangene Zeit, der Strich den erwarteten Stand. Kleine Werte haben gerade Enden, damit der Ring nicht voller wirkt als er ist. Ausflüge stehen auf Blau und nie neben einer Prozentzahl. Kein Rot für Versäumtes: Leere Tage bleiben neutral.
