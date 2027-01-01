// App-Symbole aus dem Zeichen „Zwei Kreise“
import sharp from 'sharp'; import fs from 'node:fs';
const svg = (pad, bg = '#193d36') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" fill="${bg}"/><g transform="translate(256 256) scale(${pad})"><circle cx="-72" r="118" fill="#8fb7cf"/><circle cx="72" r="118" fill="#e9c9c4"/><path d="M0-93.5a118 118 0 0 1 0 187a118 118 0 0 1 0-187Z" fill="#faf9f6"/></g></svg>`;
fs.mkdirSync('public/icons', { recursive: true });
for (const [n, s, p] of [['icon-192', 192, 1], ['icon-512', 512, 1], ['maskable-512', 512, 0.78], ['apple-touch-icon', 180, 0.95]]) await sharp(Buffer.from(svg(p))).resize(s, s).png().toFile(`public/icons/${n}.png`);
await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><path fill="#fff" fill-rule="evenodd" d="M32 22a26 26 0 1 0 16 46.500A26 26 0 1 0 48 27.500 26 26 0 0 0 32 22Zm16 14a21 21 0 0 1 0 24 21 21 0 0 1 0-24Z"/></svg>`)).resize(96, 96).png().toFile('public/icons/badge.png');
