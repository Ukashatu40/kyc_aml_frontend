// Minimal stand-in for the KYC/AML service, used only by the console's own e2e tests.
// It verifies the HS256 bearer token exactly as the real JwtAuthGuard would, then echoes the
// identity it saw, which lets the tests prove the BFF mints correct tokens. Journeys against the
// real backend run separately (see README).
import { createHmac, timingSafeEqual } from 'node:crypto';
import { createServer } from 'node:http';

const SECRET = process.env.DEMO_JWT_SECRET;
const PORT = Number(process.env.FAKE_BACKEND_PORT ?? 3199);

function verify(header) {
  const token = header?.startsWith('Bearer ') ? header.slice(7) : null;
  const [h, p, sig] = token?.split('.') ?? [];
  if (!h || !p || !sig) return null;
  const expected = createHmac('sha256', SECRET).update(`${h}.${p}`).digest();
  const given = Buffer.from(sig, 'base64url');
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
  const payload = JSON.parse(Buffer.from(p, 'base64url').toString());
  return payload.exp * 1000 > Date.now() ? payload : null;
}

createServer((req, res) => {
  const send = (status, body) => {
    res.writeHead(status, { 'content-type': 'application/json' });
    res.end(JSON.stringify(body));
  };
  if (req.url === '/api/v1/health') {
    const up = { status: 'UP', circuitBreaker: 'CLOSED', latencyMs: 3 };
    return send(200, {
      status: 'DEGRADED',
      vendorMode: 'simulated',
      timestamp: new Date().toISOString(),
      dependencies: {
        database: { status: 'UP', latencyMs: 1 },
        vendors: {
          digilocker: up,
          ckyc: up,
          video_kyc: up,
          aml_screening: {
            status: 'DOWN',
            circuitBreaker: 'OPEN',
            error: 'raw vendor exception: ECONNRESET at 10.0.0.7',
          },
          bvn: up,
          nin: up,
        },
      },
    });
  }
  const claims = verify(req.headers.authorization);
  if (!claims) {
    return send(401, {
      error: { code: 'AUTHENTICATION_ERROR', message: 'Invalid or expired token' },
    });
  }
  if (req.method === 'POST' && /^\/api\/v1\/kyc\/[0-9a-f-]{36}\/retry$/.test(req.url ?? '')) {
    // Like Fastify: a request that declares JSON but sends nothing is a 400.
    if (req.headers['content-type']) {
      return send(400, { error: { code: 'VALIDATION_ERROR', message: 'Body cannot be empty' } });
    }
    return send(200, { status: 'VERIFIED', retryPending: false });
  }
  if (req.url?.startsWith('/api/v1/kyc/requests')) {
    return send(200, {
      items: [],
      page: 1,
      pageSize: 20,
      total: 0,
      seen: { roles: claims.roles, customerId: claims.customerId ?? null },
    });
  }
  send(404, { error: { code: 'NOT_FOUND', message: 'not found' } });
}).listen(PORT, () => console.log(`fake backend on ${PORT}`));
