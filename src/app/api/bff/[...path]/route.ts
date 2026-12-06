import { randomUUID } from 'node:crypto';
import { NextResponse, type NextRequest } from 'next/server';
import { env } from '@/lib/env';
import { backendTokenFor } from '@/lib/auth/demo-token';
import { isLive, openSession } from '@/lib/auth/session';
import { matchRoute, roleMayCall } from '@/lib/bff/allowlist';
import { isSameOriginMutation } from '@/lib/bff/guard';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
// Uploads run the whole verification workflow synchronously, so allow a long upstream wait.
const UPSTREAM_TIMEOUT_MS = 60_000;
const MAX_BODY_BYTES = 7 * 1024 * 1024;

type Ctx = { params: Promise<{ path: string[] }> };

function problem(status: number, code: string, message: string, correlationId: string) {
  return NextResponse.json(
    { error: { code, message, correlationId, timestamp: new Date().toISOString() } },
    { status, headers: { 'Cache-Control': 'no-store', 'x-request-id': correlationId } },
  );
}

async function handle(request: NextRequest, ctx: Ctx): Promise<NextResponse> {
  const supplied = request.headers.get('x-request-id');
  const correlationId = supplied && UUID.test(supplied) ? supplied : randomUUID();
  const { DEMO_MODE, BACKEND_URL } = env();

  const { path } = await ctx.params;
  // Reject anything that could escape the /api/v1 prefix before matching.
  if (path.some((seg) => seg === '' || seg === '.' || seg === '..' || seg.includes('\\'))) {
    return problem(404, 'NOT_FOUND', 'Unknown route', correlationId);
  }
  const upstreamPath = path.join('/');

  const match = matchRoute(request.method, upstreamPath, DEMO_MODE);
  if (match.kind === 'not-found') return problem(404, 'NOT_FOUND', 'Unknown route', correlationId);
  if (match.kind === 'method-not-allowed') {
    return problem(405, 'HTTP_ERROR', 'Method not allowed', correlationId);
  }

  const isMutation = request.method !== 'GET';
  if (isMutation && !isSameOriginMutation(request.headers)) {
    return problem(403, 'AUTHORISATION_ERROR', 'Cross-origin request refused', correlationId);
  }

  const session = await openSession();
  const live = isLive(session);
  if (match.access !== 'public') {
    if (!live) return problem(401, 'AUTHENTICATION_ERROR', 'Your session has ended', correlationId);
    if (!roleMayCall(match.access, session.role)) {
      return problem(403, 'AUTHORISATION_ERROR', 'Your role cannot do this', correlationId);
    }
  }

  // Actions such as "retry" are POSTs with no body; those pass through without a content type
  // (the backend rejects an empty body that claims to be JSON). Anything with a body must be JSON.
  let body: string | undefined;
  if (isMutation) {
    const text = await request.text();
    if (text.length > MAX_BODY_BYTES) {
      return problem(413, 'VALIDATION_ERROR', 'Request body is too large', correlationId);
    }
    if (text.length > 0) {
      if (!request.headers.get('content-type')?.toLowerCase().startsWith('application/json')) {
        return problem(415, 'VALIDATION_ERROR', 'Send JSON', correlationId);
      }
      body = text;
    }
  }

  const headers: Record<string, string> = {
    accept: 'application/json',
    'x-request-id': correlationId,
  };
  if (body !== undefined) headers['content-type'] = 'application/json';
  if (live) {
    headers.authorization = `Bearer ${await backendTokenFor(session)}`;
    // Sliding idle timeout: any real activity extends the session.
    session.lastActiveAt = Date.now();
    await session.save();
  }

  let upstream: Response;
  try {
    upstream = await fetch(`${BACKEND_URL}/api/v1/${upstreamPath}${request.nextUrl.search}`, {
      method: request.method,
      headers,
      body,
      cache: 'no-store',
      redirect: 'error',
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
    });
  } catch {
    return problem(502, 'UPSTREAM_UNAVAILABLE', 'The service could not be reached', correlationId);
  }

  const text = await upstream.text();
  // Pass JSON through unchanged; replace anything else (HTML error pages, proxies) with a curated error.
  if (!upstream.headers.get('content-type')?.includes('application/json')) {
    if (upstream.ok && upstream.status === 204) return new NextResponse(null, { status: 204 });
    return problem(
      502,
      'UPSTREAM_UNAVAILABLE',
      'Unexpected response from the service',
      correlationId,
    );
  }
  return new NextResponse(text, {
    status: upstream.status,
    headers: {
      'content-type': 'application/json',
      'Cache-Control': 'no-store',
      'x-request-id': upstream.headers.get('x-request-id') ?? correlationId,
    },
  });
}

export const GET = handle;
export const POST = handle;
