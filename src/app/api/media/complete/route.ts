import { z } from 'zod';
import { body, HttpError, requireUser, route } from '@/lib/server/http';
import { connection, graph } from '@/lib/server/microsoft';
type I = { id: string; name: string; size: number; file?: { mimeType: string }; image?: { width: number; height: number }; video?: { width: number; height: number }; parentReference: { driveId: string; path: string } };
export const POST = route(async (req) => {
  const u = await requireUser(), b = await body(req, z.object({ itemId: z.string().max(200), taken: z.iso.datetime({ offset: true }), visibility: z.enum(['shared', 'private']), album: z.uuid().nullish(), caption: z.string().max(1000).nullish() })), c = await connection(u.householdId);
  // Angaben stammen von OneDrive selbst; nur Dateien unterhalb des AMORA-Ordners werden angenommen
  const [i, root] = await Promise.all([graph<I>(c.token, `/drives/${c.drive_id}/items/${encodeURIComponent(b.itemId)}`), graph<{ name: string; parentReference: { path: string } }>(c.token, `/drives/${c.drive_id}/items/${c.root_item_id}`)]);
  if (!decodeURIComponent(i.parentReference.path).startsWith(`${decodeURIComponent(root.parentReference.path)}/${root.name}`) || !/^(image|video)\//.test(i.file?.mimeType ?? '')) throw new HttpError(400, 'Diese Datei gehört nicht zu euren Erinnerungen.');
  const { data, error } = await u.sb.from('media_items').upsert({ drive_id: c.drive_id!, item_id: i.id, name: i.name, kind: i.file!.mimeType.startsWith('video') ? 'video' : 'foto', mime: i.file!.mimeType, size: i.size, width: i.image?.width ?? i.video?.width ?? null, height: i.image?.height ?? i.video?.height ?? null, taken_at: b.taken, caption: b.caption ?? null, visibility: b.visibility, household_id: u.householdId, owner_id: u.userId }, { onConflict: 'drive_id,item_id' }).select('id').single(); if (error) throw new Error(error.message);
  if (b.album) await u.sb.from('album_media').insert({ album_id: b.album, media_id: data.id }); return { id: data.id };
});
