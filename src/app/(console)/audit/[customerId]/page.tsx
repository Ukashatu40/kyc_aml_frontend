import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { AuditView } from '@/features/audit/audit-view';
import { requireAccess } from '@/lib/auth/guard';
import { isUuid } from '@/lib/ids';

export const metadata: Metadata = { title: 'Audit trail' };

export default async function AuditPage({ params }: { params: Promise<{ customerId: string }> }) {
  const { customerId } = await params;
  if (!isUuid(customerId)) notFound();
  await requireAccess(`/audit/${customerId}`);
  return (
    <>
      <h1 className="text-title font-semibold">Audit trail</h1>
      <p className="mt-2 max-w-prose text-ink-muted">
        Everything recorded for this customer, in the order it happened. Details can contain
        personal data, so each is shown only when you ask.
      </p>
      <div className="mt-6">
        <AuditView customerId={customerId} />
      </div>
    </>
  );
}
