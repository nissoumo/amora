import { fmt, relDay } from '../dates';
import { wort } from '../utils';
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
export type DayFacts = { tasks: number; overdue: number; events: { title: string; time: string | null }[]; shopOpen: number; shopDone: number; prepDay: string | null; today: string; next?: { title: string; date: string } | null };
/** Tageszusammenfassung ausschließlich aus vorhandenen Daten. */
export function daySummary(f: DayFacts): string {
  const s: string[] = [];
  s.push(f.tasks === 0 ? 'Heute steht keine Aufgabe an.' : `Heute ${f.tasks === 1 ? 'steht eine Aufgabe' : `stehen ${wort(f.tasks)} Aufgaben`} an.`);
  if (f.overdue) s.push(`${cap(wort(f.overdue))} ${f.overdue === 1 ? 'ist' : 'sind'} noch von früher offen.`);
  if (f.events.length) { const e = f.events[0]; s.push(`${e.time ? `Um ${e.time.slice(0, 5)} Uhr: ` : 'Im Kalender: '}${e.title}${f.events.length > 1 ? ` und ${wort(f.events.length - 1)} ${f.events.length === 2 ? 'weiterer Termin' : 'weitere Termine'}` : ''}.`); }
  const all = f.shopOpen + f.shopDone;
  if (all) s.push(f.shopOpen === 0 ? 'Eure Einkaufsliste ist vollständig abgehakt.' : f.shopDone / all >= 0.7 ? 'Eure Einkaufsliste ist fast vollständig.' : `Auf der Einkaufsliste ${f.shopOpen === 1 ? 'fehlt noch ein Produkt' : `fehlen noch ${wort(f.shopOpen)} Produkte`}.`);
  if (f.prepDay) s.push(f.prepDay === f.today ? 'Heute ist Meal Prep.' : `Für ${fmt(f.prepDay, 'EEEE')} ist euer Meal Prep geplant.`);
  if (!f.events.length && f.next) s.push(`Als Nächstes: ${f.next.title}, ${relDay(f.next.date)}.`);
  return s.slice(0, 4).join(' ');
}
