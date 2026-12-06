import createClient from 'openapi-fetch';
import type { paths } from './schema';
import { AppError, networkError, toAppError } from './errors';

const API_PREFIX = /^\/api\/v1\//;

/**
 * The generated types describe the backend's `/api/v1/...` paths; in the browser those calls go to
 * the BFF at `/api/bff/...`, which holds the session. This fetch rewrites the prefix, tags every
 * request with a correlation id and the same-origin header the BFF requires on mutations.
 */
const bffFetch: typeof fetch = async (input, init) => {
  const original = input instanceof Request ? input : new Request(input, init);
  const url = new URL(original.url);
  url.pathname = url.pathname.replace(API_PREFIX, '/api/bff/');

  // Rebuild the request from its body *text*: passing the original Request as init would hand the
  // browser a body stream, which it rejects without a `duplex` option.
  const hasBody = original.method !== 'GET' && original.method !== 'HEAD';
  const headers = new Headers(original.headers);
  headers.set('x-requested-with', 'kyc-console');
  if (!headers.has('x-request-id')) headers.set('x-request-id', crypto.randomUUID());

  try {
    return await fetch(url, {
      method: original.method,
      headers,
      body: hasBody ? await original.text() : undefined,
      signal: original.signal,
      credentials: 'same-origin',
      cache: 'no-store',
    });
  } catch {
    throw networkError();
  }
};

export const api = createClient<paths>({
  baseUrl: typeof window === 'undefined' ? 'http://localhost' : window.location.origin,
  fetch: bffFetch,
});

/** Unwraps an openapi-fetch result, throwing an AppError for any failure. */
export function unwrap<T>(result: { data?: T; error?: unknown; response: Response }): T {
  if (result.error !== undefined || !result.response.ok) {
    throw toAppError(
      result.response.status,
      result.error,
      result.response.headers.get('x-request-id'),
    );
  }
  return result.data as T;
}

export { AppError };
