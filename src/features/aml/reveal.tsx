'use client';

import { useState } from 'react';

/**
 * Matched names are personal data from a sanctions list. They stay hidden until an officer asks to
 * see one, and hide again on reload; nothing about the reveal is stored. `who` names the row (the
 * customer reference) so each button's accessible name says which match it reveals.
 */
export function RevealName({ name, who }: { name: string; who: string }) {
  const [shown, setShown] = useState(false);
  return shown ? (
    <span>
      {name}{' '}
      <button
        type="button"
        aria-label={`Hide name for customer ${who}`}
        className="text-sm text-primary underline underline-offset-4"
        onClick={() => setShown(false)}
      >
        Hide
      </button>
    </span>
  ) : (
    <button
      type="button"
      aria-label={`Show name for customer ${who}`}
      className="text-sm text-primary underline underline-offset-4"
      onClick={() => setShown(true)}
    >
      Show name
    </button>
  );
}
