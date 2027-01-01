import Link from 'next/link';
export default function N() { return <main className="grid min-h-dvh place-items-center p-8 text-center"><div><h1 className="display text-5xl">Hier ist nichts</h1><p className="mt-2 text-muted">Diese Seite gibt es nicht.</p><Link href="/" className="mt-5 inline-block rounded-full bg-primary px-6 py-3 font-semibold text-on-primary">Zur Übersicht</Link></div></main>; }
