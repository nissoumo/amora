import type { NextConfig } from 'next';
const supabase = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
const ws = supabase.replace(/^http/, 'ws');
const dev = process.env.NODE_ENV !== 'production';
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ''}`,
  "style-src 'self' 'unsafe-inline'",
  // Vorschaubilder kommen über kurzlebige Microsoft- und Supabase-Adressen
  `img-src 'self' blob: data: https: ${supabase}`,
  'media-src \'self\' blob: https:',
  `connect-src 'self' ${supabase} ${ws} https://*.sharepoint.com https://*.1drv.com https://*.microsoftpersonalcontent.com https://*.up.1drv.com`,
  "font-src 'self'", "worker-src 'self'", "frame-ancestors 'none'", "base-uri 'self'", "form-action 'self'", "object-src 'none'",
].join('; ');
export default {
  poweredByHeader: false,
  reactStrictMode: true,
  typedRoutes: false,
  // Hostinger blockiert beim Build lokale Verbindungen; PostCSS läuft deshalb in Threads statt in eigenen Prozessen
  experimental: { turbopackPluginRuntimeStrategy: 'workerThreads' },
  serverExternalPackages: ['web-push', 'nodemailer', '@react-pdf/renderer'],
  outputFileTracingIncludes: { '/api/goals/pdf': ['./assets/fonts/*.ttf'] },
  async headers() {
    return [
      { source: '/(.*)', headers: [
        { key: 'Content-Security-Policy', value: csp },
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        { key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' },
        { key: 'Permissions-Policy', value: 'camera=(self), microphone=(self), geolocation=(), screen-wake-lock=(self)' },
        { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
      ] },
      { source: '/sw.js', headers: [{ key: 'Cache-Control', value: 'no-cache' }] },
    ];
  },
} satisfies NextConfig;
