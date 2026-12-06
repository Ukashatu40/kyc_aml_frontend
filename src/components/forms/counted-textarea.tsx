import { forwardRef, type TextareaHTMLAttributes } from 'react';
import { inputClass } from './field';

/**
 * A textarea with a minimum length and a visible count. The count is plain text tied to the field
 * with aria-describedby (not a live region), so screen-reader users hear it on demand rather than
 * on every keystroke.
 */
export const CountedTextarea = forwardRef<
  HTMLTextAreaElement,
  TextareaHTMLAttributes<HTMLTextAreaElement> & { length: number; min: number; countId: string }
>(function CountedTextarea({ length, min, countId, className, ...rest }, ref) {
  const remaining = Math.max(0, min - length);
  return (
    <>
      <textarea
        ref={ref}
        rows={5}
        {...rest}
        aria-describedby={[rest['aria-describedby'], countId].filter(Boolean).join(' ')}
        className={`${inputClass} ${className ?? ''}`}
      />
      <p id={countId} className="mt-1 text-sm text-ink-muted">
        {length} characters.{' '}
        {remaining > 0 ? `${remaining} more needed (minimum ${min}).` : `Minimum of ${min} met.`}
      </p>
    </>
  );
});
