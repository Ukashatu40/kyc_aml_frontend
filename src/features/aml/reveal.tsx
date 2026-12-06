'use client';

import { useState } from 'react';

/**
 * Matched names are personal data from a sanctions list. They stay hidden until an officer asks to
 * see one, and hide again on reload; nothing about the reveal is stored.
 */
export function RevealName({ name }: { name: string }) {
  const [shown, setShown] = useState(false);
  return shown ? (
    <span>
      {name}{' '}
      <button
        type="button"
        className="text-sm underline underline-offset-4"
        onClick={() => setShown(false)}
      >
        Hide
      </button>
    </span>
  ) : (
    <button
      type="button"
      className="text-sm underline underline-offset-4"
      onClick={() => setShown(true)}
    >
      Show name
    </button>
  );
}
