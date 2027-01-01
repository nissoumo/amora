# Sicherheit und Datenschutz

- **Zugang:** keine öffentliche Registrierung. Erstes Konto mit `SETUP_TOKEN`, zweites per Einladung (an die E-Mail gebunden, sieben Tage, einmalig, nur als Hash gespeichert).
- **Trennung:** Row Level Security auf jeder Tabelle. Tests prüfen jede Tabelle mit Sichtbarkeit einzeln, dazu Export, Mitteilungen und Assistent.
- **Geheimnisse:** nur in Serverumgebung. OneDrive-Tokens sind mit AES-256-GCM verschlüsselt und für Angemeldete nicht lesbar.
- **OAuth:** PKCE, einmaliger Zustand, an die Person gebunden. Rechte: `User.Read`, `Files.ReadWrite.All` (nötig, damit auch ein mit dir geteilter Ordner nutzbar ist), `offline_access`.
- **Medien:** jede Anfrage prüft die Berechtigung und leitet auf eine kurzlebige Adresse um. Gespeichert werden nur Kennungen.
- **Import:** interne Adressen sind gesperrt, auch nach Weiterleitungen. Keine Anmeldung bei Instagram, keine Umgehung von Sperren.
- **Fremdinhalte** gelten für die KI als Daten. Löschen und größere Änderungen brauchen einen Klick.
- **Fotos** gehen nur nach Einwilligung und Einzelauswahl an OpenAI. Anfragen laufen mit `store: false`.
- **Missbrauchsschutz:** Mengenbegrenzung je Person, KI-Monatslimit, Herkunftsprüfung, CSP, HSTS, `noindex`.
- **Protokolle** enthalten keine Inhalte.

## Ziele
- Gemeinsame Diagramme, Rückblicke, PDF und Export werden ausschließlich aus Geteiltem berechnet. Der Export läuft mit den Rechten der angemeldeten Person.
- Als „besonders persönlich“ markierte Ziele erscheinen nie mit Titel in Mitteilungen, Rückblicken oder automatischen KI-Texten. Fragt jemand den Assistenten selbst danach, darf er auf die für diese Person sichtbaren Ziele zugreifen.
- Zurückgezogene Freigaben wirken sofort. Bereits erstellte Rückblicke behalten ihre damaligen gemeinsamen Summen.

## Bekannte Grenzen
- Wer direkten Zugriff auf das verbundene OneDrive-Konto hat, sieht dort auch in AMORA als privat markierte Dateien.
- Wird ein Eintrag nachträglich privat, bleibt ein bereits hochgeladenes Bild am gemeinsamen Speicherort. Die andere Person sieht es in der App nicht mehr, könnte es mit der alten Adresse aber noch abrufen. Für Überraschungen gleich „Privat“ wählen.
- Die Kalender-Abo-Adresse lässt sich nur durch einen neuen `TOKEN_ENCRYPTION_KEY` zurücksetzen (danach OneDrive neu verbinden).
- Die CSP erlaubt Inline-Skripte, weil Next.js sie für gespeicherte Seiten braucht.
- Das KI-Limit prüft vor jeder Anfrage; eine laufende kann es leicht überschreiten. Setzt zusätzlich ein Limit bei OpenAI.

## Backup
Supabase sichert je nach Tarif automatisch; prüft das im Projekt unter Database → Backups. Unabhängig davon einmal im Monat:
```bash
pg_dump "$SUPABASE_DB_URL" --schema=public --schema=app -Fc -f oura-$(date +%F).dump
```
Dateien im Bucket `assets` sind darin nicht enthalten, Fotos in OneDrive ebenfalls nicht. Jede Person kann ihre Daten unter Einstellungen als JSON laden.
