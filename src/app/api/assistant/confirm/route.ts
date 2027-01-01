import { z } from 'zod';
import { TOOLS } from '@/lib/server/assistant';
import { body, HttpError, limit, readState, requireUser, route } from '@/lib/server/http';
export const maxDuration = 300;
/** Führt eine vorgelegte Aktion aus. Der Inhalt ist signiert; das Modell kann sich selbst nichts bestätigen. */
export const POST = route(async (req) => {
  const u = await requireUser(); await limit(`confirm:${u.userId}`, 60, 3600); const s = readState<{ tool: string; args: unknown; userId: string; conv: string }>((await body(req, z.object({ token: z.string().max(20_000) }))).token); if (s.userId !== u.userId || !TOOLS[s.tool]) throw new HttpError(403, 'Diese Bestätigung gehört nicht zu dir.');
  const t = TOOLS[s.tool], r = await t.run(u, t.schema.parse(s.args) as never); await u.sb.from('ai_messages').insert({ conversation_id: s.conv, role: 'assistant', content: '', actions: (r.done ? [r.done] : []) as never }); await u.admin.from('audit_logs').insert({ household_id: u.householdId, actor_id: u.userId, action: `assistent_${s.tool}` }); return { done: r.done ?? { text: 'Erledigt' } };
});
