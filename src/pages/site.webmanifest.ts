import type { APIRoute } from 'astro';
import { profile } from '@/data/profile';
import { withBase } from '@/lib/paths';

export const GET: APIRoute = () => {
  const manifest = {
    name: `${profile.name} — Portfolio`,
    short_name: profile.name,
    description: profile.shortBio,
    start_url: withBase('/'),
    scope: withBase('/'),
    display: 'standalone',
    background_color: '#07111b',
    theme_color: '#07111b',
    icons: [
      {
        src: withBase('/favicon.svg'),
        sizes: 'any',
        type: 'image/svg+xml',
        purpose: 'any',
      },
    ],
  };

  return new Response(JSON.stringify(manifest), {
    headers: { 'Content-Type': 'application/manifest+json; charset=utf-8' },
  });
};
