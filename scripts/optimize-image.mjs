import { promises as fs } from 'node:fs';
import { dirname, resolve } from 'node:path';
import sharp from 'sharp';

const [input, output] = process.argv.slice(2);

if (!input || !output) {
  console.error('Usage: npm run optimize:image -- <input> <output>');
  process.exit(1);
}

const source = resolve(input);
const destination = resolve(output);
await fs.mkdir(dirname(destination), { recursive: true });
await sharp(source)
  .rotate()
  .resize(1600, 900, {
    fit: 'contain',
    background: { r: 7, g: 17, b: 27, alpha: 1 },
    withoutEnlargement: true,
  })
  .webp({ quality: 82, effort: 5 })
  .toFile(destination);

console.log(`Optimized ${source} -> ${destination}`);
