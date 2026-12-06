import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { RequestDetail } from '@/features/requests/request-detail';
import { requireAccess } from '@/lib/auth/guard';
import { isUuid } from '@/lib/ids';

export const metadata: Metadata = { title: 'Verification request' };

export default async function RequestPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const session = await requireAccess(`/requests/${id}`);
  return (
    <>
      <h1 className="text-title font-semibold">Verification request</h1>
      <div className="mt-6">
        <RequestDetail requestId={id} viewer={session.role} />
      </div>
    </>
  );
}
