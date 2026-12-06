import type { Metadata } from 'next';
import { RequestsList } from '@/features/requests/requests-list';
import { requireAccess } from '@/lib/auth/guard';

export const metadata: Metadata = { title: 'Verification requests' };

export default async function RequestsPage() {
  await requireAccess('/requests');
  return (
    <>
      <h1 className="text-title font-semibold">Verification requests</h1>
      <p className="mt-2 max-w-prose text-ink-muted">
        Every verification, newest first. Open one to follow it or act on it.
      </p>
      <div className="mt-6">
        <RequestsList />
      </div>
    </>
  );
}
