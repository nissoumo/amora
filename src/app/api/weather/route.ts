import { z } from 'zod';
import { body, HttpError, limit, requireUser, route } from '@/lib/server/http';
/** Wetter über Open-Meteo. Es werden nur die Koordinaten des Ortes übertragen, 30 Minuten zwischengespeichert. */
export const GET = route(async () => {
  const { sb, householdId } = await requireUser(); const { data: h } = await sb.from('households').select('weather_city,weather_lat,weather_lng').eq('id', householdId).single(); if (!h?.weather_lat || !h.weather_lng) return { weather: null };
  const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${h.weather_lat}&longitude=${h.weather_lng}&current=temperature_2m,weather_code&daily=temperature_2m_max,temperature_2m_min&timezone=Europe%2FBerlin&forecast_days=1`, { next: { revalidate: 1800 }, signal: AbortSignal.timeout(6000) }).catch(() => null); if (!r?.ok) return { weather: null };
  const j = await r.json(); return { weather: { city: h.weather_city, temp: Math.round(j.current.temperature_2m), code: j.current.weather_code, max: Math.round(j.daily.temperature_2m_max[0]), min: Math.round(j.daily.temperature_2m_min[0]) } };
});
export const POST = route(async (req) => {
  const { sb, householdId, userId } = await requireUser(); await limit(`geo:${userId}`, 20, 3600); const { city } = await body(req, z.object({ city: z.string().trim().max(80) }));
  if (!city) { await sb.from('households').update({ weather_city: null, weather_lat: null, weather_lng: null }).eq('id', householdId); return { city: null }; }
  const r = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=de`, { signal: AbortSignal.timeout(6000) }).catch(() => null); if (!r?.ok) throw new HttpError(502, 'Der Wetterdienst antwortet gerade nicht.');
  const x = (await r.json()).results?.[0]; if (!x) throw new HttpError(404, 'Diesen Ort habe ich nicht gefunden.'); const { error } = await sb.from('households').update({ weather_city: x.name, weather_lat: x.latitude, weather_lng: x.longitude }).eq('id', householdId); if (error) throw new Error(error.message); return { city: x.name };
});
