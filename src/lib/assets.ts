'use client';
import { supabase } from './supabase/client';
export const assetUrl = (path: string) => `/api/asset?path=${encodeURIComponent(path)}`;
/** Bilder vor dem Hochladen auf 2000 px verkleinern; entfernt zugleich EXIF-Daten wie den Aufnahmeort. */
export async function shrink(file: File, max = 2000): Promise<Blob> {
  if (!file.type.startsWith('image/')) return file;
  const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' }).catch(() => { throw new Error('Dieses Bildformat kann der Browser nicht lesen.'); });
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height)), c = document.createElement('canvas'); c.width = bmp.width * k; c.height = bmp.height * k;
  c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height);
  return new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error('Das Bild konnte nicht verarbeitet werden.'))), 'image/jpeg', 0.86));
}
export async function uploadAsset(file: File, household: string, user: string, visibility: 'shared' | 'private') {
  const blob = await shrink(file); if (blob.size > 15728640) throw new Error('Die Datei ist größer als 15 MB.');
  const path = `${household}/${user}/${visibility}/${crypto.randomUUID()}.${blob.type === 'application/pdf' ? 'pdf' : 'jpg'}`;
  const { error } = await supabase().storage.from('assets').upload(path, blob, { contentType: blob.type }); if (error) throw new Error(error.message);
  return path;
}
export const toDataUrl = (b: Blob) => new Promise<string>((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result as string); r.onerror = () => no(r.error); r.readAsDataURL(b); });
