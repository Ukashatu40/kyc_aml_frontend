# ADR-004: Personal data is hidden by default and never stored in the browser

**Status:** accepted

## Decision

- No endpoint returns customer names or dates of birth, and the console never asks for them.
- Sanctions-match names and audit-event payloads (which can hold names and justifications) are
  shown only when an officer asks, per item, and hide again on reload.
- Query data lives in memory only (short cache, no persistence plugin). Nothing goes into
  `localStorage`, `sessionStorage` or URLs; URLs carry ids and enum filters only.
- Raw error text from providers or the backend is never shown to people; messages are curated per
  error code, and the correlation id is shown so support can find the request.
- Provider error text is shown on the system page to signed-in staff only.
- No analytics, session replay or third-party requests; fonts are self-hosted. The CSP forbids other
  origins.
- The chain check's wording is deliberately modest: "no break detected in the covered fields", plus a
  disclosure of what the fingerprint does and does not cover. It never claims tamper-proofing.
