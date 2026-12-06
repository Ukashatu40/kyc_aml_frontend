import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { CustomerDetail } from '@/features/customers/customer-detail';
import { requireAccess } from '@/lib/auth/guard';
import { isUuid } from '@/lib/ids';

export const metadata: Metadata = { title: 'Customer' };

export default async function CustomerPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const session = await requireAccess(`/customers/${id}`);
  return (
    <>
      <h1 className="text-title font-semibold">Customer</h1>
      <div className="mt-6">
        <CustomerDetail customerId={id} viewer={session.role} />
      </div>
    </>
  );
}
