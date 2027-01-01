# Inbetriebnahme

Reihenfolge einhalten; Schritte 1 bis 3 genügen für eine nutzbare App.

## 1. Supabase
1. Neues Projekt anlegen, Region Frankfurt (`eu-central-1`).
2. Migrationen einspielen: `npx supabase login`, `npx supabase link --project-ref <ref>`, `npx supabase db push`. Alternativ die sechs Dateien aus `supabase/migrations` der Reihe nach im SQL-Editor ausführen.
3. Authentication → Sign In / Providers: E-Mail aktiv lassen, **neue Registrierungen abschalten**. Konten legt nur der Server an.
4. Authentication → URL Configuration: Site URL = eure Domain, Redirect URL = `https://eure-domain.de/passwort`.
5. Project Settings → API: Adresse, anon/publishable key und service_role/secret key notieren.

## 2. Hostinger
Laut Hostinger-Dokumentation (Stand 01.01.2027) laufen Next.js-Apps auf Web- und Cloud-Tarifen mit Node 18 bis 24; AMORA braucht mindestens Node 20.9.
1. Projekt in ein **privates** GitHub-Repository laden.
2. hPanel → Websites → Node.js Web App → GitHub verbinden, Repository wählen.
3. Framework Next.js, Node 22, Build `npm run build`.
4. Umgebungsvariablen aus `.env.example` eintragen (mindestens den Pflichtteil), dann bereitstellen.
5. `https://eure-domain.de/api/health` muss `{"ok":true}` zeigen.

Jeder Push auf den verbundenen Branch stellt neu bereit. `.github/workflows/ci.yml` prüft zusätzlich Lint, Typen, Tests und Build.

## 3. Haushalt einrichten
1. `/einrichten` öffnen, `SETUP_TOKEN` eingeben, erstes Konto anlegen. Die Seite ist danach wirkungslos; entfernt `SETUP_TOKEN` trotzdem.
2. Einstellungen → Zuhause → Einladung erstellen, Link weitergeben.
3. Titelbild, Wetterort und Ernährung einstellen.
4. Kalender: „Unsere Hochzeit“ eintragen und „Countdown auf der Übersicht“ einschalten.

## 4. Zeitpläne
`supabase/cron.sql` im SQL-Editor ausführen, vorher Domain und `CRON_SECRET` einsetzen. Kontrolle: nach fünf Minuten in `cron.job_run_details`, später unter Einstellungen → Automatisch.

## 5. OpenAI
API-Schlüssel auf platform.openai.com erzeugen, dort ein Ausgabenlimit setzen, `OPENAI_API_KEY` eintragen, neu bereitstellen. Modelle sind über `OPENAI_MODEL` und `OPENAI_MODEL_CHAT` wählbar. Bei anderen Modellen `OPENAI_PRICES` setzen, sonst rechnet AMORA vorsichtig zu hoch.

## 6. OneDrive
1. portal.azure.com → Microsoft Entra ID → App-Registrierungen → Neu. Kontotypen: Organisationen **und persönliche Microsoft-Konten**.
2. Umleitungs-URI, Typ Web: `https://eure-domain.de/api/microsoft/callback`.
3. API-Berechtigungen → Microsoft Graph → Delegiert: `User.Read`, `Files.ReadWrite.All`, `offline_access`.
4. Zertifikate & Geheimnisse → neues Geheimnis; **Wert** kopieren, Ablaufdatum in den Kalender.
5. `MICROSOFT_CLIENT_ID` und `MICROSOFT_CLIENT_SECRET` eintragen, neu bereitstellen, in den Einstellungen verbinden. Eine Person verbindet, beide nutzen.

## 7. Push und E-Mail
`npm run vapid`, drei `VAPID_`-Werte eintragen, neu bereitstellen. Auf jedem Gerät unter Einstellungen → Mitteilungen aktivieren. iPhone: AMORA zuerst über Safari → Teilen → Zum Home-Bildschirm installieren und von dort öffnen. E-Mail: `SMTP_URL` und `MAIL_FROM`.

## Nach der Inbetriebnahme prüfen
- [ ] Zwei Geräte nebeneinander: Ein neues Produkt erscheint sofort (Realtime)
- [ ] Titelbild hochladen und sehen (Storage)
- [ ] Foto hochladen, in OneDrive unter `AMORA/Erinnerungen/Jahr/Monat` finden
- [ ] Woche planen lassen, Kosten erscheinen in den Einstellungen
- [ ] Erinnerung in zehn Minuten anlegen, Push kommt an

## Update einer bestehenden Installation auf das Zielmodul
1. Backup der Datenbank anlegen (Supabase, Database, Backups).
2. `npx supabase db push` spielt nur `20270102000006_goals.sql` ein. Vorhandene Ziele, Etappen, Termine und Reisen bleiben unverändert. Erst danach den neuen Stand auf Hostinger bereitstellen.
3. Es gibt **keine neuen Umgebungsvariablen** und **keinen neuen Cron-Eintrag**. Der vorhandene Fünf-Minuten-Aufruf aus `supabase/cron.sql` übernimmt: Momentaufnahmen täglich, Wochenrückblick sonntags 19:00, Monatsrückblick am letzten Sonntag, Jahresrückblick am 31. Dezember, Briefe am Öffnungstag, Dehn-Erinnerung zur eingestellten Zeit. Alle Zeiten gelten für Europe/Berlin.
4. Eine Person öffnet „Ziele“ und geht die 31 Vorschläge durch. Die andere setzt danach ihre eigenen Freigaben unter „Ziele, Freigaben“.

Interne Schlüssel heißen weiterhin `oura-*`, damit offline gespeicherte Daten erhalten bleiben. Ein vorhandener OneDrive-Ordner behält seinen Namen.
