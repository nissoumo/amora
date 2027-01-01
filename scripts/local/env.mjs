// Erzeugt .env.test.local mit Schlüsseln für den lokalen Teststapel
import crypto from 'node:crypto'; import fs from 'node:fs';
const secret = 'local-test-secret-with-at-least-32-characters', b = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const jwt = (role) => { const h = `${b({ alg: 'HS256', typ: 'JWT' })}.${b({ role, iss: 'local', exp: 2000000000 })}`; return `${h}.${crypto.createHmac('sha256', secret).update(h).digest('base64url')}`; };
const env = `NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321\nNEXT_PUBLIC_SUPABASE_ANON_KEY=${jwt('anon')}\nSUPABASE_SERVICE_ROLE_KEY=${jwt('service_role')}\nAPP_URL=http://localhost:3000\nSETUP_TOKEN=local-setup-token\nCRON_SECRET=local-cron-secret\nTOKEN_ENCRYPTION_KEY=${Buffer.alloc(32, 7).toString('base64')}\n`;
fs.writeFileSync(process.argv[2] ?? '.env.local', env);
