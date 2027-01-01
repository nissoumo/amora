import { z } from 'zod';
import { body, requireUser, route } from '@/lib/server/http';
import { syncShopping } from '@/lib/server/mealplan';
export const POST = route(async (req) => { const u = await requireUser(); const { plan } = await body(req, z.object({ plan: z.uuid() })); return { count: await syncShopping(u.sb, u.householdId, plan) }; });
