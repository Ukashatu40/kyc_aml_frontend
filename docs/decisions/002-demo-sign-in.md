# ADR-002: Demo sign-in behind a flag, as the only module a real identity provider replaces

**Status:** accepted

## Context

The backend deliberately has no login: authentication belongs to the lending platform in front of
it. A portfolio demo still needs a way to act as each role.

## Decision

- A labelled **role picker** at `/sign-in`, available only when `DEMO_MODE=true`. Nobody is
  authenticated and the page says so. With the flag off, the page explains that sign-in isn't set up
  (it must not look like a missing page).
- The demo token is signed with the backend's own secret in one place,
  `src/lib/auth/demo-token.ts`. A real deployment swaps that function for a token from the
  organisation's identity provider; nothing else changes.
- Simulated vendors are labelled on every page by a banner driven by the backend's `/health`.

## Consequences

- `DEMO_MODE=true` must never be set where real data lives. `.env.example` says so.
- The demo secret equals the backend's `JWT_SECRET`, so anyone with server access can mint any role.
  That is inherent to a demo and is why it is off by default in production.
