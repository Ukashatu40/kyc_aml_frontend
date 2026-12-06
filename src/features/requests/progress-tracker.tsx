import { Check } from 'lucide-react';
import clsx from 'clsx';
import type { VerificationStatus } from '@/lib/format/labels';

type StageState = 'done' | 'current' | 'upcoming' | 'skipped';

interface Stage {
  label: string;
  state: StageState;
  note?: string;
}

/** Where a request is in its life. These four stages are a real sequence, so they are numbered. */
export function stagesFor(status: VerificationStatus, hasDocumentStep: boolean): Stage[] {
  const position: Record<VerificationStatus, number> = {
    NOT_STARTED: 0,
    INITIATED: 0,
    DOCUMENTS_PENDING: 1,
    DOCUMENTS_RECEIVED: 1,
    VERIFICATION_IN_PROGRESS: 2,
    VENDOR_CALLBACK_AWAITED: 2,
    ESCALATED_TO_MANUAL: 3,
    VERIFIED: 4,
    REJECTED: 4,
    EXPIRED: 4,
    RE_VERIFICATION_REQUIRED: 4,
    SUSPENDED: 4,
  };
  const at = position[status];
  const labels = ['Started', 'Documents', 'Verification', 'Decision'];
  return labels.map((label, i) => {
    if (i === 1 && !hasDocumentStep)
      return { label, state: 'skipped' as const, note: 'Not needed for this tier' };
    const state: StageState =
      i < at ? 'done' : i === at && at < 4 ? 'current' : at === 4 ? 'done' : 'upcoming';
    const note = i === 3 && status === 'ESCALATED_TO_MANUAL' ? 'Waiting for an officer' : undefined;
    return { label, state, note };
  });
}

export function ProgressTracker({
  status,
  hasDocumentStep,
}: {
  status: VerificationStatus;
  hasDocumentStep: boolean;
}) {
  const stages = stagesFor(status, hasDocumentStep);
  return (
    <ol aria-label="Progress" className="grid gap-4 sm:grid-cols-4">
      {stages.map((s, i) => (
        <li
          key={s.label}
          aria-current={s.state === 'current' ? 'step' : undefined}
          className="flex items-start gap-3"
        >
          <span
            aria-hidden="true"
            className={clsx(
              'mt-0.5 grid size-7 shrink-0 place-items-center rounded-full border text-sm font-medium',
              s.state === 'done' && 'border-verified bg-verified text-on-primary',
              s.state === 'current' && 'border-primary text-primary',
              (s.state === 'upcoming' || s.state === 'skipped') && 'border-border text-ink-muted',
            )}
          >
            {s.state === 'done' ? (
              <Check className="size-4" />
            ) : s.state === 'skipped' ? (
              '–'
            ) : (
              i + 1
            )}
          </span>
          <span>
            <span className="block font-medium">{s.label}</span>
            <span className="block text-sm text-ink-muted">
              {s.note ??
                (s.state === 'done'
                  ? 'Done'
                  : s.state === 'current'
                    ? 'In progress'
                    : s.state === 'skipped'
                      ? ''
                      : 'Not yet')}
            </span>
          </span>
        </li>
      ))}
    </ol>
  );
}
