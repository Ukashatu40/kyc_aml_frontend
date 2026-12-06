import type { Metadata } from 'next';
import { RequestsList } from '@/features/requests/requests-list';
import { requireAccess } from '@/lib/auth/guard';

export const metadata: Metadata = { title: 'Review queue' };

export default async function ReviewQueuePage() {
  await requireAccess('/queues/reviews');
  return (
    <>
      <h1 className="text-title font-semibold">Review queue</h1>
      <p className="mt-2 max-w-prose text-ink-muted">
        Verifications held for an officer’s decision, such as enhanced due diligence or a sanctions
        match. Open one to read the evidence and decide.
      </p>
      <div className="mt-6">
        <RequestsList fixedStatus="ESCALATED_TO_MANUAL" />
      </div>
    </>
  );
}
