// Bündelt PostgREST und GoTrue unter einer Adresse wie Supabase. Realtime/Storage fehlen hier bewusst (404).
import http from 'node:http';
const routes = { '/rest/v1': 54323, '/auth/v1': 54322 };
http.createServer((req, res) => {
  const cors = { 'access-control-allow-origin': req.headers.origin ?? '*', 'access-control-allow-headers': req.headers['access-control-request-headers'] ?? '*', 'access-control-allow-methods': '*', 'access-control-expose-headers': '*' };
  if (req.method === 'OPTIONS') return res.writeHead(204, cors).end();
  const p = Object.keys(routes).find((k) => req.url.startsWith(k));
  if (!p) return res.writeHead(404, cors).end('{"message":"Dienst im lokalen Teststapel nicht vorhanden"}');
  const headers = { ...req.headers, host: `127.0.0.1:${routes[p]}` };
  if (!headers.authorization && headers.apikey) headers.authorization = `Bearer ${headers.apikey}`;
  const up = http.request({ port: routes[p], host: '127.0.0.1', path: req.url.slice(p.length) || '/', method: req.method, headers }, (r) => {
    const h = { ...r.headers }; for (const k of Object.keys(h)) if (k.startsWith('access-control')) delete h[k];
    res.writeHead(r.statusCode, { ...h, ...cors }); r.pipe(res);
  });
  up.on('error', () => res.writeHead(502, cors).end()); req.pipe(up);
}).listen(54321, '127.0.0.1');
