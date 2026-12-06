import { AlertTriangle, CheckCircle2, CircleDashed, XCircle, type LucideIcon } from 'lucide-react';
import clsx from 'clsx';

export type Tone = 'ok' | 'attention' | 'danger' | 'neutral';

const TONES: Record<Tone, { icon: LucideIcon; classes: string }> = {
  ok: { icon: CheckCircle2, classes: 'text-verified border-verified' },
  attention: { icon: AlertTriangle, classes: 'text-attention border-attention' },
  danger: { icon: XCircle, classes: 'text-danger border-danger' },
  neutral: { icon: CircleDashed, classes: 'text-ink-muted border-border' },
};

/** Status is never colour alone: every tone has its own icon and the label is always text. */
export function StatusPill({ tone, children }: { tone: Tone; children: React.ReactNode }) {
  const { icon: Icon, classes } = TONES[tone];
  return (
    <span
      className={clsx(
        'inline-flex items-center gap-1.5 rounded-control border px-2 py-0.5 text-sm font-medium',
        classes,
      )}
    >
      <Icon aria-hidden="true" className="size-4 shrink-0" />
      {children}
    </span>
  );
}
