import type { Metadata, Viewport } from 'next';
import './globals.css';
export const metadata: Metadata = { title: { default: 'AMORA', template: '%s · AMORA' }, description: 'Unser gemeinsames Leben', applicationName: 'AMORA', manifest: '/manifest.webmanifest', appleWebApp: { capable: true, title: 'AMORA', statusBarStyle: 'black-translucent' }, icons: { icon: '/icons/icon-192.png', apple: '/icons/apple-touch-icon.png' }, robots: { index: false }, formatDetection: { telephone: false } };
export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: [{ media: '(prefers-color-scheme: light)', color: '#faf9f6' }, { media: '(prefers-color-scheme: dark)', color: '#0f1815' }] };
// setzt das Farbschema vor dem ersten Bild, damit nichts aufblitzt
const theme = `(function(){try{var t=localStorage.getItem('oura-theme')||'system';document.documentElement.dataset.theme=t==='system'?(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'):t}catch(e){}})()`;
export default function Root({ children }: { children: React.ReactNode }) {
  return <html lang="de" suppressHydrationWarning><head><script dangerouslySetInnerHTML={{ __html: theme }} /></head><body>{children}</body></html>;
}
