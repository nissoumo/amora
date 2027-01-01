# Stand 01.01.2027

Gebaut heißt: Oberfläche, Datenbank und Logik sind vorhanden. Geprüft heißt: von einem automatischen Test oder am Bildschirm bestätigt.

| Bereich | Gebaut | Geprüft |
| --- | --- | --- |
| Designsystem, Hell/Dunkel, Navigation, Suche, Schnellerfassung | ja | 32 Ansichten in 4 Größen, axe in beiden Farbschemata |
| Übersicht mit Titelbild, Countdown, 14 anpassbaren Kacheln | ja | am Bildschirm mit gezeichneter Landschaft |
| Anmeldung, Einladung, Privat/Gemeinsam, Export, Kontolöschung | ja | End-to-End, Zugriffstest je Tabelle |
| Aufgaben (Listen, Kanban, Wiederholung, Kommentare, Archiv) | ja | Kernabläufe End-to-End |
| Kalender (4 Ansichten, Verschieben, Feiertage Brandenburg, Export, Abo) | ja | Anlegen und Abo End-to-End; Verschieben nicht automatisch |
| Einkauf, Supermarktmodus, Vorrat | ja | inkl. Offline-Bearbeitung mit zwei Personen |
| Rezepte, Kochmodus, Import, Meal Prep, Sonntagsmodus | ja | KI-Teile gegen ein Testdoppel |
| Fitness, Live-Training, Ziele, Gewohnheiten, Wünsche | ja | Kernabläufe; Wünsche am Bildschirm |
| Reisen, Weltkarte, Erinnerungen, Alben, Journal | ja | Ansichten am Bildschirm, ohne echte Medien |
| Finanzen, CSV-Import | ja | Ausgabe End-to-End, CSV-Logik per Unit-Test |
| Assistent mit Werkzeugen und Bestätigung | ja | gegen ein Testdoppel |
| **Zielmodul:** Einrichtung mit 31 Vorschlägen, Dashboard, Detailseite, Zeitstrahl, Jahresstand auf der Übersicht | ja | End-to-End mit zwei Konten, Ansichten in 4 Größen, axe hell und dunkel |
| Berechnung, Zeitzonen, Wochen- und Jahresgrenzen | ja | Unit-Tests mit den Zahlen aus dem Auftrag |
| Automatische Zählung aus Training, Meal Prep, Reisen, Sparzielen, Reflexionen, Aufgaben | ja | Anlegen, Ändern, Löschen und doppeltes Senden in der Datenbank |
| Dehnen mit Timer, Ausflüge mit Obergrenze | ja | End-to-End; Obergrenze mit sieben gleichzeitigen Zusagen |
| Rückblicke, Jahresgeschichte, PDF, Briefe, Erfolge, Übernahme ins nächste Jahr | ja | Woche über den Zeitplan, PDF, Geschichte und Jahresübernahme End-to-End |
| Mitteilungen, Automationen | ja | Jobs genau einmal; Versand nicht |
| PWA, Offline-Start | ja | in Chromium |

## Noch nicht gegen echte Dienste geprüft
Dafür fehlten Zugangsdaten. Der Code ist vollständig, aber rechnet beim ersten Verbinden mit Nacharbeit:
- **OpenAI:** echte Antworten, Qualität der Pläne, Dauer
- **OneDrive:** Anmeldung, fortsetzbarer Upload, Vorschaubilder, Einlesen
- **Supabase Realtime und Storage:** getestet wurde mit echtem Postgres, PostgREST und Auth, die Synchronisierung über den 12-Sekunden-Rückfall
- **Web Push und E-Mail**, **pg_cron**, **Hostinger**, echte iPhones und Android-Geräte

## Bewusst anders oder kleiner als im Auftrag
- **Google Kalender:** als Abo-Adresse (lesend), keine Synchronisierung in beide Richtungen
- **Instagram:** nur öffentlich freigegebene Vorschautexte. Oft gibt Instagram nichts frei; dann Text, Screenshots oder Video
- **Video-Rezepte:** acht Standbilder, der Ton wird nicht ausgewertet
- **Teilen-Menü in die App:** nur Android; iOS bietet das Web-Apps nicht an
- **Barcode:** Erkennung in Chromium-Browsern; legt den Code ab, schlägt keine Produktnamen nach
- **Fotos offline:** nicht verfügbar
- **Sprache:** nur Deutsch, ohne Umschalter
- **Erinnerungen** kommen im Fünf-Minuten-Takt

## Zielmodul: bewusste Entscheidungen
- Zielwerte der 31 Ziele sind Vorschläge und stehen vor dem Bestätigen zur Prüfung.
- Ohne eigenes Titelbild zeigt „Unsere Reise“ eine gezeichnete Landschaft.
- Videos erscheinen in Erfolgen als Vorschaubild, abgespielt werden sie unter Erinnerungen.
- Automatische KI-Rückblicke erhalten nur gemeinsame Kennzahlen ohne besonders persönliche Ziele.

## Nächste Schritte
1. DEPLOYMENT.md Schritt 1 bis 3, dann die Prüfliste am Ende
2. OneDrive und OpenAI verbinden, Auffälligkeiten beheben
3. Playwright-Tests für Ziehen und Ablegen sowie Medien ergänzen
