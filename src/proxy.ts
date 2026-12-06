import { NextResponse, type NextRequest } from 'next/server';
import { unsealData } from 'iron-session';
import { buildCsp } from '@/lib/security/csp';
import { canOpen, isPublicPath } from '@/lib/auth/route-policy';
import {
  ABSOLUTE_TIMEOUT_MS,
  SESSION_COOKIE,
  isLive,
  type SessionData,
} from '@/lib/auth/session-policy';

async function readSession(request: NextRequest): Promise<SessionData | null> {
  const sealed = request.cookies.get(SESSION_COOKIE)?.value;
  const password = process.env.SESSION_SECRET;
  if (!sealed || !password) return null;
  try {
    const data = await unsealData<Partial<SessionData>>(sealed, {
      password,
      ttl: ABSOLUTE_TIMEOUT_MS / 1000,
    });
    return isLive(data) ? data : null;
  } catch {
    return null;
  }
}

/**
 * Runs before every page request: sets the per-request CSP nonce, sends signed-out visitors to
 * sign-in, and applies the role policy so a page added later cannot forget to. Pages still
 * re-verify (requireAccess) and the BFF and backend re-check every call; the proxy is one layer.
 */
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (!pathname.startsWith('/api/') && !isPublicPath(pathname)) {
    const session = await readSession(request);
    if (!session) {
      const url = new URL('/sign-in', request.url);
      if (pathname !== '/') url.searchParams.set('returnTo', pathname);
      return NextResponse.redirect(url);
    }
    if (!canOpen(session.role, pathname)) {
      return NextResponse.redirect(new URL('/forbidden', request.url));
    }
  }

  const nonce = Buffer.from(crypto.randomUUID()).toString('base64');
  const csp = buildCsp(nonce, process.env.NODE_ENV === 'development');

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set('x-nonce', nonce);
  requestHeaders.set('Content-Security-Policy', csp);

  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set('Content-Security-Policy', csp);
  return response;
}

export const config = {
  // The app icon is public and carries no data, so it skips the session check like the favicon.
  matcher: [{ source: '/((?!_next/static|_next/image|favicon.ico|icon.svg).*)' }],
};
