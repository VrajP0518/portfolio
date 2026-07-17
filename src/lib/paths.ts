const externalProtocol = /^(?:https?:|mailto:|tel:)/i;

/** Prefix an internal path with Astro's deployment base (for example `/portfolio`). */
export function withBase(path: string): string {
  if (!path || externalProtocol.test(path) || path.startsWith('#')) return path;

  const base = import.meta.env.BASE_URL === '/' ? '' : import.meta.env.BASE_URL.replace(/\/$/, '');
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;

  return `${base}${normalizedPath}` || '/';
}

export function projectPath(slug: string): string {
  return withBase(`/projects/${slug}`);
}

export function absoluteUrl(path: string, site: URL | undefined): string {
  const fallback = import.meta.env.PUBLIC_SITE_URL || 'https://vrajp0518.github.io';
  return new URL(withBase(path), site ?? new URL(fallback)).toString();
}
