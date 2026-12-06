import { describe, expect, it } from 'vitest';
import { AppError, toAppError } from '@/lib/api/errors';

describe('toAppError', () => {
  it('shows curated copy and never the upstream message', () => {
    const e = toAppError(500, {
      error: {
        code: 'INTERNAL_ERROR',
        message: 'ECONNREFUSED 10.0.0.7:5432 at Pool.query',
        correlationId: 'abc',
      },
    });
    expect(e.message).not.toContain('ECONNREFUSED');
    expect(e.detail).toContain('ECONNREFUSED');
    expect(e.correlationId).toBe('abc');
  });

  it('maps validation details to field errors', () => {
    const e = toAppError(400, {
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Request validation failed',
        details: [
          { field: 'justification', reason: 'must be longer than or equal to 50 characters' },
        ],
      },
    });
    expect(e.fieldErrors).toEqual({
      justification: 'must be longer than or equal to 50 characters',
    });
  });

  it('keeps the allowed-events explanation of a state conflict as a hint, not a field error', () => {
    const e = toAppError(409, {
      error: {
        code: 'CONFLICT',
        message: 'x',
        details: [{ field: 'status', reason: 'Allowed events: doc.uploaded' }],
      },
    });
    expect(e.hint).toBe('Allowed events: doc.uploaded');
    expect(e.fieldErrors).toEqual({});
  });

  it('retries only transient failures', () => {
    const retryable = (status: number, code?: string) =>
      toAppError(status, code ? { error: { code } } : undefined).retryable;
    expect(retryable(502, 'UPSTREAM_UNAVAILABLE')).toBe(true);
    expect(retryable(429, 'RATE_LIMITED')).toBe(true);
    expect(retryable(503, 'VENDOR_UNAVAILABLE')).toBe(true);
    expect(retryable(400, 'VALIDATION_ERROR')).toBe(false);
    expect(retryable(404, 'NOT_FOUND')).toBe(false);
    expect(retryable(409, 'CONFLICT')).toBe(false);
  });

  it('copes with a non-JSON or empty body', () => {
    expect(toAppError(500, undefined)).toBeInstanceOf(AppError);
    expect(toAppError(500, 'oops').code).toBe('INTERNAL_ERROR');
  });
});
