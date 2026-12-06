import { describe, expect, it } from 'vitest';
import { buildCsp } from '@/lib/security/csp';

describe('buildCsp', () => {
  it('allows scripts only by nonce and never from another origin in production', () => {
    const csp = buildCsp('abc123', false);
    expect(csp).toContain("script-src 'self' 'nonce-abc123' 'strict-dynamic'");
    expect(csp).not.toContain('unsafe-eval');
    expect(csp).not.toContain('unsafe-inline');
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).not.toMatch(/https?:\/\//);
  });

  it('permits eval only in development', () => {
    expect(buildCsp('n', true)).toContain("'unsafe-eval'");
  });
});
