import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { PortalView } from '@/features/portal/portal-view';
import { requireAccess } from '@/lib/auth/guard';

export const metadata: Metadata = { title: 'Your verification' };

export default async function MePage() {
  const session = await requireAccess('/me');
  // A customer session is always bound to one customer; without one there is nothing to show.
  if (!session.customerId) redirect('/sign-in');
  return (
    <>
      <h1 className="text-title font-semibold">Your verification</h1>
      <div className="mt-6">
        <PortalView customerId={session.customerId} />
      </div>
    </>
  );
}
