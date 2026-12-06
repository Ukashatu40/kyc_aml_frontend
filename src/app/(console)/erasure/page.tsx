import type { Metadata } from 'next';
import { ErasureList } from '@/features/erasure/erasure-list';
import { requireAccess } from '@/lib/auth/guard';

export const metadata: Metadata = { title: 'Erasure requests' };

export default async function ErasurePage() {
  await requireAccess('/erasure');
  return (
    <>
      <h1 className="text-title font-semibold">Erasure requests</h1>
      <p className="mt-2 max-w-prose text-ink-muted">
        Customers’ requests to have their personal data erased. Each is checked against legal holds
        before anything is changed.
      </p>
      <div className="mt-6">
        <ErasureList />
      </div>
    </>
  );
}
