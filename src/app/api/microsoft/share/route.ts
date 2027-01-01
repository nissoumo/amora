import { z } from 'zod';
import { body, HttpError, limit, requireUser, route } from '@/lib/server/http';
import { connection, graph } from '@/lib/server/microsoft';
/** Gibt den AMORA-Ordner zusätzlich direkt in OneDrive für das andere Microsoft-Konto frei. */
export const POST = route(async (req) => {
  const u = await requireUser(); await limit(`ms-share:${u.userId}`, 5, 3600); const { email } = await body(req, z.object({ email: z.email('Bitte gib eine gültige E-Mail-Adresse ein.') })); const c = await connection(u.householdId); if (c.owner_id !== u.userId) throw new HttpError(403, 'Freigeben kann nur die Person, deren OneDrive verbunden ist.');
  await graph(c.token, `/drives/${c.drive_id}/items/${c.root_item_id}/invite`, { method: 'POST', json: { recipients: [{ email }], roles: ['write'], requireSignIn: true, sendInvitation: true, message: 'Unser gemeinsamer AMORA-Ordner' } });
});
