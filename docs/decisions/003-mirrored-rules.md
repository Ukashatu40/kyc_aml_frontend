# ADR-003: Rules the UI mirrors from the backend, and how drift is caught

**Status:** accepted

## Context

A few screens need rules the backend enforces but does not expose as data: the tier ladder per
jurisdiction, the AML classification thresholds (80 and 95), the risk threshold (60), minimum
justification lengths (10 and 50), and which roles may call which endpoint.

## Decision

The UI keeps small, named copies (`lib/format/tiers.ts`, `features/aml/thresholds.ts`,
`lib/bff/allowlist.ts`) and uses them **only to guide the user** (offer valid choices, preview a
batch's effect, hide what a role cannot do). The backend re-checks everything and its answer wins:
a mismatch surfaces as an ordinary error, never as silent wrong behaviour.

Types for requests and responses are generated from the backend's OpenAPI document; CI regenerates
them and fails on any difference.

## Consequences

- If a threshold changes in the backend, the batch preview here becomes wrong until updated. Each
  copy cites its source and has a unit test pinning the boundaries.
- A cleaner fix would be for the backend to publish these values; worth doing if they start changing.
