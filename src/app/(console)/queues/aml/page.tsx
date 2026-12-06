import type { Metadata } from 'next';
import { AmlQueue } from '@/features/aml/aml-queue';
import { requireAccess } from '@/lib/auth/guard';

export const metadata: Metadata = { title: 'AML queue' };

export default async function AmlQueuePage() {
  await requireAccess('/queues/aml');
  return (
    <>
      <h1 className="text-title font-semibold">AML queue</h1>
      <p className="mt-2 max-w-prose text-ink-muted">
        Possible sanctions matches awaiting a decision. Names stay hidden until you choose to show
        them.
      </p>
      <div className="mt-6">
        <AmlQueue />
      </div>
    </>
  );
}
