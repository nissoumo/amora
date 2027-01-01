import fs from 'node:fs';
import { vi } from 'vitest';
for (const l of fs.readFileSync('.env.local', 'utf8').split('\n').filter(Boolean)) process.env[l.slice(0, l.indexOf('='))] ??= l.slice(l.indexOf('=') + 1);
vi.mock('next/headers', () => ({ cookies: async () => ({ getAll: () => [], set() {} }) }));
