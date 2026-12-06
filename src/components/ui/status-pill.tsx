import {
  AlertTriangle,
  CheckCircle2,
  CircleDashed,
  Clock,
  XCircle,
  type LucideIcon,
} from 'lucide-react';
import clsx from 'clsx';

/**
 * - `attention`: a person on this team has to act (amber is reserved for that alone).
 * - `waiting`: someone else has to act first: the customer, a provider, a schedule.
 * - `neutral`: in motion or not started; nobody needs to do anything.
 */
export type Tone = 'ok' | 'attention' | 'waiting' | 'danger' | 'neutral';

const TONES: Record<Tone, { icon: LucideIcon; classes: string }> = {
  ok: { icon: CheckCircle2, classes: 'text-verified border-verified/45' },
  attention: { icon: AlertTriangle, classes: 'text-attention border-attention/55' },
  waiting: { icon: Clock, classes: 'text-ink-muted border-border' },
  danger: { icon: XCircle, classes: 'text-danger border-danger/45' },
  neutral: { icon: CircleDashed, classes: 'text-ink-muted border-border' },
};

/** Status is never colour alone: every tone has its own icon and the label is always text. */
export function StatusPill({ tone, children }: { tone: Tone; children: React.ReactNode }) {
  const { icon: Icon, classes } = TONES[tone];
  return (
    <span
      className={clsx(
        'inline-flex items-center gap-1.5 rounded-full border bg-surface py-0.5 pl-2 pr-2.5 text-sm font-medium whitespace-nowrap',
        classes,
      )}
    >
      <Icon aria-hidden="true" className="size-3.5 shrink-0" />
      {children}
    </span>
  );
}
