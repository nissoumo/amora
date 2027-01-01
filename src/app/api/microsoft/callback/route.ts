import { cookies } from 'next/headers';
import { appUrl, HttpError, readState, requireUser } from '@/lib/server/http';
import { finishConnect } from '@/lib/server/microsoft';
export async function GET(req: Request) {
  const back = (q: string) => Response.redirect(`${appUrl()}/einstellungen?${q}#verbindungen`, 302);
  try {
    const u = await requireUser(), p = new URL(req.url).searchParams, jar = await cookies(), s = readState<{ verifier: string; nonce: string; userId: string }>(jar.get('oura_ms')?.value ?? ''); jar.delete({ name: 'oura_ms', path: '/api/microsoft' });
    if (p.get('state') !== s.nonce || s.userId !== u.userId) throw new HttpError(400, 'Die Rückkehr von Microsoft gehört nicht zu dieser Sitzung.'); if (!p.get('code')) throw new HttpError(400, 'Die Verbindung wurde abgebrochen.');
    const { data: h } = await u.sb.from('households').select('onedrive_root').eq('id', u.householdId).single(); await finishConnect(p.get('code')!, s.verifier, { householdId: u.householdId, userId: u.userId, root: h?.onedrive_root ?? 'AMORA' });
    await u.admin.from('audit_logs').insert({ household_id: u.householdId, actor_id: u.userId, action: 'onedrive_verbunden' }); return back('onedrive=ok');
  } catch (e) { console.error('[onedrive]', e instanceof Error ? e.message : ''); return back(`fehler=${encodeURIComponent(e instanceof HttpError ? e.message : 'Die Verbindung zu OneDrive ist fehlgeschlagen.')}`); }
}
