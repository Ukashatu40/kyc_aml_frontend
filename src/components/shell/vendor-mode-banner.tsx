'use client';

import { useHealth } from '@/features/health/use-health';

/**
 * Keeps it obvious when verification providers are not real. Rendered on every page of the shell
 * so a screenshot or a demo can never be mistaken for live integrations.
 */
export function VendorModeBanner() {
  const { data } = useHealth();
  if (!data || (data.vendorMode !== 'simulated' && data.vendorMode !== 'placeholder')) return null;
  const simulated = data.vendorMode === 'simulated';
  return (
    <div role="note" className="border-b border-attention bg-surface px-4 py-2 text-center text-sm">
      {simulated ? (
        <>
          <strong className="font-semibold">Simulated verification providers.</strong> Results are
          scripted for demonstration; no real BVN, NIN, CKYC or sanctions lists are queried.
        </>
      ) : (
        <>
          <strong className="font-semibold">Providers not connected.</strong> Verification calls to
          external providers will fail in this deployment.
        </>
      )}
    </div>
  );
}
