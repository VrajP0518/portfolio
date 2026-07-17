import { promises as fs } from 'node:fs';
import { dirname, extname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const dist = join(root, 'dist');

async function walk(directory) {
  const entries = await fs.readdir(directory, { withFileTypes: true });
  return (
    await Promise.all(
      entries.map((entry) => {
        const fullPath = join(directory, entry.name);
        return entry.isDirectory() ? walk(fullPath) : [fullPath];
      }),
    )
  ).flat();
}

function pagePath(file) {
  const normalized = `/${relative(dist, file).split(sep).join('/')}`;
  return normalized.endsWith('/index.html')
    ? normalized.slice(0, -'index.html'.length)
    : normalized;
}

function candidates(pathname) {
  const decoded = decodeURIComponent(pathname).replace(/^\/+/, '');
  const exact = resolve(dist, decoded);
  if (extname(decoded)) return [exact];
  return [exact, join(exact, 'index.html'), `${exact}.html`];
}

const files = await walk(dist);
const htmlFiles = files.filter((file) => file.endsWith('.html'));
const failures = [];

for (const file of htmlFiles) {
  const html = await fs.readFile(file, 'utf8');
  const attributes = html.matchAll(/\b(?:href|src)=["']([^"']+)["']/g);

  for (const [, destination] of attributes) {
    if (
      !destination ||
      destination.startsWith('#') ||
      /^(?:https?:|mailto:|tel:|data:|javascript:)/i.test(destination)
    ) {
      continue;
    }

    const resolvedUrl = new URL(destination, `https://portfolio.test${pagePath(file)}`);
    const exists = await Promise.all(
      candidates(resolvedUrl.pathname).map(async (candidate) => {
        try {
          return (await fs.stat(candidate)).isFile();
        } catch {
          return false;
        }
      }),
    );

    if (!exists.some(Boolean)) {
      failures.push(`${relative(dist, file)} -> ${destination}`);
    }
  }
}

if (failures.length) {
  console.error(`Broken local links (${failures.length}):\n${failures.join('\n')}`);
  process.exitCode = 1;
} else {
  console.log(`Checked ${htmlFiles.length} HTML files: all local links and assets resolve.`);
}
