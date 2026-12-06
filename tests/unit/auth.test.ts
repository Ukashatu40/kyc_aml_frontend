// @vitest-environment node
import { jwtVerify } from 'jose';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { canOpen, safeReturnPath } from '@/lib/auth/route-policy';
import {
  ABSOLUTE_TIMEOUT_MS,
  IDLE_TIMEOUT_MS,
  isLive,
  type SessionData,
} from '@/lib/auth/session-policy';

describe('safeReturnPath', () => {
  it('keeps same-origin relative paths', () => {
    expect(safeReturnPath('/requests/abc?page=2')).toBe('/requests/abc?page=2');
  });

  it('refuses anything that could leave the site', () => {
    for (const bad of [
      'https://evil.example',
      '//evil.example',
      '/\\evil.example',
      'javascript:alert(1)',
      '/ok\n/x',
      '',
      null,
      undefined,
    ]) {
      expect(safeReturnPath(bad)).toBeNull();
    }
  });
});

describe('route policy', () => {
  it('lets only the right roles open each area', () => {
    expect(canOpen('compliance_officer', '/queues/aml')).toBe(true);
    expect(canOpen('ops_admin', '/queues/aml')).toBe(false);
    expect(canOpen('customer', '/customers')).toBe(false);
    expect(canOpen('customer', '/me')).toBe(true);
    expect(canOpen('ops_admin', '/me')).toBe(false);
  });
});

describe('session lifetime', () => {
  const now = 1_000_000_000_000;
  const base: SessionData = {
    role: 'ops_admin',
    actorId: 'a',
    displayName: 'd',
    signedInAt: now,
    lastActiveAt: now,
  };

  it('expires on inactivity and on the absolute limit', () => {
    expect(isLive(base, now + IDLE_TIMEOUT_MS - 1)).toBe(true);
    expect(isLive(base, now + IDLE_TIMEOUT_MS)).toBe(false);
    const active = { ...base, lastActiveAt: now + ABSOLUTE_TIMEOUT_MS - 1 };
    expect(isLive(active, now + ABSOLUTE_TIMEOUT_MS)).toBe(false);
  });

  it('is not live without a recognised role', () => {
    expect(isLive({ ...base, role: 'root' as never }, now)).toBe(false);
    expect(isLive({}, now)).toBe(false);
  });
});

describe('demo backend token', () => {
  beforeEach(() => {
    vi.resetModules();
  });

  const session: SessionData = {
    role: 'customer',
    actorId: 'demo-customer-1',
    displayName: 'd',
    customerId: '3f2b8c1e-5a7d-4e9a-8d1c-0b6e4a2f9c11',
    signedInAt: 0,
    lastActiveAt: 0,
  };

  it('carries the claims the backend guard reads, expires quickly, and is signed with the shared secret', async () => {
    vi.stubEnv('BACKEND_URL', 'http://localhost:3000');
    vi.stubEnv('DEMO_MODE', 'true');
    vi.stubEnv('DEMO_JWT_SECRET', 'x'.repeat(32));
    vi.stubEnv('SESSION_SECRET', 'y'.repeat(32));
    const { backendTokenFor } = await import('@/lib/auth/demo-token');
    const token = await backendTokenFor(session);
    const { payload } = await jwtVerify(token, new TextEncoder().encode('x'.repeat(32)));
    expect(payload).toMatchObject({
      sub: 'demo-customer-1',
      actorType: 'USER',
      roles: ['customer'],
      customerId: session.customerId,
    });
    expect((payload.exp ?? 0) - (payload.iat ?? 0)).toBeLessThanOrEqual(300);
  });

  it('refuses to mint anything when demo mode is off', async () => {
    vi.stubEnv('BACKEND_URL', 'http://localhost:3000');
    vi.stubEnv('DEMO_MODE', 'false');
    vi.stubEnv('SESSION_SECRET', 'y'.repeat(32));
    const { backendTokenFor } = await import('@/lib/auth/demo-token');
    await expect(backendTokenFor(session)).rejects.toThrow(/disabled/);
  });
});
