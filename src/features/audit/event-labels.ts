const ACRONYMS: Record<string, string> = {
  Aml: 'AML',
  Kyc: 'KYC',
  Ckyc: 'CKYC',
  Str: 'STR',
  Pep: 'PEP',
  Edd: 'EDD',
};

/**
 * Event types arrive as PascalCase strings the backend may add to at any time, so they are
 * humanised generically instead of looked up: `AmlAlertCleared` becomes "AML alert cleared".
 */
const OVERRIDES: Record<string, string> = {
  StateTransitionGeneric: 'Status changed',
};

export function eventLabel(type: string): string {
  if (OVERRIDES[type]) return OVERRIDES[type];
  const words = type.match(/[A-Z][a-z0-9]*|[a-z0-9]+/g) ?? [type];
  const text = words.map((w) => ACRONYMS[w] ?? w.toLowerCase()).join(' ');
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export type LinkState = 'verified' | 'unchecked' | 'broken' | 'unconfirmed';

export interface ChainEvent {
  eventId: string;
  previousEventHash: string | null;
  eventHash: string;
}

/**
 * State of the link from `events[i]` to `events[i + 1]`. A link is real data: the next event's
 * previous-hash must equal this event's hash, which can be checked here. It is shown as verified
 * only once the server's full-chain check has passed too, because the server also recomputes every
 * hash from the event's contents.
 */
export function linkStates(
  events: ChainEvent[],
  verdict: { valid: boolean; brokenAtEventId: string | null } | undefined,
): LinkState[] {
  const brokenIndex = verdict?.brokenAtEventId
    ? events.findIndex((e) => e.eventId === verdict.brokenAtEventId)
    : -1;
  return events.slice(0, -1).map((current, i) => {
    const next = events[i + 1] as ChainEvent;
    if (next.previousEventHash !== current.eventHash) return 'broken';
    if (!verdict) return 'unchecked';
    if (verdict.valid) return 'verified';
    if (brokenIndex === -1) return 'unconfirmed'; // the break is on another page
    return i + 1 < brokenIndex ? 'verified' : i + 1 === brokenIndex ? 'broken' : 'unconfirmed';
  });
}
