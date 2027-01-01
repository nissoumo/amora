import { z } from 'zod';
import { body, HttpError, limit, requireUser, route } from '@/lib/server/http';
import { generatePlan, SLOTS } from '@/lib/server/mealplan';
export const maxDuration = 300;
export const POST = route(async (req) => {
  const u = await requireUser(); await limit(`plan:${u.householdId}`, 20, 3600);
  const b = await body(req, z.object({ week: z.iso.date(), only: z.object({ day: z.number().int().min(0).max(6), slot: z.enum(SLOTS), wish: z.string().max(300).optional() }).optional() }));
  if (new Date(`${b.week}T12:00:00Z`).getUTCDay() !== 1) throw new HttpError(400, 'Eine Woche beginnt am Montag.');
  return { id: await generatePlan(u.sb, { householdId: u.householdId, userId: u.userId, ownerId: u.userId }, b.week, b.only) };
});
