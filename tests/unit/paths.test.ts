import { describe, expect, it } from 'vitest';
import { absoluteUrl, projectPath, withBase } from '../../src/lib/paths';

describe('deployment-safe paths', () => {
  it('keeps root-hosted internal paths stable', () => {
    expect(withBase('/projects')).toBe('/projects');
    expect(projectPath('pulse')).toBe('/projects/pulse');
  });

  it('does not rewrite external, email, or hash destinations', () => {
    expect(withBase('https://github.com/VrajP0518')).toBe('https://github.com/VrajP0518');
    expect(withBase('mailto:vrajp0518@gmail.com')).toBe('mailto:vrajp0518@gmail.com');
    expect(withBase('#work')).toBe('#work');
  });

  it('builds canonical asset URLs from the configured site', () => {
    expect(absoluteUrl('/social-card.png', new URL('https://example.com'))).toBe(
      'https://example.com/social-card.png',
    );
  });
});
