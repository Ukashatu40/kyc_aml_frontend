import { describe, expect, it } from 'vitest';
import { higherTiers } from '@/lib/format/tiers';

describe('higherTiers', () => {
  it('offers only tiers above the current one, on the customer’s own ladder', () => {
    expect(higherTiers('MINIMUM', 'INDIA')).toEqual(['FULL', 'EDD']);
    expect(higherTiers('CBN_TIER_2', 'NIGERIA')).toEqual(['CBN_TIER_3']);
  });

  it('offers nothing at the top of a ladder', () => {
    expect(higherTiers('EDD', 'INDIA')).toEqual([]);
    expect(higherTiers('CBN_TIER_3', 'NIGERIA')).toEqual([]);
  });
});
