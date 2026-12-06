import type { Metadata } from 'next';
import { CustomersList } from '@/features/customers/customers-list';
import { requireAccess } from '@/lib/auth/guard';

export const metadata: Metadata = { title: 'Customers' };

export default async function CustomersPage() {
  await requireAccess('/customers');
  return (
    <>
      <h1 className="text-title font-semibold">Customers</h1>
      <p className="mt-2 max-w-prose text-ink-muted">
        Find a customer by your platform’s reference. Personal details are never shown here.
      </p>
      <div className="mt-6">
        <CustomersList />
      </div>
    </>
  );
}
