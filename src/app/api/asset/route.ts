import { HttpError, requireUser, route } from '@/lib/server/http';
/** Leitet auf eine 10 Minuten gültige Adresse um. Die Berechtigung prüft Supabase mit der Sitzung der Person. */
export const GET = route(async (req) => {
  const { sb } = await requireUser(); const path = new URL(req.url).searchParams.get('path') ?? '';
  const { data, error } = await sb.storage.from('assets').createSignedUrl(path, 600); if (error || !data) throw new HttpError(404, 'Datei nicht gefunden.');
  return new Response(null, { status: 302, headers: { location: data.signedUrl, 'cache-control': 'private, max-age=540' } });
});
