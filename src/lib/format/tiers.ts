import type { Jurisdiction, KycTier } from './labels';

/**
 * Each jurisdiction has its own three-rung ladder. This mirrors the backend's tier order, which is
 * authoritative; if the two ever disagree the backend rejects the request and the UI shows that.
 */
export const TIER_LADDER: Record<Jurisdiction, KycTier[]> = {
  INDIA: ['MINIMUM', 'FULL', 'EDD'],
  NIGERIA: ['CBN_TIER_1', 'CBN_TIER_2', 'CBN_TIER_3'],
};

export function higherTiers(current: KycTier, jurisdiction: Jurisdiction): KycTier[] {
  const ladder = TIER_LADDER[jurisdiction];
  return ladder.slice(ladder.indexOf(current) + 1);
}

/** Risk above this score upgrades a customer to the enhanced-due-diligence tier. */
export const EDD_RISK_THRESHOLD = 60;
