import type { ReactNode } from 'react';
import { Mark } from '@/components/shell/mark';

/**
 * An empty result is a prompt to act, not a dead end: say what is missing and what to do. The
 * open link of the mark (second link dashed) is the chain waiting for its next entry.
 */
export function EmptyState({
  title,
  children,
  action,
}: {
  title: string;
  children?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="rounded-surface border border-dashed border-border px-6 py-10">
      <Mark open className="mb-4 h-7 w-10 text-link-pending" />
      <h2 className="text-lg font-semibold">{title}</h2>
      {children ? <p className="mt-1 max-w-prose text-ink-muted">{children}</p> : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}
