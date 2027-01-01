import { renderToBuffer } from '@react-pdf/renderer';
import type { ReviewStats } from '@/lib/domain/review';
import { HttpError, limit, requireUser, route } from '@/lib/server/http';
import { connection, graph } from '@/lib/server/microsoft';
import { AnnualPdf } from '@/lib/server/annual-pdf';
export const maxDuration = 120;
/** Jahresrückblick als PDF. Liest mit der Sitzung der Person; die Kennzahlen enthalten nur Gemeinsames. */
export const GET = route(async (req) => {
  const u = await requireUser(); await limit(`pdf:${u.userId}`, 10, 3600); const year = +(new URL(req.url).searchParams.get('jahr') ?? 0), [{ data: r }, { data: p }] = await Promise.all([u.sb.from('annual_reviews').select('*').eq('year', year).maybeSingle(), u.sb.from('profiles').select('first_name').order('created_at')]); if (!r) throw new HttpError(404, 'Diesen Jahresrückblick gibt es noch nicht.');
  const s = r.stats as unknown as ReviewStats, photos: string[] = [], add = async (url: string) => { const x = await fetch(url, { signal: AbortSignal.timeout(15_000) }); if (x.ok && /jpe?g|png/.test(x.headers.get('content-type') ?? '')) photos.push(`data:${x.headers.get('content-type')};base64,${Buffer.from(await x.arrayBuffer()).toString('base64')}`); };
  // Fehlt ein Bild, entsteht das PDF trotzdem
  for (const a of s.achievements.filter((x) => x.photo).slice(0, 4)) try { const { data } = await u.sb.storage.from('assets').createSignedUrl(a.photo!, 120); if (data) await add(data.signedUrl); } catch { /* übersprungen */ }
  if (s.photos.length) try { const { data: m } = await u.sb.from('media_items').select('drive_id,item_id').in('id', s.photos.slice(0, 6)).eq('visibility', 'shared'), c = await connection(u.householdId); for (const x of m ?? []) try { const t = await graph<{ c900x900: { url: string } }>(c.token, `/drives/${x.drive_id}/items/${x.item_id}/thumbnails/0?select=c900x900`); await add(t.c900x900.url); } catch { /* übersprungen */ } } catch { /* OneDrive nicht verbunden */ }
  const pdf = await renderToBuffer(AnnualPdf({ year, names: (p ?? []).map((x) => x.first_name).join(' & '), s, text: r.text as { rueckblick: string } | null, note: r.note, photos: photos.slice(0, 8) })); return new Response(new Uint8Array(pdf), { headers: { 'content-type': 'application/pdf', 'content-disposition': `attachment; filename="Unser Jahr ${year}.pdf"`, 'cache-control': 'no-store' } });
});
