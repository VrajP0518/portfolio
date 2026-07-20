import sharp from 'sharp';

const files = process.argv.slice(2);

if (files.length === 0) {
  console.error('Usage: node scripts/make-ball-transparent.mjs <input> [input ...]');
  process.exit(1);
}

const isMatte = (data, offset) => {
  const red = data[offset];
  const green = data[offset + 1];
  const blue = data[offset + 2];
  const brightness = (red + green + blue) / 3;
  return brightness > 154 && Math.max(red, green, blue) - Math.min(red, green, blue) < 24;
};

for (const input of files) {
  const { data, info } = await sharp(input)
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const visited = new Uint8Array(info.width * info.height);
  const queue = [];

  const enqueue = (x, y) => {
    if (x < 0 || y < 0 || x >= info.width || y >= info.height) return;
    const index = y * info.width + x;
    if (visited[index]) return;
    const offset = index * info.channels;
    if (!isMatte(data, offset)) return;
    visited[index] = 1;
    queue.push(index);
  };

  for (let x = 0; x < info.width; x += 1) {
    enqueue(x, 0);
    enqueue(x, info.height - 1);
  }
  for (let y = 1; y < info.height - 1; y += 1) {
    enqueue(0, y);
    enqueue(info.width - 1, y);
  }

  for (let cursor = 0; cursor < queue.length; cursor += 1) {
    const index = queue[cursor];
    const x = index % info.width;
    const y = Math.floor(index / info.width);
    enqueue(x - 1, y);
    enqueue(x + 1, y);
    enqueue(x, y - 1);
    enqueue(x, y + 1);
  }

  const rgba = Buffer.alloc(info.width * info.height * 4);
  for (let index = 0; index < info.width * info.height; index += 1) {
    const sourceOffset = index * info.channels;
    const outputOffset = index * 4;
    rgba[outputOffset] = data[sourceOffset];
    rgba[outputOffset + 1] = data[sourceOffset + 1];
    rgba[outputOffset + 2] = data[sourceOffset + 2];
    rgba[outputOffset + 3] = visited[index] ? 0 : 255;
  }

  const output = input.replace(/\.(png|webp)$/i, '-transparent.webp');
  await sharp(rgba, { raw: { width: info.width, height: info.height, channels: 4 } })
    .webp({ quality: 90, alphaQuality: 100, effort: 6 })
    .toFile(output);
  console.log(`Created ${output}`);
}
