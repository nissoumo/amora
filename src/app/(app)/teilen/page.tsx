import { redirect } from 'next/navigation';
/** Ziel des Teilen-Menüs (Android). Instagram liefert den Link je nach Version im Feld text oder url. */
export default async function P({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) { const { title, text, url } = await searchParams; redirect(`/rezepte?${new URLSearchParams({ neu: '1', text: [url, text, title].filter(Boolean).join(' ').slice(0, 4000) })}`); }
