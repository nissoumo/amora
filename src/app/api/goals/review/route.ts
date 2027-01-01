import { z } from 'zod';
import { HttpError, body, limit, requireUser, route } from '@/lib/server/http';
import { makeReview } from '@/lib/server/goals';
import { today } from '@/lib/dates';
export const maxDuration = 120;
export const POST = route(async (req) => { const u = await requireUser(); await limit(`review:${u.householdId}`, 20, 3600); const b = await body(req, z.object({ kind: z.enum(['woche', 'monat', 'jahr']), day: z.iso.date() })); if (b.day > today()) throw new HttpError(400, 'Dieser Zeitraum liegt in der Zukunft.'); const s = await makeReview(u.householdId, b.kind, b.day); if (!s) throw new HttpError(404, 'Für dieses Jahr sind noch keine Ziele eingerichtet.'); return { ok: true }; });
