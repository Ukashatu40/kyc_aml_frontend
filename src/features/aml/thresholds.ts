/**
 * How batch classification sorts a match by confidence. These mirror the backend's constants
 * (aml-classification-thresholds.ts), which are authoritative; the UI uses them only to preview
 * what a batch will do before the officer confirms it.
 */
export const FALSE_POSITIVE_BELOW = 80;
export const TRUE_MATCH_FROM = 95;

export type Classification = 'FALSE_POSITIVE' | 'AMBIGUOUS' | 'TRUE_MATCH';

export function classify(confidencePercent: number): Classification {
  if (confidencePercent < FALSE_POSITIVE_BELOW) return 'FALSE_POSITIVE';
  if (confidencePercent >= TRUE_MATCH_FROM) return 'TRUE_MATCH';
  return 'AMBIGUOUS';
}

export function previewCounts(confidences: number[]) {
  const counts = { FALSE_POSITIVE: 0, AMBIGUOUS: 0, TRUE_MATCH: 0 };
  for (const c of confidences) counts[classify(c)] += 1;
  return counts;
}
