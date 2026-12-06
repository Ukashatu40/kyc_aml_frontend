import type { Metadata } from 'next';
import Link from 'next/link';
import { EmptyState } from '@/components/ui/empty-state';
import { InitiateForm } from '@/features/requests/initiate-form';
import { requireAccess } from '@/lib/auth/guard';
import { isUuid } from '@/lib/ids';

export const metadata: Metadata = { title: 'Start verification' };

export default async function NewRequestPage({
  searchParams,
}: {
  searchParams: Promise<{ customerId?: string }>;
}) {
  await requireAccess('/requests/new');
  const { customerId } = await searchParams;
  return (
    <>
      <h1 className="text-title font-semibold">Start verification</h1>
      <div className="mt-6">
        {isUuid(customerId) ? (
          <InitiateForm customerId={customerId} />
        ) : (
          <EmptyState
            title="Choose a customer first"
            action={
              <Link href="/customers" className="underline underline-offset-4">
                Find a customer
              </Link>
            }
          >
            Verification is started from a customer’s page, so the right tier can be chosen for
            them.
          </EmptyState>
        )}
      </div>
    </>
  );
}
