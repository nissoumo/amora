'use client';
import { zodResolver } from '@hookform/resolvers/zod';
import { ImagePlus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import { uploadAsset } from '@/lib/assets';
import { useMe } from '@/lib/data/me';
import { db, useRows } from '@/lib/data/store';
import { errorText } from '@/lib/utils';
import { Button, Field, Input, Segmented, Select, Sheet, Switch, Textarea } from './ui';

export type FieldDef = { name: string; label: string; type?: 'text' | 'textarea' | 'number' | 'date' | 'time' | 'url' | 'select' | 'segment' | 'switch' | 'tags' | 'assignee' | 'visibility' | 'image' | 'recurrence'; options?: readonly (readonly [string, string])[]; required?: boolean; half?: boolean; hint?: string; placeholder?: string; min?: number; max?: number; suggestions?: string[]; show?: (v: Values) => boolean };
// Formularwerte sind je Feldtyp verschieden; die Prüfung übernimmt das daraus gebaute Zod-Schema.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Values = Record<string, any>;

function schemaOf(fields: FieldDef[]) {
  const num = (f: FieldDef) => z.preprocess((v) => (v === '' || v == null ? null : typeof v === 'number' ? v : Number(String(v).replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.'))), ((f.required ? z.number('Bitte eine Zahl eingeben') : z.number('Bitte eine Zahl eingeben').nullable()) as z.ZodType<number | null>).refine((n) => n == null || ((f.min == null || n >= f.min) && (f.max == null || n <= f.max)), f.max != null ? `Bitte einen Wert von ${f.min ?? 0} bis ${f.max}` : `Mindestens ${f.min ?? 0}`));
  return z.object(Object.fromEntries(fields.map((f) => {
    const empty = (v: unknown) => (v === '' || v === undefined ? null : v);
    if (f.type === 'number') return [f.name, num(f)];
    if (f.type === 'switch') return [f.name, z.boolean().default(false)];
    if (f.type === 'tags') return [f.name, z.array(z.string()).default([])];
    if (f.type === 'recurrence') return [f.name, z.any()];
    if (f.type === 'url') return [f.name, z.preprocess(empty, z.url({ protocol: /^https?$/, error: 'Bitte eine vollständige Adresse mit https:// eingeben' }).nullable())];
    return [f.name, z.preprocess(empty, f.required ? z.string('Bitte ausfüllen').min(1, 'Bitte ausfüllen').max(4000) : z.string().max(20000).nullable())];
  })));
}
export function RecordSheet({ open, onClose, title, description, fields, initial, onSave, onDelete, saveLabel = 'Speichern', children }: { open: boolean; onClose: () => void; title: string; description?: string; fields: FieldDef[]; initial: Values; onSave: (v: Values) => void | Promise<void>; onDelete?: () => void; saveLabel?: string; children?: React.ReactNode }) {
  return <Sheet open={open} onOpenChange={(o) => !o && onClose()} title={title} description={description}>{open && <Inner {...{ fields, initial, onSave, onDelete, onClose, saveLabel }}>{children}</Inner>}</Sheet>;
}
function Inner({ fields, initial, onSave, onDelete, onClose, saveLabel, children }: { fields: FieldDef[]; initial: Values; onSave: (v: Values) => void | Promise<void>; onDelete?: () => void; onClose: () => void; saveLabel: string; children?: React.ReactNode }) {
  const { people, userId } = useMe();
  const blank = Object.fromEntries(fields.map((f) => [f.name, f.type === 'switch' ? false : f.type === 'tags' ? [] : f.type === 'visibility' ? 'shared' : f.type === 'segment' || (f.type === 'select' && f.required) ? f.options?.[0]?.[0] ?? '' : '']));
  const defaults = { ...blank, ...Object.fromEntries(Object.entries(initial).map(([k, v]) => [k, v ?? blank[k] ?? ''])) };
  const { register, control, handleSubmit, watch, formState: { errors, isSubmitting } } = useForm<Values>({ resolver: zodResolver(schemaOf(fields)) as never, defaultValues: defaults });
  const v = watch(); const err = (n: string) => errors[n]?.message as string | undefined;
  const submit = handleSubmit(async (d) => { try { await onSave(d); onClose(); } catch (e) { toast.error('Das konnte nicht gespeichert werden.', { description: errorText(e) }); } });
  return (
    <form onSubmit={submit} noValidate className="grid grid-cols-2 gap-4">
      {fields.filter((f) => !f.show || f.show(v)).map((f, i) => {
        const span = f.half ? 'col-span-1' : 'col-span-2', key = f.name;
        if (f.type === 'switch') return <Controller key={key} control={control} name={f.name} render={({ field }) => <div className="col-span-2"><Switch checked={!!field.value} onChange={field.onChange} label={f.label} hint={f.hint} /></div>} />;
        if (f.type === 'segment' || f.type === 'visibility') return <Controller key={key} control={control} name={f.name} render={({ field }) => <div className={`grid gap-1.5 ${span}`}><span className="text-[13px] font-semibold">{f.label}</span><Segmented label={f.label} value={field.value} onChange={field.onChange} options={f.type === 'visibility' ? [['shared', 'Gemeinsam'], ['private', 'Privat']] : (f.options as unknown as [string, string][])} />{f.hint && <p className="text-[13px] text-muted">{f.hint}</p>}</div>} />;
        if (f.type === 'image') return <Controller key={key} control={control} name={f.name} render={({ field }) => <ImageField label={f.label} value={field.value} onChange={field.onChange} visibility={v.visibility ?? 'shared'} />} />;
        if (f.type === 'recurrence') return <Controller key={key} control={control} name={f.name} render={({ field }) => <RecurrenceField value={field.value || null} onChange={field.onChange} />} />;
        if (f.type === 'tags') return <Controller key={key} control={control} name={f.name} render={({ field }) => <Field className={span} label={f.label} hint={f.hint ?? 'Mit Komma trennen'}>{(id) => <Input id={id} placeholder={f.placeholder} defaultValue={(field.value as string[]).join(', ')} onChange={(e) => field.onChange(e.target.value.split(',').map((s) => s.trim()).filter(Boolean))} />}</Field>} />;
        return <Field key={key} className={span} label={f.label} error={err(f.name)} hint={f.hint}>{(id) => {
          const a = { id, ...register(f.name), 'aria-invalid': !!err(f.name) || undefined, placeholder: f.placeholder };
          if (f.type === 'textarea') return <Textarea {...a} />;
          if (f.type === 'assignee') return <Select {...a}><option value="">Beide</option>{people.map((p) => <option key={p.id} value={p.id}>{p.first_name}{p.id === userId ? ' (ich)' : ''}</option>)}</Select>;
          if (f.type === 'select') return <Select {...a}>{!f.required && <option value="">Keine Angabe</option>}{f.options!.map(([x, l]) => <option key={x} value={x}>{l}</option>)}</Select>;
          return <><Input {...a} autoFocus={i === 0 && !initial.id} type={f.type === 'number' || !f.type ? 'text' : f.type} inputMode={f.type === 'number' ? 'decimal' : undefined} list={f.suggestions ? `${id}-l` : undefined} autoComplete="off" />{f.suggestions && <datalist id={`${id}-l`}>{f.suggestions.map((s) => <option key={s} value={s} />)}</datalist>}</>;
        }}</Field>;
      })}
      {children && <div className="col-span-2">{children}</div>}
      <div className="sticky -bottom-6 z-10 col-span-2 -mx-6 -mb-6 mt-2 flex gap-2 bg-surface px-6 pt-3 pb-5">
        {onDelete && <Button variant="soft" size="icon" aria-label="Löschen" onClick={() => { onDelete(); onClose(); }}><Trash2 size={18} className="text-bad" /></Button>}
        <Button type="submit" busy={isSubmitting} className="flex-1">{saveLabel}</Button>
      </div>
    </form>
  );
}
function ImageField({ label, value, onChange, visibility }: { label: string; value: string; onChange: (v: string | null) => void; visibility: 'shared' | 'private' }) {
  const [busy, setBusy] = useState(false); const { userId, household } = useMe();
  return <div className="col-span-2 grid gap-1.5"><span className="text-[13px] font-semibold">{label}</span>
    <label className="relative grid h-40 cursor-pointer place-items-center overflow-hidden rounded-ctl bg-sunken text-sm text-muted focus-within:outline-2 focus-within:outline-primary">
      {value ? <img src={`/api/asset?path=${encodeURIComponent(value)}`} alt="" className="absolute inset-0 size-full object-cover" /> : <span className="flex items-center gap-2">{busy ? 'Wird hochgeladen …' : <><ImagePlus size={18} />Bild auswählen</>}</span>}
      <input type="file" accept="image/*" className="sr-only" aria-label={label} onChange={async (e) => { const f = e.target.files?.[0]; if (!f) return; setBusy(true); try { onChange(await uploadAsset(f, household.id, userId, visibility)); } catch (x) { toast.error('Das Bild wurde nicht hochgeladen.', { description: errorText(x) }); } setBusy(false); }} />
    </label>{value && <Button size="sm" variant="ghost" className="justify-self-start" onClick={() => onChange(null)}>Bild entfernen</Button>}</div>;
}
const presets: [string, string][] = [['', 'Nie'], ['daily:1', 'Täglich'], ['weekly:1', 'Wöchentlich'], ['weekly:2', 'Alle zwei Wochen'], ['monthly:1', 'Monatlich'], ['yearly:1', 'Jährlich'], ['custom', 'Eigener Abstand']];
type RuleValue = { freq: string; interval_count: number; until: string | null };
function RecurrenceField({ value, onChange }: { value: RuleValue | null; onChange: (v: RuleValue | null) => void }) {
  const key = value ? `${value.freq}:${value.interval_count}` : ''; const [custom, setCustom] = useState(!!value && !presets.some(([k]) => k === key));
  return <div className="col-span-2 grid grid-cols-2 gap-4"><Field label="Wiederholen">{(id) => <Select id={id} value={custom ? 'custom' : key} onChange={(e) => { const x = e.target.value; setCustom(x === 'custom'); if (!x) return onChange(null); if (x === 'custom') return onChange(value ?? { freq: 'daily', interval_count: 3, until: null }); const [freq, n] = x.split(':'); onChange({ freq, interval_count: +n, until: value?.until ?? null }); }}>{presets.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</Select>}</Field>
    {value && <Field label="Endet am">{(id) => <Input id={id} type="date" value={value.until ?? ''} onChange={(e) => onChange({ ...value, until: e.target.value || null })} />}</Field>}
    {custom && value && <><Field label="Alle">{(id) => <Input id={id} type="number" min={1} max={365} value={value.interval_count} onChange={(e) => onChange({ ...value, interval_count: Math.min(365, Math.max(1, +e.target.value || 1)) })} />}</Field><Field label="Einheit">{(id) => <Select id={id} value={value.freq} onChange={(e) => onChange({ ...value, freq: e.target.value })}><option value="daily">Tage</option><option value="weekly">Wochen</option><option value="monthly">Monate</option><option value="yearly">Jahre</option></Select>}</Field></>}</div>;
}
/** Wiederholungsregel zu einem Datensatz lesen und speichern */
export function useRules() {
  const { rows } = useRows('recurring_rules'); const map = new Map(rows.map((r) => [r.id, r]));
  return { map, save(rule: RuleValue | null, existing: string | null | undefined, visibility: 'shared' | 'private'): string | null {
    if (!rule) return null; const d = { freq: rule.freq as 'daily', interval_count: rule.interval_count, until: rule.until };
    const old = existing ? map.get(existing) : undefined;
    if (old) { if (old.freq !== d.freq || old.interval_count !== d.interval_count || old.until !== d.until) db.update('recurring_rules', old.id, d); return old.id; }
    return db.insert('recurring_rules', { ...d, visibility });
  } };
}
