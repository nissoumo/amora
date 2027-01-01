import { defineConfig } from 'vitest/config';
import path from 'node:path';
export default defineConfig({ resolve: { alias: { '@': path.resolve(import.meta.dirname, 'src'), 'server-only': path.resolve(import.meta.dirname, 'tests/empty.ts') } }, test: { setupFiles: ['tests/db/env.ts'], include: ['tests/db/**/*.test.ts'], fileParallelism: false, testTimeout: 20000 } });
