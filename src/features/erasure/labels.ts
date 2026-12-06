import type { Tone } from '@/components/ui/status-pill';
import type { components } from '@/lib/api/schema';

export type ErasureStatus = components['schemas']['ErasureRecordDto']['status'];
export type HoldType = components['schemas']['ErasureLegalHoldDto']['holdType'];

export const ERASURE_LABEL: Record<ErasureStatus, string> = {
  RECEIVED: 'Received',
  EVALUATING: 'Being evaluated',
  PARTIALLY_EXECUTED: 'Partly erased',
  SCHEDULED: 'Scheduled',
  COMPLETED: 'Completed',
  REJECTED: 'Rejected',
};

export const ERASURE_TONE: Record<ErasureStatus, Tone> = {
  RECEIVED: 'attention',
  EVALUATING: 'attention',
  PARTIALLY_EXECUTED: 'attention',
  SCHEDULED: 'neutral',
  COMPLETED: 'ok',
  REJECTED: 'danger',
};

export const HOLD_LABEL: Record<HoldType, string> = {
  PMLA: 'Anti-money-laundering retention (India, PMLA)',
  NIGERIA_AML_ACT: 'Anti-money-laundering retention (Nigeria)',
  ACTIVE_LOAN: 'Active loan',
  INVESTIGATION: 'Open investigation',
  LITIGATION: 'Pending litigation',
};

/** What execution really changes today, so nobody reads a stronger promise into the status. */
export const WHAT_ERASURE_DOES =
  'Executing a request anonymises the customer’s name and date of birth. Uploaded documents and the audit trail are kept.';
