'use client';
import { useState } from 'react';
import { api, errorText } from '@/lib/utils';
import { supabase } from '@/lib/supabase/client';
import { Button, Field, Input } from './ui';
type F = { name: string; label: string; type?: string; auto: string; hint?: string };
const f = { first: { name: 'first_name', label: 'Vorname', auto: 'given-name' }, email: { name: 'email', label: 'E-Mail', type: 'email', auto: 'email' }, pw: { name: 'password', label: 'Passwort', type: 'password', auto: 'current-password' }, pwNew: { name: 'password', label: 'Passwort', type: 'password', auto: 'new-password', hint: 'Mindestens 10 Zeichen' }, house: { name: 'household', label: 'Name eures Zuhauses', auto: 'off' }, code: { name: 'token', label: 'Einrichtungscode', type: 'password', auto: 'off', hint: 'Der Wert von SETUP_TOKEN aus der Serverumgebung' } } satisfies Record<string, F>;
const modes = {
  login: { title: 'Schön, dass du da bist', text: '', button: 'Anmelden', fields: [f.email, f.pw] },
  setup: { title: 'AMORA einrichten', text: 'Lege das erste Konto an. Danach lädst du deine Partnerin oder deinen Partner ein.', button: 'Zuhause anlegen', fields: [f.code, f.house, f.first, f.email, f.pwNew] },
  invite: { title: 'Willkommen zu Hause', text: 'Verwende die E-Mail-Adresse, an die deine Einladung ging.', button: 'Einladung annehmen', fields: [f.first, f.email, f.pwNew] },
  reset: { title: 'Passwort zurücksetzen', text: 'Wir schicken dir einen Link, mit dem du ein neues Passwort vergibst.', button: 'Link senden', fields: [f.email] },
  newpw: { title: 'Neues Passwort', text: '', button: 'Passwort speichern', fields: [f.pwNew] },
};
export function AuthForm({ mode, token }: { mode: keyof typeof modes; token?: string }) {
  const m = modes[mode], [error, setError] = useState(''), [done, setDone] = useState(''), [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true); setError(''); const v = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>; const auth = supabase().auth;
    try {
      if (mode === 'setup') await api('/api/setup', v); if (mode === 'invite') await api('/api/invitations/accept', { ...v, token });
      if (mode === 'reset') { const r = await auth.resetPasswordForEmail(v.email, { redirectTo: `${location.origin}/passwort?neu=1` }); if (r.error) throw r.error; setDone('Wenn es zu dieser Adresse ein Konto gibt, ist der Link unterwegs.'); setBusy(false); return; }
      if (mode === 'newpw') { if (v.password.length < 10) throw new Error('Das Passwort braucht mindestens 10 Zeichen.'); const r = await auth.updateUser({ password: v.password }); if (r.error) throw new Error('Der Link ist abgelaufen. Bitte fordere einen neuen an.'); location.assign('/'); return; }
      const r = await auth.signInWithPassword({ email: v.email, password: v.password }); if (r.error) throw new Error(/invalid/i.test(r.error.message) ? 'E-Mail oder Passwort stimmt nicht.' : 'Die Anmeldung hat nicht geklappt. Bitte versuche es erneut.');
      const to = new URLSearchParams(location.search).get('weiter') ?? '/'; location.assign(/^\/(?![/\\])/.test(to) ? to : '/');
    } catch (x) { setError(errorText(x)); setBusy(false); }
  }
  return <form onSubmit={submit} className="grid gap-4"><div><h1 className="display text-[38px]">{m.title}</h1>{m.text && <p className="mt-2 text-muted">{m.text}</p>}</div>
    {done ? <p role="status" className="rounded-ctl bg-sage-soft p-4">{done}</p> : <>{m.fields.map((x: F) => <Field key={x.name} label={x.label} hint={x.hint}>{(id) => <Input id={id} name={x.name} type={x.type ?? 'text'} autoComplete={x.auto} required minLength={x.auto === 'new-password' ? 10 : undefined} defaultValue={x.name === 'household' ? 'Unser Zuhause' : undefined} />}</Field>)}
      {error && <p role="alert" className="text-sm font-medium text-bad">{error}</p>}<Button type="submit" size="lg" busy={busy}>{m.button}</Button></>}
    {mode === 'login' && <a href="/passwort" className="text-sm font-semibold underline-offset-4 hover:underline">Passwort vergessen?</a>}{mode === 'reset' && <a href="/login" className="text-sm font-semibold underline-offset-4 hover:underline">Zur Anmeldung</a>}</form>;
}
