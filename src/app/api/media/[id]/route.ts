import { z } from 'zod';
import { body, HttpError, requireUser, route } from '@/lib/server/http';
import { connection, graph } from '@/lib/server/microsoft';
type Ctx = { params: Promise<{ id: string }> };
const load = async (ctx: Ctx) => { const u = await requireUser(), id = z.uuid().parse((await ctx.params).id); const { data: m } = await u.sb.from('media_items').select('*').eq('id', id).maybeSingle(); if (!m) throw new HttpError(404, 'Diese Erinnerung gibt es nicht.'); return { u, m, c: await connection(u.householdId, m.drive_id) }; };
const SIZE: Record<string, string> = { small: 'medium', large: 'c900x900', hero: 'c2000x2000' };
/** Berechtigung über RLS, danach Umleitung auf eine kurzlebige Microsoft-Adresse. Es wird keine Adresse gespeichert. */
export const GET = route(async (req, ctx: Ctx) => {
  const { m, c } = await load(ctx), s = new URL(req.url).searchParams.get('size') ?? 'large', base = `/drives/${m.drive_id}/items/${m.item_id}`; let url: string | undefined;
  if (s === 'original') url = (await graph<Record<string, string>>(c.token, `${base}?select=id,@microsoft.graph.downloadUrl`))['@microsoft.graph.downloadUrl'];
  else { const k = SIZE[s] ?? SIZE.large; url = (await graph<Record<string, { url: string }>>(c.token, `${base}/thumbnails/0?select=${k}`))[k]?.url; }
  if (!url) throw new HttpError(404, 'Für diese Datei gibt es noch keine Vorschau.'); return new Response(null, { status: 302, headers: { location: url, 'cache-control': 'private, max-age=1200' } });
});
/** Endgültiges Löschen der Originaldatei, nur mit ausdrücklicher Bestätigung */
export const DELETE = route(async (req, ctx: Ctx) => {
  await body(req, z.object({ confirm: z.literal('ENDGÜLTIG', 'Die Bestätigung fehlt.') })); const { u, m, c } = await load(ctx);
  await graph(c.token, `/drives/${m.drive_id}/items/${m.item_id}`, { method: 'DELETE' }).catch((e) => { if (!(e instanceof HttpError && e.status === 404)) throw e; });
  const { error } = await u.sb.from('media_items').delete().eq('id', m.id); if (error) throw new Error(error.message); await u.admin.from('audit_logs').insert({ household_id: u.householdId, actor_id: u.userId, action: 'original_geloescht', entity: 'media_items', entity_id: m.id });
});
