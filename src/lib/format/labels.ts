import type { Tone } from '@/components/ui/status-pill';
import type { components } from '@/lib/api/schema';

type Schemas = components['schemas'];
export type VerificationStatus = Schemas['KycStatusResponseDto']['status'];
export type KycTier = Schemas['KycStatusResponseDto']['tier'];
export type Phase = Schemas['KycStatusResponseDto']['phase'];
export type Jurisdiction = Schemas['CustomerSummaryDto']['jurisdiction'];
export type DocumentType = Schemas['UploadDocumentRequestDto']['documentType'];

export const STATUS_LABEL: Record<VerificationStatus, string> = {
  NOT_STARTED: 'Not started',
  INITIATED: 'Started',
  DOCUMENTS_PENDING: 'Waiting for documents',
  DOCUMENTS_RECEIVED: 'Documents received',
  VERIFICATION_IN_PROGRESS: 'Verifying',
  VENDOR_CALLBACK_AWAITED: 'Waiting for a provider',
  VERIFIED: 'Verified',
  REJECTED: 'Rejected',
  ESCALATED_TO_MANUAL: 'Needs officer review',
  EXPIRED: 'Expired',
  RE_VERIFICATION_REQUIRED: 'Re-verification required',
  SUSPENDED: 'Suspended',
};

export const STATUS_TONE: Record<VerificationStatus, Tone> = {
  NOT_STARTED: 'neutral',
  INITIATED: 'neutral',
  DOCUMENTS_PENDING: 'attention',
  DOCUMENTS_RECEIVED: 'neutral',
  VERIFICATION_IN_PROGRESS: 'neutral',
  VENDOR_CALLBACK_AWAITED: 'attention',
  VERIFIED: 'ok',
  REJECTED: 'danger',
  ESCALATED_TO_MANUAL: 'attention',
  EXPIRED: 'danger',
  RE_VERIFICATION_REQUIRED: 'attention',
  SUSPENDED: 'danger',
};

export const TIER_LABEL: Record<KycTier, string> = {
  MINIMUM: 'Minimum (India)',
  FULL: 'Full (India)',
  EDD: 'Enhanced due diligence (India)',
  CBN_TIER_1: 'CBN Tier 1',
  CBN_TIER_2: 'CBN Tier 2',
  CBN_TIER_3: 'CBN Tier 3',
};

export const JURISDICTION_LABEL: Record<Jurisdiction, string> = {
  INDIA: 'India',
  NIGERIA: 'Nigeria',
};

export const DOCUMENT_LABEL: Record<DocumentType, string> = {
  AADHAAR: 'Aadhaar',
  PAN: 'PAN card',
  DRIVING_LICENCE: 'Driving licence',
  ADDRESS_PROOF: 'Proof of address',
  INCOME_PROOF: 'Proof of income',
  VIDEO_RECORDING: 'Video recording',
  PHOTOGRAPH: 'Photograph',
  OTHER: 'Other document',
};

/** The ordered stages shown on a request's progress tracker, by customer-safe phase. */
export const PHASE_LABEL: Record<Phase, string> = {
  STARTING: 'Starting',
  AWAITING_DOCUMENTS: 'Waiting for documents',
  VERIFYING: 'Verifying',
  WAITING_ON_VENDOR: 'Waiting on a provider outage',
  AWAITING_VENDOR_RESPONSE: 'Waiting for a provider response',
  UNDER_REVIEW: 'Under officer review',
  VERIFIED: 'Verified',
  REJECTED: 'Rejected',
  EXPIRED: 'Expired',
  RE_VERIFICATION_REQUIRED: 'Re-verification required',
  SUSPENDED: 'Suspended',
};

/** Statuses that will not change without someone acting, so polling can stop. */
export const SETTLED_STATUSES: ReadonlySet<VerificationStatus> = new Set([
  'VERIFIED',
  'REJECTED',
  'EXPIRED',
  'SUSPENDED',
  'RE_VERIFICATION_REQUIRED',
  'ESCALATED_TO_MANUAL',
  'DOCUMENTS_PENDING',
  'NOT_STARTED',
]);
