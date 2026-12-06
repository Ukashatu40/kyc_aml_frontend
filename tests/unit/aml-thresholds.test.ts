import { describe, expect, it } from 'vitest';
import { classify, previewCounts } from '@/features/aml/thresholds';

describe('AML classification preview', () => {
  it('uses the same boundaries as the backend: below 80 clears, 95 and above freezes', () => {
    expect(classify(79.99)).toBe('FALSE_POSITIVE');
    expect(classify(80)).toBe('AMBIGUOUS');
    expect(classify(94.99)).toBe('AMBIGUOUS');
    expect(classify(95)).toBe('TRUE_MATCH');
  });

  it('counts a mixed batch', () => {
    expect(previewCounts([10, 85, 97, 99, 50])).toEqual({
      FALSE_POSITIVE: 2,
      AMBIGUOUS: 1,
      TRUE_MATCH: 2,
    });
  });
});
