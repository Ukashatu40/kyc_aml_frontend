# Compliance Console

A secure, accessible web console for the [KYC/AML Orchestration Service](..): work the AML review
queue, decide manual-review cases, follow a verification to completion, and inspect the
hash-chained audit trail. Built for compliance officers and operations staff in India and Nigeria.

> **Status:** feature-complete against the backend: sign-in, customers and risk, verification
> requests (upload, retry, escalation, officer decision), the AML queue, the audit trail with chain
> check, inspection reports, erasure for officers and a customer portal. Verified end to end against
> the real backend with simulated providers.

## Principles

- **The backend is the authority.** The UI shows what the API returns and never invents behaviour.
- **The browser never holds the access token.** A server-side layer (BFF) keeps it in an encrypted,
  httpOnly cookie session and calls the backend on the browser's behalf.
- **Typed contract.** API types are generated from the backend's OpenAPI document; CI fails if they drift.

## Getting started

1. Start the backend (from the repo root, with Postgres and Redis running):
   `VENDOR_MODE=simulated npm run start:dev`. It listens on port 3000.
2. Seed demo customers (from the repo root): `npm run demo -- seed`. It prints each customer ID.
3. Configure this console:

   ```bash
   cp .env.example .env.local
   ```

   In `.env.local` set `DEMO_JWT_SECRET` to the backend's `JWT_SECRET` (from its `.env`) and
   `SESSION_SECRET` to any random string of 32 or more characters (`openssl rand -base64 32`).

4. Run it: `npm install && npm run dev`, then open <http://localhost:3001>.

If every page says "Sign-in isn't available", `DEMO_MODE` isn't `true` in `.env.local`; restart the
dev server after changing it. The console runs on port 3001 so it doesn't collide with the backend.

Run the backend with `VENDOR_MODE=simulated` to exercise full verification journeys without real
vendor credentials. Simulated vendors are scripted stand-ins, not integrations.

## Sign-in and the BFF

There is no login in the backend (authentication belongs to the lending platform), so this console
ships a **demo sign-in**: a role picker, clearly labelled, that exists only when `DEMO_MODE=true`.
Nobody is authenticated; it is the one module (`src/lib/auth/demo-token.ts`) a real identity provider
would replace.

- The session cookie is encrypted, httpOnly and `SameSite=Lax`, with a 15-minute idle and 8-hour
  absolute limit. It holds _who_ signed in, never a token.
- Browser calls go to `/api/bff/*`. The BFF checks the session and role, mints a 5-minute backend
  token for that call, forwards it and returns the JSON. The browser never sees a token.
- The BFF is an allow-list (`src/lib/bff/allowlist.ts`): unlisted routes (webhooks, metrics) are
  refused, and mutations must be same-origin and carry `x-requested-with: kyc-console`.
- Roles are checked in four places: the proxy (`src/proxy.ts`), each page (`requireAccess`), the
  BFF and the backend. The backend is the authority.

Set `DEMO_JWT_SECRET` to the backend's `JWT_SECRET` and `BACKEND_URL` to where it runs (see
`.env.example`).

## Scripts

| Command                               | Purpose                                                    |
| ------------------------------------- | ---------------------------------------------------------- |
| `npm run api:sync`                    | Copy the backend's `docs/api/openapi.json` into `openapi/` |
| `npm run api:types`                   | Regenerate `src/lib/api/schema.d.ts` from it               |
| `npm run lint` / `typecheck` / `test` | Static checks and unit tests                               |
| `npm run test:e2e`                    | Playwright journeys, including axe accessibility checks    |

## Deploying

`Dockerfile` builds a standalone server (Node 24, unprivileged user, port 3001):

```bash
docker build -t kyc-console .
docker run -p 3001:3001 \
  -e BACKEND_URL=https://your-backend.example \
  -e SESSION_SECRET="$(openssl rand -base64 32)" \
  kyc-console
```

Without `DEMO_MODE` the console has no sign-in of its own and says so; connect it to your identity
provider by replacing `src/lib/auth/demo-token.ts` and the sign-in page (see
`docs/decisions/002-demo-sign-in.md`). For a public demo, also set `DEMO_MODE=true` and
`DEMO_JWT_SECRET`, and point `BACKEND_URL` at a backend running `VENDOR_MODE=simulated`.
Use HTTPS (the session cookie is `Secure` in production) and put a rate limiter in front.

The free hosted demo runs this console on Vercel (Hobby) against the backend on Render; the full
recipe, including the shared `JWT_SECRET` / `DEMO_JWT_SECRET`, is in the backend's
`docs/deployment.md`. On Vercel set `BACKEND_URL`, `DEMO_MODE=true`, `DEMO_JWT_SECRET` and
`SESSION_SECRET` as Production environment variables; the Dockerfile is not used there.

## Documentation

- `docs/screens.md`: every route, its roles and its designed states
- `docs/security.md`: threats, controls and how each is verified
- `docs/decisions/`: ADRs for the BFF and session, demo sign-in, mirrored rules, personal data

## Security posture

Strict nonce-based CSP (`src/proxy.ts`), no third-party origins (fonts are self-hosted), frame
embedding denied, `Referrer-Policy: no-referrer`, and no `X-Powered-By`. Design tokens are checked
for WCAG AA contrast in both themes by `tests/unit/contrast.test.ts`.
