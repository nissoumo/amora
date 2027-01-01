import { z } from 'zod';
import type { ResponseInputContent } from 'openai/resources/responses/responses';
import { structured, untrusted, UNTRUSTED_RULE } from '@/lib/server/ai';
import { body, HttpError, limit, requireUser, route } from '@/lib/server/http';
import { connection, graph } from '@/lib/server/microsoft';
import { fmt } from '@/lib/dates';
export const maxDuration = 120;
/** Monatstext aus Bildunterschriften und Einträgen. Bilder nur nach Einwilligung UND einzelner Auswahl. */
export const POST = route(async (req) => {
  const u = await requireUser(); await limit(`summary:${u.userId}`, 10, 3600); const b = await body(req, z.object({ month: z.string().regex(/^\d{4}-\d{2}-01$/), media: z.array(z.uuid()).max(6).default([]) })); const next = new Date(`${b.month}T00:00:00Z`); next.setUTCMonth(next.getUTCMonth() + 1);
  const [e, m, g] = await Promise.all([u.sb.from('memory_entries').select('kind,body').eq('month', b.month).eq('visibility', 'shared').neq('kind', 'zusammenfassung'), u.sb.from('media_items').select('caption,place,taken_at').eq('visibility', 'shared').is('removed_at', null).gte('taken_at', `${b.month}T00:00:00Z`).lt('taken_at', next.toISOString()).not('caption', 'is', null).limit(60), u.sb.from('goals').select('title').eq('visibility', 'shared').gte('completed_at', b.month).lt('completed_at', next.toISOString())]);
  if (!e.data?.length && !m.data?.length && !b.media.length) throw new HttpError(422, 'Für diesen Monat gibt es noch keine Bildunterschriften oder Einträge.');
  const images: ResponseInputContent[] = [];
  if (b.media.length) {
    const { data: p } = await u.sb.from('user_preferences').select('ai_photo_consent').single(); if (!p?.ai_photo_consent) throw new HttpError(403, 'Bilder werden nur nach deiner Einwilligung in den Einstellungen ausgewertet.');
    const { data: sel } = await u.sb.from('media_items').select('drive_id,item_id').in('id', b.media).eq('kind', 'foto').eq('visibility', 'shared'); for (const s of sel ?? []) { const c = await connection(u.householdId, s.drive_id), t = await graph<{ c900x900: { url: string } }>(c.token, `/drives/${s.drive_id}/items/${s.item_id}/thumbnails/0?select=c900x900`), r = await fetch(t.c900x900.url); images.push({ type: 'input_image', detail: 'low', image_url: `data:image/jpeg;base64,${Buffer.from(await r.arrayBuffer()).toString('base64')}` }); }
  }
  const { text } = await structured(u, { feature: 'monatsrueckblick', schema: z.object({ text: z.string() }), system: `Du schreibst für ein Paar einen warmen, schlichten Monatsrückblick auf Deutsch, 80 bis 140 Wörter, in der Wir-Form. ${UNTRUSTED_RULE} Nenne nur, was im Material steht. Keine Übertreibungen, keine erfundenen Gefühle oder Orte.`, input: [{ role: 'user', content: [{ type: 'input_text', text: `${fmt(b.month, 'MMMM yyyy')}\n${untrusted('erinnerungen', JSON.stringify({ eintraege: e.data, bilder: m.data, erreichte_ziele: g.data }))}` }, ...images] }] });
  const { error } = await u.sb.from('memory_entries').insert({ month: b.month, kind: 'zusammenfassung', body: text, household_id: u.householdId, owner_id: u.userId }); if (error) throw new Error(error.message); return { text };
});
