# AMORA – Unser gemeinsames Leben

Private App für genau zwei Personen. Next.js 16, React 19, TypeScript, Tailwind 4, Supabase.

| Dokument | Inhalt |
| --- | --- |
| [DEPLOYMENT.md](DEPLOYMENT.md) | Supabase, OpenAI, OneDrive, Push, Zeitpläne, Hostinger: Schritt für Schritt |
| [PROGRESS.md](PROGRESS.md) | Was fertig ist, was geprüft wurde, was offen ist |
| [ARCHITECTURE.md](ARCHITECTURE.md) | Aufbau und Entscheidungen |
| [DATABASE.md](DATABASE.md) | Schema und Zugriffsregeln |
| [SECURITY.md](SECURITY.md) | Schutzmaßnahmen, Backup, bekannte Grenzen |
| [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md) | Farben, Schrift, Bausteine |

## Lokal starten
```bash
npm install
cp .env.example .env.local   # Werte eines Supabase-Projekts eintragen
npm run dev                  # http://localhost:3000/einrichten
```

## Testen
```bash
npm run lint && npm run typecheck && npm test   # ohne Dienste
```
Datenbank- und Oberflächentests brauchen den lokalen Teststapel (Postgres 16 plus die Release-Binaries von [PostgREST](https://github.com/PostgREST/postgrest/releases) und [Supabase Auth](https://github.com/supabase/auth/releases), kein Docker):
```bash
export PGRST_BIN=/pfad/postgrest GOTRUE_DIR=/pfad/auth
node scripts/local/env.mjs          # überschreibt .env.local mit lokalen Testschlüsseln
scripts/local/stack.sh              # legt die Datenbank jedes Mal neu an
npm run test:db
npm run build && scripts/local/stack.sh && npm run test:e2e
```
`node scripts/local/seed.mjs` legt Beispieldaten an und verweigert alles außer localhost. `npm run db:types` erzeugt die TypeScript-Typen aus der Datenbank.
