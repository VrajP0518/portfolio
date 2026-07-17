import sharp from 'sharp';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const output = join(root, 'public', 'social-card.png');

const svg = `
<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#07111b"/><stop offset="1" stop-color="#122332"/>
    </linearGradient>
    <radialGradient id="ball" cx="35%" cy="25%" r="80%">
      <stop offset="0" stop-color="#fffdf6"/><stop offset="1" stop-color="#cdd1d1"/>
    </radialGradient>
    <clipPath id="clip"><circle cx="982" cy="302" r="152"/></clipPath>
    <pattern id="grid" width="100" height="100" patternUnits="userSpaceOnUse">
      <path d="M100 0H0v100" fill="none" stroke="#f3efe6" stroke-opacity=".045"/>
    </pattern>
  </defs>
  <rect width="1200" height="630" fill="url(#bg)"/>
  <rect width="1200" height="630" fill="url(#grid)"/>
  <path d="M68 68h1064v494H68zM68 315h1064M600 68v494" fill="none" stroke="#f3efe6" stroke-opacity=".13"/>
  <path d="M45 570C252 310 577 196 1110 120" fill="none" stroke="#f6d365" stroke-opacity=".45" stroke-width="4" stroke-dasharray="3 18" stroke-linecap="round"/>
  <text x="86" y="128" fill="#a8b3be" font-family="Arial, sans-serif" font-size="18" font-weight="700" letter-spacing="3">VRAJ PATEL  /  SOFTWARE DEVELOPER &amp; PRODUCT BUILDER</text>
  <text x="82" y="252" fill="#f3efe6" font-family="Arial, sans-serif" font-size="82" font-weight="700" letter-spacing="-5">COMPLICATED WORK.</text>
  <text x="82" y="338" fill="#8eb5ff" font-family="Arial, sans-serif" font-size="82" font-weight="700" letter-spacing="-5">USEFUL SOFTWARE.</text>
  <text x="86" y="426" fill="#c7cfd5" font-family="Arial, sans-serif" font-size="24">Desktop apps · Data products · Machine learning · Automation</text>
  <text x="86" y="528" fill="#f6d365" font-family="Courier New, monospace" font-size="17" font-weight="700" letter-spacing="2">THE RALLY  /  PORTFOLIO 2026</text>
  <circle cx="982" cy="302" r="152" fill="url(#ball)"/>
  <g clip-path="url(#clip)">
    <path d="M976 142c-75 40-117 89-134 153 33-32 77-54 131-61 13-30 14-61 3-92Z" fill="#4e8bff"/>
    <path d="M976 142c56 9 105 37 140 85-42-17-86-19-132-5 10-29 7-56-8-80Z" fill="#f6d365"/>
    <path d="M1116 227c24 52 25 109 3 162-13-45-39-83-77-113-13-24-8-41 11-53 20-5 42-4 63 4Z" fill="#4e8bff"/>
    <path d="M1119 389c-32 52-77 85-136 100 27-37 42-79 43-125 17-18 36-19 57-4 13 12 25 21 36 29Z" fill="#f6d365"/>
    <path d="M983 489c-63 2-114-21-153-68 46 10 91 5 134-14 23 4 35 19 37 44-4 16-11 29-18 38Z" fill="#4e8bff"/>
    <path d="M830 421c-24-53-23-107 12-126 12 41 36 75 75 102-24 16-53 24-87 24Z" fill="#f6d365"/>
  </g>
  <circle cx="982" cy="302" r="152" fill="none" stroke="#fff" stroke-opacity=".34" stroke-width="3"/>
</svg>`;

await sharp(Buffer.from(svg)).png({ compressionLevel: 9, quality: 92 }).toFile(output);
console.log(`Generated ${output}`);
