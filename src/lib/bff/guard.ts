/** Custom header every mutation must carry; a cross-site form cannot set it. */
export const CSRF_HEADER = 'x-requested-with';
export const CSRF_VALUE = 'kyc-console';

/**
 * Same-origin check for state-changing calls: the Origin header must name the host that received
 * the request, and the custom header must be present. SameSite=Lax on the session cookie is the
 * first line of defence; this is the second.
 */
export function isSameOriginMutation(headers: Headers): boolean {
  if (headers.get(CSRF_HEADER) !== CSRF_VALUE) return false;
  const origin = headers.get('origin');
  const host = headers.get('x-forwarded-host') ?? headers.get('host');
  if (!origin || !host) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}
