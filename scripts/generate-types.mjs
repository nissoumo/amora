// Erzeugt src/lib/database.types.ts aus einer laufenden Datenbank. DATABASE_URL optional.
import pg from 'pg'; import fs from 'node:fs';
const db = new pg.Client(process.env.DATABASE_URL ?? 'postgres://postgres@127.0.0.1:54329/postgres'); await db.connect();
const T = { uuid: 'string', text: 'string', bpchar: 'string', bool: 'boolean', jsonb: 'Json', json: 'Json', date: 'string', time: 'string', timestamptz: 'string', int2: 'number', int4: 'number', int8: 'number', numeric: 'number', float8: 'number' };
const ts = (u) => (u.startsWith('_') ? `${T[u.slice(1)] ?? 'unknown'}[]` : T[u] ?? 'unknown');
const { rows } = await db.query(`select table_name t, column_name c, udt_name u, is_nullable='YES' n, column_default is not null d from information_schema.columns where table_schema='public' order by 1, ordinal_position`);
// Aufzählungen aus CHECK (spalte = ANY (ARRAY[...]))
const checks = (await db.query(`select c.conrelid::regclass::text t, pg_get_constraintdef(c.oid) d from pg_constraint c join pg_namespace n on n.oid=c.connamespace where contype='c' and nspname='public'`)).rows;
const enums = {}; for (const k of checks) { const m = k.d.match(/^CHECK \(\((\w+) = ANY \(ARRAY\[(.*)\]\)\)\)$/); if (m) enums[`${k.t}.${m[1]}`] = [...m[2].matchAll(/'([^']*)'::text/g)].map((x) => `'${x[1]}'`).join(' | '); }
const fks = (await db.query(`select c.conname, c.conrelid::regclass::text t, a.attname col, c.confrelid::regclass::text rt, b.attname rcol from pg_constraint c join pg_namespace n on n.oid=c.connamespace join pg_attribute a on a.attrelid=c.conrelid and a.attnum=c.conkey[1] join pg_attribute b on b.attrelid=c.confrelid and b.attnum=c.confkey[1] where contype='f' and nspname='public' and c.confrelid::regclass::text not like 'auth.%'`)).rows;
const by = {}; for (const r of rows) (by[r.t] ??= []).push(r);
let o = `// Automatisch erzeugt: npm run db:types\nexport type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];\nexport type Database = {\n  public: {\n    Tables: {\n`;
for (const [t, cs] of Object.entries(by)) {
  const ty = (c) => enums[`${t}.${c.c}`] ?? ts(c.u);
  o += `      ${t}: {\n        Row: { ${cs.map((c) => `${c.c}: ${ty(c)}${c.n ? ' | null' : ''}`).join('; ')} };\n`;
  o += `        Insert: { ${cs.map((c) => `${c.c}${c.n || c.d ? '?' : ''}: ${ty(c)}${c.n ? ' | null' : ''}`).join('; ')} };\n`;
  o += `        Update: { ${cs.map((c) => `${c.c}?: ${ty(c)}${c.n ? ' | null' : ''}`).join('; ')} };\n`;
  o += `        Relationships: [${fks.filter((f) => f.t === t).map((f) => `{ foreignKeyName: '${f.conname}'; columns: ['${f.col}']; isOneToOne: false; referencedRelation: '${f.rt}'; referencedColumns: ['${f.rcol}'] }`).join(', ')}];\n      };\n`;
}
o += `    };\n    Views: Record<never, never>;\n    Functions: {\n`;
const fns = (await db.query(`select p.proname n, p.proargnames a, (select array_agg(t.typname order by x.o) from unnest(p.proargtypes) with ordinality x(id,o) join pg_type t on t.oid=x.id) ty, r.typname r from pg_proc p join pg_namespace n on n.oid=p.pronamespace join pg_type r on r.oid=p.prorettype where nspname='public' order by 1`)).rows;
const arr = (v) => (Array.isArray(v) ? v : (v ?? '{}').replace(/[{}]/g, '').split(',').filter(Boolean));
for (const f of fns) { const a = arr(f.a), y = arr(f.ty); o += `      ${f.n}: { Args: { ${y.map((t, i) => `${a[i]}: ${ts(t)}`).join('; ')} }; Returns: ${f.r === 'void' ? 'undefined' : ts(f.r)} };\n`; }
o += `    };\n    Enums: Record<never, never>;\n    CompositeTypes: Record<never, never>;\n  };\n};\nexport type Tables = Database['public']['Tables'];\nexport type Row<T extends keyof Tables> = Tables[T]['Row'];\nexport type Insert<T extends keyof Tables> = Tables[T]['Insert'];\nexport type Update<T extends keyof Tables> = Tables[T]['Update'];\n`;
fs.writeFileSync('src/lib/database.types.ts', o); await db.end(); console.log(Object.keys(by).length, 'Tabellen');
