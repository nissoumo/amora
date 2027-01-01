import OpenAI from 'openai';
import type { ResponseInputItem } from 'openai/resources/responses/responses';
import { z } from 'zod';
import { assertBudget, client, jsonSchema, models, track } from '@/lib/server/ai';
import { system, TOOLS } from '@/lib/server/assistant';
import { body, HttpError, limit, requireUser, route, signState } from '@/lib/server/http';
export const maxDuration = 300;
/** Antwortet als Zeilenstrom (NDJSON): text, action, confirm, error, done */
export const POST = route(async (req) => {
  const u = await requireUser(); await limit(`chat:${u.userId}`, 60, 3600); const b = await body(req, z.object({ conversation: z.uuid().nullish(), message: z.string().trim().min(1, 'Schreib mir etwas.').max(4000) })); const ai = client(); await assertBudget(u.householdId); const model = models().chat;
  let conv = b.conversation ?? null; if (conv) { const { data } = await u.sb.from('ai_conversations').select('id').eq('id', conv).maybeSingle(); if (!data) throw new HttpError(404, 'Dieses Gespräch gibt es nicht.'); } else { const r = await u.sb.from('ai_conversations').insert({ title: b.message.slice(0, 60), visibility: 'private' }).select('id').single(); if (r.error) throw new Error(r.error.message); conv = r.data.id; }
  const [hist, prof] = await Promise.all([u.sb.from('ai_messages').select('role,content').eq('conversation_id', conv).order('created_at', { ascending: false }).limit(20), u.sb.from('profiles').select('id,first_name')]); await u.sb.from('ai_messages').insert({ conversation_id: conv, role: 'user', content: b.message });
  const me = prof.data!.find((p) => p.id === u.userId)!.first_name, partner = prof.data!.find((p) => p.id !== u.userId)?.first_name ?? null, input: ResponseInputItem[] = [...hist.data!.reverse().filter((m) => m.content).map((m) => ({ role: m.role, content: m.content })), { role: 'user' as const, content: b.message }], tools = Object.entries(TOOLS).map(([name, t]) => ({ type: 'function' as const, name, description: t.description, strict: true, parameters: jsonSchema(t.schema) })), enc = new TextEncoder();
  const stream = new ReadableStream({ async start(c) {
    let open = true; const send = (o: object) => { if (open) try { c.enqueue(enc.encode(`${JSON.stringify(o)}\n`)); } catch { open = false; } }; let text = ''; const actions: object[] = []; send({ t: 'start', conversation: conv });
    try {
      for (let step = 0; step < 8; step++) {
        const s = await ai.responses.create({ model, store: false, stream: true, instructions: system({ me, partner }), input, tools, include: ['reasoning.encrypted_content'] }, { signal: req.signal }); let finished = false; const calls: { call_id: string; name: string; arguments: string }[] = [];
        for await (const e of s) { if (e.type === 'response.output_text.delta') { text += e.delta; send({ t: 'text', d: e.delta }); } else if (e.type === 'response.completed' || e.type === 'response.incomplete') { finished = true; await track(u, 'assistent', model, e.response.usage); for (const o of e.response.output) { input.push(o as ResponseInputItem); if (o.type === 'function_call') calls.push(o); } } else if (e.type === 'response.failed' || e.type === 'error') throw new Error('Antwort abgebrochen'); }
        if (!finished) throw new Error('Antwort unvollständig'); if (!calls.length) break; if (text && !text.endsWith('\n')) { text += '\n\n'; send({ t: 'text', d: '\n\n' }); } await assertBudget(u.householdId);
        for (const k of calls) { const t = TOOLS[k.name]; let output: unknown;
          try { if (!t) throw new Error('Unbekanntes Werkzeug'); const a = t.schema.parse(JSON.parse(k.arguments)) as never, q = (await t.confirm?.(a, u)) ?? null; if (q) { const x = { t: 'confirm', text: q, token: signState({ tool: k.name, args: a, userId: u.userId, conv }) }; send(x); output = 'Der Person zur Bestätigung vorgelegt. Noch nicht ausgeführt.'; } else { const r = await t.run(u, a); output = r.result; if (r.done) { actions.push(r.done); send({ t: 'action', ...r.done }); } } } catch (e) { output = `Fehler: ${e instanceof z.ZodError ? 'ungültige Angaben' : e instanceof Error ? e.message : 'unbekannt'}`; }
          input.push({ type: 'function_call_output', call_id: k.call_id, output: `<daten>${JSON.stringify(output).replace(/<\/?daten/gi, '‹daten').slice(0, 40_000)}</daten>` }); }
      }
    } catch (e) { if (!req.signal.aborted) send({ t: 'error', error: e instanceof HttpError ? e.message : e instanceof OpenAI.APIError && e.status === 401 ? 'OpenAI lehnt den Schlüssel ab. Prüfe OPENAI_API_KEY.' : e instanceof OpenAI.APIError && e.status === 429 ? 'OpenAI ist ausgelastet oder das Guthaben ist aufgebraucht.' : 'Die Antwort ist abgebrochen. Bitte versuche es noch einmal.' }); }
    if (text || actions.length) await u.sb.from('ai_messages').insert({ conversation_id: conv, role: 'assistant', content: text.trim(), actions: actions as never }); send({ t: 'done' }); if (open) c.close();
  } });
  return new Response(stream, { headers: { 'content-type': 'application/x-ndjson; charset=utf-8', 'cache-control': 'no-store', 'x-accel-buffering': 'no' } });
});
