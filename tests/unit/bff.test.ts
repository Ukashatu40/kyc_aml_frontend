// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { matchRoute, roleMayCall } from '@/lib/bff/allowlist';
import { CSRF_HEADER, CSRF_VALUE, isSameOriginMutation } from '@/lib/bff/guard';

const ID = '3f2b8c1e-5a7d-4e9a-8d1c-0b6e4a2f9c11';

describe('BFF allow-list', () => {
  it('refuses routes that are not listed, including webhooks and metrics', () => {
    for (const path of [
      'webhooks/v1/video-kyc/callback',
      'metrics',
      'kyc/../metrics',
      `kyc/${ID}`,
    ]) {
      expect(matchRoute('GET', path, true).kind).toBe('not-found');
    }
  });

  it('distinguishes a wrong method from an unknown route', () => {
    expect(matchRoute('POST', `kyc/${ID}/status`, false).kind).toBe('method-not-allowed');
    expect(matchRoute('GET', `kyc/${ID}/status`, false).kind).toBe('allowed');
  });

  it('rejects ids that are not UUIDs', () => {
    expect(matchRoute('GET', 'kyc/not-an-id/status', false).kind).toBe('not-found');
  });

  it('hides the simulation controls unless demo mode is on', () => {
    expect(matchRoute('POST', 'simulation/outage', false).kind).toBe('not-found');
    expect(matchRoute('POST', 'simulation/outage', true).kind).toBe('allowed');
  });

  it('mirrors the backend role table for the decisions that matter', () => {
    const access = (m: string, p: string) => {
      const r = matchRoute(m, p, false);
      if (r.kind !== 'allowed') throw new Error(`${m} ${p} not allowed`);
      return r.access;
    };
    expect(roleMayCall(access('POST', `aml/${ID}/dispose`), 'compliance_officer')).toBe(true);
    expect(roleMayCall(access('POST', `aml/${ID}/dispose`), 'ops_admin')).toBe(false);
    expect(roleMayCall(access('POST', `kyc/${ID}/manual-review`), 'ops_admin')).toBe(false);
    expect(roleMayCall(access('GET', 'customers'), 'customer')).toBe(false);
    expect(roleMayCall(access('GET', 'data/erasure-requests'), 'ops_admin')).toBe(false);
    expect(roleMayCall(access('GET', 'data/erasure-requests'), 'customer')).toBe(true);
    expect(roleMayCall(access('POST', 'data/erasure-request'), 'customer')).toBe(false);
    expect(roleMayCall(access('GET', 'health'), undefined)).toBe(true);
  });
});

describe('same-origin guard for mutations', () => {
  const headers = (init: Record<string, string>) => new Headers(init);
  const ok = {
    host: 'console.example',
    origin: 'https://console.example',
    [CSRF_HEADER]: CSRF_VALUE,
  };

  it('accepts a same-origin request carrying the custom header', () => {
    expect(isSameOriginMutation(headers(ok))).toBe(true);
  });

  it('rejects a foreign origin, a missing origin and a missing custom header', () => {
    expect(isSameOriginMutation(headers({ ...ok, origin: 'https://evil.example' }))).toBe(false);
    expect(isSameOriginMutation(headers({ host: ok.host, [CSRF_HEADER]: CSRF_VALUE }))).toBe(false);
    expect(isSameOriginMutation(headers({ host: ok.host, origin: ok.origin }))).toBe(false);
    expect(isSameOriginMutation(headers({ ...ok, origin: 'not a url' }))).toBe(false);
  });
});
