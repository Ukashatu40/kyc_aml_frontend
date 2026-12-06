# ADR-001: A server-side proxy (BFF) and a session that holds identity, not a token

**Status:** accepted

## Context

The backend authenticates with a bearer JWT and has no login of its own. A browser app that holds a
JWT in JavaScript (memory, `localStorage`, a readable cookie) exposes it to any script that runs on
the page, and a compliance console shows personal data, so token theft matters.

## Decision

- The browser never sees a backend token. It calls this app's own `/api/bff/*` routes.
- The session cookie is encrypted (iron-session), `httpOnly`, `SameSite=Lax`, and `Secure` in
  production. It records _who_ signed in (role, actor id, optional customer id), nothing that can be
  presented to the backend.
- For each upstream call the BFF mints a **5-minute** token for that identity and forwards it. No
  long-lived bearer exists anywhere.
- The BFF is an **allow-list** (`src/lib/bff/allowlist.ts`) of method + path + roles. Anything not
  listed (webhooks, metrics, any other host) is refused before a request is made. Mutations must be
  same-origin and carry `x-requested-with: kyc-console`.
- Idle timeout 15 minutes (sliding, extended by real activity); absolute timeout 8 hours.

## Consequences

- XSS cannot exfiltrate a usable credential; CSRF is covered by `SameSite`, the origin check and the
  custom header.
- Every action costs one extra hop. Acceptable for this tool.
- Roles are checked in four places (proxy, page, BFF, backend). The backend is the authority; the
  other three only decide what to show and what not to forward.

## Alternatives considered

- Token in `localStorage` or a readable cookie: simplest, rejected for the reason above.
- Direct browser-to-backend calls with CORS: would need the token in the browser.
