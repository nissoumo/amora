import crypto from 'node:crypto';
import { cookies } from 'next/headers';
import { HttpError, requireUser, route, signState } from '@/lib/server/http';
import { authorizeUrl, msReady } from '@/lib/server/microsoft';
export const GET = route(async () => {
  const u = await requireUser(); if (!msReady()) throw new HttpError(503, 'MICROSOFT_CLIENT_ID und MICROSOFT_CLIENT_SECRET fehlen in der Serverumgebung.');
  const verifier = crypto.randomBytes(48).toString('base64url'), nonce = crypto.randomUUID(); (await cookies()).set('oura_ms', signState({ verifier, nonce, userId: u.userId }), { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', maxAge: 600, path: '/api/microsoft' });
  return Response.redirect(authorizeUrl(nonce, crypto.createHash('sha256').update(verifier).digest('base64url')), 302);
});
