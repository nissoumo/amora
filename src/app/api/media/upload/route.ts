import { z } from 'zod';
import { body, HttpError, limit, requireUser, route } from '@/lib/server/http';
import { connection, ensurePath, graph, MONTHS } from '@/lib/server/microsoft';
const safe = (s: string) => s.normalize('NFC').replace(/["*:<>?/\\|#%\x00-\x1f]/g, '_').replace(/^[.\s]+|[.\s]+$/g, '').slice(0, 120) || 'Datei';
/** Öffnet eine fortsetzbare Upload-Sitzung. Der Browser lädt direkt zu OneDrive, die Datei läuft nicht über unseren Server. */
export const POST = route(async (req) => {
  const u = await requireUser(); await limit(`upload:${u.userId}`, 600, 3600);
  const b = await body(req, z.object({ name: z.string().min(1).max(255), size: z.number().int().min(1).max(20 * 1024 ** 3, 'Die Datei ist größer als 20 GB.'), mime: z.string().regex(/^(image|video)\/[\w.+-]+$/, 'Nur Fotos und Videos sind möglich.'), taken: z.iso.datetime({ offset: true }), target: z.enum(['Erinnerungen', 'Hochzeit', 'Besondere-Momente', 'Lieblingsbilder', 'Reisen']).default('Erinnerungen'), trip: z.uuid().nullish() }));
  const c = await connection(u.householdId); const [y, mo] = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Berlin' }).format(new Date(b.taken)).split('-'); let path: string[] = b.target === 'Erinnerungen' ? ['Erinnerungen', y, MONTHS[+mo - 1]] : [b.target];
  if (b.trip) { const { data: t } = await u.sb.from('trips').select('title').eq('id', b.trip).maybeSingle(); if (!t) throw new HttpError(404, 'Die Reise gibt es nicht.'); path = ['Reisen', safe(t.title)]; }
  const parent = await ensurePath(c, path), r = await graph<{ uploadUrl: string }>(c.token, `/drives/${c.drive_id}/items/${parent}:/${encodeURIComponent(safe(b.name))}:/createUploadSession`, { method: 'POST', json: { item: { '@microsoft.graph.conflictBehavior': 'rename' } } }); return { uploadUrl: r.uploadUrl };
});
