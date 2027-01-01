# Architektur

```
Browser (PWA)  ── supabase-js, RLS ──▶  Supabase: Postgres, Auth, Realtime, Storage
   │                                          │ pg_cron alle 5 Minuten
   └── /api (Next.js bei Hostinger) ◀─────────┘
          ├─ OpenAI Responses API
          ├─ Microsoft Graph ──▶ OneDrive (Originale von Fotos und Videos)
          └─ Web Push / SMTP
```

## Entscheidungen
- **Takt aus der Datenbank.** Hostinger stoppt Node-Prozesse ohne Besucher und startet sie beim nächsten Aufruf. Ein Zeitgeber in der App wäre unzuverlässig. `pg_cron` ruft `/api/cron` auf und weckt sie. Verpasste Läufe werden bis zu sechs Stunden nachgeholt.
- **Lokal zuerst.** `src/lib/data/store.ts` hält Tabellen im Cache (IndexedDB) und Änderungen in einer dauerhaften Warteschlange. Jede Oberfläche ist dadurch sofort, offline-fähig und synchron. Übertragen werden nur geänderte Felder; beim selben Feld gewinnt die letzte Änderung.
- **Realtime mit Rückfall.** Ist der Kanal verbunden, lösen Datenbankänderungen das Neuladen aus. Sonst wird alle 12 Sekunden abgefragt.
- **Regeln in der Datenbank.** Sichtbarkeit, Folgetermine, Fortschritt und Statistik liegen in Postgres und gelten für App, Assistent und Automationen gleich.
- **Die KI hat nicht das letzte Wort.** Antworten folgen einem JSON-Schema und werden erneut geprüft. Ernährungsregeln und Kühlzeiten erzwingt Code. Der Assistent liest mit der Sitzung der Person; Löschen und größere Änderungen brauchen eine signierte Bestätigung durch einen Klick.
- **Uploads laufen am Server vorbei.** Der Browser lädt in Teilen direkt zu OneDrive.
- **Keine Edge Functions.** Next.js-Routen decken alles ab; ein zweiter Ausführungsort brächte nur Pflegeaufwand.

## Informationsarchitektur
Übersicht, Aufgaben, Kalender, Ziele (mit Gewohnheiten), Einkaufsliste (mit Supermarktmodus), Vorrat, Rezepte (mit Kochmodus), Meal Prep (mit Sonntagsmodus), Fitness (mit Live-Training), Reisen, Wünsche, Erinnerungen (Zeitleiste, Alben, Journal), Finanzen, KI-Assistent, Mitteilungen, Einstellungen.

## Zielmodul
Alle Prozentwerte entstehen in `src/lib/domain/goals.ts`, einer reinen Funktion ohne Uhr und Datenbank. Dashboard, Übersicht, Rückblicke, PDF und Assistent rufen dieselbe Berechnung auf. Die KI erhält fertige Zahlen; enthält ihr Rückblickstext eine Prozentangabe, wird er verworfen und durch den eigenen Text ersetzt.

Jahresstand = gewichteter Mittelwert der Bereiche, Bereich = gewichteter Mittelwert seiner Ziele (1, 2, 3). Nicht gezählt: Wochenobergrenzen, Visionen ohne Zielwert und Zustimmung, Archiviertes, Ziele ohne gültigen Zielwert und Ziele, die noch nicht beide freigegeben haben. Warum ein Ziel fehlt, steht unter „Wie wird das berechnet?“.

## Ordner
| Pfad | Inhalt |
| --- | --- |
| `src/app/(auth)`, `src/app/(app)` | Seiten vor und nach der Anmeldung |
| `src/app/api` | Serverendpunkte, alle über `route()` mit Fehlerbehandlung und Herkunftsprüfung |
| `src/components/editors.tsx` | Alle Bearbeitungsformulare an einem Ort |
| `src/components/modules` | Je Bereich eine Datei |
| `src/lib/domain` | Reine, getestete Logik |
| `src/lib/server` | Nur Server: KI, OneDrive, Mitteilungen, Automationen |
| `supabase/migrations` | Schema, Regeln, Funktionen |
