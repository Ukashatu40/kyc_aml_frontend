# Security notes

| Threat                 | Control                                                                                                           | Verified by                                                                |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| Script injection (XSS) | React escaping, no `dangerouslySetInnerHTML`, nonce-based CSP with `object-src 'none'` and no third-party origins | `tests/e2e` and the all-routes sweep fail on any CSP violation             |
| Token theft            | No token in the browser; encrypted `httpOnly` session cookie                                                      | `tests/e2e/shell.spec.ts` (cookie flags, empty storage, no JWT in the DOM) |
| CSRF                   | `SameSite=Lax`, same-origin check and custom header on every mutation                                             | `tests/unit/bff.test.ts`, `tests/e2e`                                      |
| Clickjacking           | `frame-ancestors 'none'`, `X-Frame-Options: DENY`                                                                 | header check in e2e                                                        |
| Open redirect          | Post-sign-in destination accepted only as a same-origin relative path                                             | `tests/unit/auth.test.ts`, e2e                                             |
| Open proxy / SSRF      | Upstream host from env only; method + path + role allow-list                                                      | `tests/unit/bff.test.ts`, e2e                                              |
| Information leakage    | Curated error copy; correlation id for support; staff-only provider detail                                        | `tests/unit/errors.test.ts`, `tests/e2e/system.spec.ts`                    |
| Over-broad access      | Role checks in proxy, page, BFF; backend is the authority; customer tokens are bound to one customer              | journeys (customer cannot reach staff pages or APIs)                       |
| Dependency risk        | Lockfile; `npm audit --omit=dev` in CI (production dependencies)                                                  | CI                                                                         |

## Known limits

- `npm audit` reports findings in the lint-time chain `eslint-config-next` → `braces`. They never
  ship to the server or browser; CI gates on production dependencies only.
- The demo secret is the backend's `JWT_SECRET` (ADR-002).
- Rate limiting is not implemented in the BFF; put one in front of it for a public deployment.
- No automated screen-reader pass: axe covers machine-checkable rules only. Do a manual keyboard and
  screen-reader pass before a release.
