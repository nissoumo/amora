import { SundayPage } from '@/components/modules/mealprep';
import { monday, plus } from '@/lib/dates';
export const metadata = { title: 'Meal Prep am Sonntag' };
export default async function P({ searchParams }: { searchParams: Promise<{ woche?: string }> }) { const w = (await searchParams).woche; return <SundayPage week={w && /^\d{4}-\d\d-\d\d$/.test(w) ? w : plus(monday(), 7)} />; }
