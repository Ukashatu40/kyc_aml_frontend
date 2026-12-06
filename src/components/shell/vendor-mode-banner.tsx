'use client';

import { useHealth } from '@/features/health/use-health';
import type { VendorMode } from '@/lib/server/vendor-mode';

/**
 * Keeps it obvious when verification providers are not real. Rendered on every page of the shell
 * so a screenshot or a demo can never be mistaken for live integrations. The server passes the
 * mode it saw, so the banner is in the first paint; the browser's health poll keeps it current.
 */
export function VendorModeBanner({ initialMode }: { initialMode: VendorMode }) {
  const { data } = useHealth();
  const mode = data ? data.vendorMode : initialMode;
  if (mode !== 'simulated' && mode !== 'placeholder') return null;
  return (
    <div
      role="note"
      className="border-b border-border bg-canvas px-4 py-2 text-center text-sm text-ink-muted"
    >
      {mode === 'simulated' ? (
        <>
          <strong className="font-semibold text-ink">Simulated verification providers.</strong>{' '}
          Results are scripted for demonstration; no real BVN, NIN, CKYC or sanctions lists are
          queried.
        </>
      ) : (
        <>
          <strong className="font-semibold text-ink">Providers not connected.</strong> Verification
          calls to external providers will fail in this deployment.
        </>
      )}
    </div>
  );
}
