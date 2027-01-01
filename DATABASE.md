# Datenbank

76 Tabellen in sechs Migrationen: Kern, Fachtabellen, Zugriff, Funktionen, Plattform, Zielmodul.

## Zugriffsmodell
| Art | Beispiele | Regel |
| --- | --- | --- |
| Mit Sichtbarkeit | tasks, recipes, trips, expenses | gleicher Haushalt **und** (`shared` oder eigene Zeile) |
| Kindtabellen | subtasks, recipe_steps, exercise_sets | Zugriff wie der Elterndatensatz |
| Persönlich | user_preferences, push_subscriptions, notifications | nur die eigene Person |
| Haushalt, nur lesen | ai_usage, automation_runs, audit_logs | Server schreibt |
| Nur Server | integration_secrets, household_invitations, rate_limits | keine Rechte für Angemeldete |

Nur die Eigentümerin oder der Eigentümer ändert die Sichtbarkeit (Trigger `guard`). Standardmäßig privat: Training, Körpermaße, Trainingspläne, Erinnerungen, Gespräche mit dem Assistenten, Importentwürfe. Ein Haushalt hat höchstens zwei Mitglieder (Trigger `max_two`).

## Wichtige Funktionen
| Funktion | Zweck |
| --- | --- |
| `sync_meal_plan_shopping` | Plan in Einkaufsliste, ohne Doppelungen; Erledigtes bleibt |
| `finish_shopping` | Erledigtes in den Vorrat |
| `claim_run` | Automation je Zeitfenster genau einmal, bei Fehlern bis zu dreimal |
| `release_account` | Kontolöschung: Privates weg, Gemeinsames an die andere Person |

Datum und Uhrzeit von Aufgaben und Terminen sind Berliner Ortszeit; umgerechnet wird erst beim Erinnern, damit die Zeitumstellung nichts verschiebt.

Neue Tabelle mit Sichtbarkeit: in Migration 3 in `owned` aufnehmen, in `tests/db/rls.test.ts` eintragen (der Test schlägt sonst fehl), `npm run db:types`.

## Zielmodul (Migration 6)
- `goals` gehört zu einem Jahr (`goal_periods`) und einem Bereich (`goal_categories`). Zielwerte stehen in `goal_targets`; Änderungen an Zielwert und Gewicht landen in den Verlaufstabellen, damit frühere Monate richtig bleiben.
- `goal_progress_entries` ist die einzige Quelle für Zählziele. Automatische Einträge tragen `source_table` und `source_id`, pro Ziel eindeutig. Ändert oder löscht jemand die Aktivität, folgt der Eintrag. Von Hand lassen sich keine automatischen Einträge anlegen.
- **Sichtbarkeit:** Bei Zielen, die jede Person für sich zählt, entscheidet allein `goal_participants.share`. Einträge aus privaten Aktivitäten sind `is_private`, bleiben bei der Person und zählen gemeinsam nicht mit.
- `outings` bekommt Datensätze aus Terminen und Reisen mit „Gemeinsamer Ausflug“. `app.outing_limit` prüft die Wochenobergrenze unter einer Sperre je Haushalt, nur für neue Planung.
- `future_letter_bodies` ist bis `opens_on` für niemanden lesbar, auch nicht für die schreibende Person.
- Rückblicke und Momentaufnahmen schreibt nur der Server; änderbar ist allein die Notiz.
