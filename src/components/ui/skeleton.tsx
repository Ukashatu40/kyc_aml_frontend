import clsx from 'clsx';

/** Placeholder while data loads. Decorative: the surrounding region carries `aria-busy`. */
export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={clsx(
        'animate-pulse rounded-control bg-border motion-reduce:animate-none',
        className,
      )}
    />
  );
}
