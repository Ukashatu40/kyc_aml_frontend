import { StatusPill } from './status-pill';
import { STATUS_LABEL, STATUS_TONE, type VerificationStatus } from '@/lib/format/labels';

export function RequestStatusPill({ status }: { status: VerificationStatus }) {
  return <StatusPill tone={STATUS_TONE[status]}>{STATUS_LABEL[status]}</StatusPill>;
}
