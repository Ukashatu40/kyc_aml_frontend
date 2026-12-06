import clsx from 'clsx';

/**
 * The console's mark: two interlocked links of the audit chain. `open` draws the second link
 * dashed, for empty states where the next link has not been made yet. Always decorative.
 */
export function Mark({ className, open = false }: { className?: string; open?: boolean }) {
  return (
    <svg
      viewBox="0 0 28 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      aria-hidden="true"
      className={clsx('shrink-0', className)}
    >
      <rect x="1.5" y="4" width="14" height="12" rx="6" />
      <rect
        x="12.5"
        y="4"
        width="14"
        height="12"
        rx="6"
        strokeDasharray={open ? '3 3' : undefined}
      />
    </svg>
  );
}
