import { z } from 'zod';
import { aiReady } from '@/lib/server/ai';
import { body, HttpError, limit, requireUser, route } from '@/lib/server/http';
import { aiDraft, fromUrl, isInstagram } from '@/lib/server/recipes';
export const maxDuration = 120;
const In = z.object({ url: z.url({ protocol: /^https?$/, error: 'Bitte gib eine vollständige Adresse ein.' }).optional(), text: z.string().max(30_000).optional(), images: z.array(z.string().regex(/^data:image\/(jpeg|png|webp);base64,/)).max(8).optional(), video: z.boolean().optional() });
/** Liefert nur einen Entwurf. Gespeichert wird erst nach Prüfung durch die Person. */
export const POST = route(async (req) => {
  const u = await requireUser(); await limit(`import:${u.userId}`, 30, 3600); const b = await body(req, In, 12_000_000);
  const kind = b.video ? 'video' : b.images?.length ? 'bild' : b.text?.trim() ? 'text' : b.url ? (isInstagram(b.url) ? 'instagram' : 'web') : null; if (!kind) throw new HttpError(400, 'Gib einen Link, Text oder ein Bild an.');
  try {
    const draft = b.images?.length || b.text?.trim() ? await aiDraft(u, { text: b.text, images: b.images, source: kind }) : await fromUrl(u, b.url!, aiReady());
    await u.sb.from('recipe_imports').insert({ kind, source_url: b.url ?? null, status: 'pruefen', draft, visibility: 'private', household_id: u.householdId, owner_id: u.userId });
    return { draft, kind };
  } catch (e) { if (e instanceof HttpError) await u.sb.from('recipe_imports').insert({ kind, source_url: b.url ?? null, status: 'fehlgeschlagen', error: e.message, visibility: 'private', household_id: u.householdId, owner_id: u.userId }); throw e; }
});
