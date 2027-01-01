import 'server-only';
import { adminClient } from '../supabase/server';
import { appUrl, decrypt, encrypt, env, HttpError } from './http';

/** Kleinste nötige Rechte: Dateien der angemeldeten Person lesen/schreiben (inkl. mit ihr geteilter Ordner) und offline erneuern */
const SCOPES = 'offline_access User.Read Files.ReadWrite.All', GRAPH = 'https://graph.microsoft.com/v1.0';
const auth = () => `https://login.microsoftonline.com/${env('MICROSOFT_TENANT') ?? 'common'}/oauth2/v2.0`;
export const msReady = () => !!(env('MICROSOFT_CLIENT_ID') && env('MICROSOFT_CLIENT_SECRET'));
const redirect = () => `${appUrl()}/api/microsoft/callback`;
export const authorizeUrl = (state: string, challenge: string) => `${auth()}/authorize?${new URLSearchParams({ client_id: env('MICROSOFT_CLIENT_ID')!, response_type: 'code', redirect_uri: redirect(), scope: SCOPES, state, code_challenge: challenge, code_challenge_method: 'S256', prompt: 'select_account' })}`;
type Token = { access_token: string; refresh_token?: string; expires_in: number };
async function token(p: Record<string, string>): Promise<Token> {
  const r = await fetch(`${auth()}/token`, { method: 'POST', body: new URLSearchParams({ client_id: env('MICROSOFT_CLIENT_ID')!, client_secret: env('MICROSOFT_CLIENT_SECRET')!, scope: SCOPES, ...p }), signal: AbortSignal.timeout(15_000) });
  const j = await r.json(); if (!r.ok) throw new HttpError(502, j.error === 'invalid_grant' ? 'Die OneDrive-Verbindung ist abgelaufen. Bitte verbinde das Konto neu.' : 'Microsoft hat die Anmeldung abgelehnt.'); return j;
}
export async function graph<R = Record<string, unknown>>(access: string, path: string, init: RequestInit & { json?: unknown } = {}): Promise<R> {
  const { json, ...rest } = init;
  for (let i = 0; ; i++) {
    const r = await fetch(path.startsWith('https://graph.microsoft.com/') ? path : GRAPH + path, { ...rest, ...(json ? { body: JSON.stringify(json) } : {}), headers: { authorization: `Bearer ${access}`, ...(json ? { 'content-type': 'application/json' } : {}) }, signal: AbortSignal.timeout(20_000) });
    if ((r.status === 429 || r.status === 503) && i < 2) { await new Promise((ok) => setTimeout(ok, Math.min(8, +(r.headers.get('retry-after') ?? 2)) * 1000)); continue; }
    if (r.status === 204) return {} as R; const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new HttpError(r.status === 404 ? 404 : 502, r.status === 404 ? 'Die Datei gibt es in OneDrive nicht mehr.' : `OneDrive meldet: ${j.error?.code ?? r.status}`); return j as R;
  }
}
const cache = new Map<string, { t: string; exp: number }>();
export async function accessFor(connectionId: string) {
  const hit = cache.get(connectionId); if (hit && hit.exp > Date.now() + 60_000) return hit.t;
  const db = adminClient(); const { data: s } = await db.from('integration_secrets').select('ciphertext').eq('connection_id', connectionId).single(); if (!s) throw new HttpError(409, 'OneDrive ist nicht verbunden.');
  try {
    const t = await token({ grant_type: 'refresh_token', refresh_token: decrypt(s.ciphertext) });
    if (t.refresh_token) await db.from('integration_secrets').update({ ciphertext: encrypt(t.refresh_token), updated_at: new Date().toISOString() }).eq('connection_id', connectionId);
    cache.set(connectionId, { t: t.access_token, exp: Date.now() + t.expires_in * 1000 }); await db.from('integration_connections').update({ status: 'verbunden', last_error: null }).eq('id', connectionId).neq('status', 'verbunden'); return t.access_token;
  } catch (e) { await db.from('integration_connections').update({ status: 'fehler', last_error: e instanceof Error ? e.message : 'unbekannt' }).eq('id', connectionId); throw e; }
}
/** Gemeinsame Verbindung des Haushalts. Beide nutzen denselben AMORA-Ordner. */
export async function connection(householdId: string, driveId?: string) {
  let q = adminClient().from('integration_connections').select('*').eq('household_id', householdId).eq('provider', 'microsoft'); if (driveId) q = q.eq('drive_id', driveId);
  const { data } = await q.order('created_at').limit(1).maybeSingle(); if (!data) throw new HttpError(409, 'OneDrive ist noch nicht verbunden.'); return { ...data, token: await accessFor(data.id) };
}
type Item = { id: string; name: string; webUrl: string; parentReference: { driveId: string } };
async function folder(tk: string, drive: string, parent: string, name: string): Promise<Item> {
  const r = await fetch(`${GRAPH}/drives/${drive}/items/${parent}:/${encodeURIComponent(name)}`, { headers: { authorization: `Bearer ${tk}` } }); if (r.ok) return r.json();
  return graph<Item>(tk, `/drives/${drive}/items/${parent}/children`, { method: 'POST', json: { name, folder: {}, '@microsoft.graph.conflictBehavior': 'replace' } }).catch(async () => graph<Item>(tk, `/drives/${drive}/items/${parent}:/${encodeURIComponent(name)}`));
}
export async function ensurePath(c: { token: string; drive_id: string | null; root_item_id: string | null }, parts: string[]) { let id = c.root_item_id!; for (const p of parts) id = (await folder(c.token, c.drive_id!, id, p)).id; return id; }
export const MONTHS = ['01-Januar', '02-Februar', '03-Maerz', '04-April', '05-Mai', '06-Juni', '07-Juli', '08-August', '09-September', '10-Oktober', '11-November', '12-Dezember'];
export async function finishConnect(code: string, verifier: string, w: { householdId: string; userId: string; root: string }) {
  const t = await token({ grant_type: 'authorization_code', code, redirect_uri: redirect(), code_verifier: verifier }); if (!t.refresh_token) throw new HttpError(502, 'Microsoft hat keinen dauerhaften Zugriff erteilt.');
  const me = await graph<{ userPrincipalName: string }>(t.access_token, '/me?$select=userPrincipalName'), root = await graph<Item>(t.access_token, '/me/drive/root?$select=id,parentReference');
  const drive = root.parentReference.driveId, oura = await folder(t.access_token, drive, root.id, w.root);
  const c = { token: t.access_token, drive_id: drive, root_item_id: oura.id };
  for (const p of ['Erinnerungen', 'Reisen', 'Hochzeit', 'Besondere-Momente', 'Lieblingsbilder']) await ensurePath(c, [p]);
  const db = adminClient(); await db.from('integration_connections').delete().eq('household_id', w.householdId).eq('provider', 'microsoft');
  const r = await db.from('integration_connections').insert({ provider: 'microsoft', household_id: w.householdId, owner_id: w.userId, visibility: 'shared', account_label: me.userPrincipalName, drive_id: drive, root_item_id: oura.id }).select('id').single(); if (r.error) throw new Error(r.error.message);
  const s = await db.from('integration_secrets').insert({ connection_id: r.data.id, ciphertext: encrypt(t.refresh_token) }); if (s.error) throw new Error(s.error.message);
}
