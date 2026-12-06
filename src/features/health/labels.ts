import type { Tone } from '@/components/ui/status-pill';

export const VENDOR_LABELS: Record<string, string> = {
  digilocker: 'DigiLocker (India documents)',
  ckyc: 'CKYC registry (India)',
  video_kyc: 'Video KYC',
  aml_screening: 'AML sanctions screening',
  bvn: 'BVN (Nigeria bank number)',
  nin: 'NIN (Nigeria national ID)',
};

export const CIRCUIT_COPY = {
  CLOSED: 'Closed: accepting calls',
  HALF_OPEN: 'Half-open: testing recovery',
  OPEN: 'Open: calls blocked',
} as const;

export const OVERALL: Record<string, { tone: Tone; text: string }> = {
  HEALTHY: { tone: 'ok', text: 'All systems working' },
  DEGRADED: { tone: 'attention', text: 'Some providers are unavailable' },
  UNHEALTHY: { tone: 'danger', text: 'The service is not working' },
};

export function circuitTone(state: string): Tone {
  return state === 'CLOSED' ? 'ok' : state === 'HALF_OPEN' ? 'attention' : 'danger';
}
