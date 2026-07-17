import { describe, expect, it } from 'vitest';
import { moreWork } from '../../src/data/moreWork';
import { profile } from '../../src/data/profile';

describe('public profile configuration', () => {
  it('uses configured, valid primary destinations', () => {
    expect(profile.email).toMatch(/^[^@]+@[^@]+\.[^@]+$/);
    expect(new URL(profile.github).hostname).toBe('github.com');
    expect(new URL(profile.linkedin).hostname).toBe('www.linkedin.com');
    expect(profile.resumePath.endsWith('.pdf')).toBe(true);
  });

  it('only exposes real public repository URLs in more work', () => {
    for (const project of moreWork) {
      const url = new URL(project.href);
      expect(url.hostname).toBe('github.com');
      expect(url.pathname.startsWith('/VrajP0518/')).toBe(true);
    }
  });
});
