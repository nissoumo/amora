import { limit, requireUser, route } from '@/lib/server/http';
import { connection, graph } from '@/lib/server/microsoft';
export const maxDuration = 120;
type D = { id: string; name: string; size: number; deleted?: object; file?: { mimeType: string }; photo?: { takenDateTime?: string }; image?: { width: number; height: number }; video?: { width: number; height: number }; fileSystemInfo?: { createdDateTime: string } };
/** Liest Änderungen im AMORA-Ordner ein (Delta). Dateien bleiben in OneDrive, gespeichert werden nur Angaben dazu. */
export const POST = route(async () => {
  const u = await requireUser(); await limit(`ms-sync:${u.householdId}`, 20, 3600); const c = await connection(u.householdId); let url = c.sync_cursor ?? `/drives/${c.drive_id}/items/${c.root_item_id}/delta?$select=id,name,size,file,photo,image,video,deleted,fileSystemInfo`, n = 0;
  for (let p = 0; p < 40; p++) {
    const r = await graph<{ value: D[]; '@odata.nextLink'?: string; '@odata.deltaLink'?: string }>(c.token, url);
    const gone = r.value.filter((x) => x.deleted).map((x) => x.id); if (gone.length) await u.admin.from('media_items').delete().eq('household_id', u.householdId).eq('drive_id', c.drive_id!).in('item_id', gone);
    const rows = r.value.filter((x) => !x.deleted && /^(image|video)\//.test(x.file?.mimeType ?? '')).map((x) => ({ household_id: u.householdId, owner_id: u.userId, visibility: 'shared' as const, drive_id: c.drive_id!, item_id: x.id, name: x.name, kind: x.file!.mimeType.startsWith('video') ? ('video' as const) : ('foto' as const), mime: x.file!.mimeType, size: x.size, taken_at: x.photo?.takenDateTime ?? x.fileSystemInfo?.createdDateTime ?? new Date().toISOString(), width: x.image?.width ?? x.video?.width ?? null, height: x.image?.height ?? x.video?.height ?? null }));
    // vorhandene Einträge behalten Bildunterschrift, korrigiertes Datum und Sichtbarkeit
    if (rows.length) { const { data, error } = await u.admin.from('media_items').upsert(rows, { onConflict: 'drive_id,item_id', ignoreDuplicates: true }).select('id'); if (error) throw new Error(error.message); n += data.length; }
    url = r['@odata.nextLink'] ?? r['@odata.deltaLink'] ?? url; await u.admin.from('integration_connections').update({ sync_cursor: url, last_sync_at: new Date().toISOString() }).eq('id', c.id); if (!r['@odata.nextLink']) break;
  } return { added: n };
});
