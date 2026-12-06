import { describe, expect, it } from 'vitest';
import { eventLabel, linkStates } from '@/features/audit/event-labels';
import { parseIds } from '@/features/reports/rbi-report';

const ev = (id: string, prev: string | null, hash: string) => ({
  eventId: id,
  previousEventHash: prev,
  eventHash: hash,
});
const chain = [ev('a', null, 'h1'), ev('b', 'h1', 'h2'), ev('c', 'h2', 'h3'), ev('d', 'h3', 'h4')];

describe('linkStates', () => {
  it('draws links as unchecked until the server has checked the chain', () => {
    expect(linkStates(chain, undefined)).toEqual(['unchecked', 'unchecked', 'unchecked']);
  });

  it('draws every link verified when the chain check passes', () => {
    expect(linkStates(chain, { valid: true, brokenAtEventId: null })).toEqual([
      'verified',
      'verified',
      'verified',
    ]);
  });

  it('breaks the link into the failing event and leaves later ones unconfirmed', () => {
    expect(linkStates(chain, { valid: false, brokenAtEventId: 'c' })).toEqual([
      'verified',
      'broken',
      'unconfirmed',
    ]);
  });

  it('does not claim anything when the break is on another page', () => {
    expect(linkStates(chain, { valid: false, brokenAtEventId: 'elsewhere' })).toEqual([
      'unconfirmed',
      'unconfirmed',
      'unconfirmed',
    ]);
  });

  it('shows a link as broken when the hashes do not line up, even if the server said valid', () => {
    const tampered = [ev('a', null, 'h1'), ev('b', 'WRONG', 'h2')];
    expect(linkStates(tampered, { valid: true, brokenAtEventId: null })).toEqual(['broken']);
  });
});

describe('eventLabel', () => {
  it('turns PascalCase into a sentence and keeps acronyms', () => {
    expect(eventLabel('AmlAlertCleared')).toBe('AML alert cleared');
    expect(eventLabel('ManualTierEscalation')).toBe('Manual tier escalation');
    expect(eventLabel('KycInitiated')).toBe('KYC initiated');
  });

  it('copes with a type it has never seen', () => {
    expect(eventLabel('SomethingNew2')).toBe('Something new2');
  });
});

describe('parseIds', () => {
  const a = '3f2b8c1e-5a7d-4e9a-8d1c-0b6e4a2f9c11';
  const b = '9c1d2e3f-4a5b-4c6d-8e7f-0a1b2c3d4e5f';
  it('splits on whitespace, commas and semicolons, and drops duplicates', () => {
    expect(parseIds(`${a}, ${b}\n${a};`)).toEqual({ valid: [a, b], invalid: [] });
  });
  it('reports entries that are not UUIDs', () => {
    expect(parseIds(`${a} nonsense`).invalid).toEqual(['nonsense']);
  });
});
