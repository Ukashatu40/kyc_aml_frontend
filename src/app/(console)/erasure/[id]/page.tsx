import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ErasureDetail } from '@/features/erasure/erasure-detail';
import { requireAccess } from '@/lib/auth/guard';
import { isUuid } from '@/lib/ids';

export const metadata: Metadata = { title: 'Erasure request' };

export default async function ErasureRequestPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isUuid(id)) notFound();
  await requireAccess(`/erasure/${id}`);
  return (
    <>
      <h1 className="text-title font-semibold">Erasure request</h1>
      <div className="mt-6">
        <ErasureDetail requestId={id} />
      </div>
    </>
  );
}
