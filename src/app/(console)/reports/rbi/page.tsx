import type { Metadata } from 'next';
import { RbiReport } from '@/features/reports/rbi-report';
import { requireAccess } from '@/lib/auth/guard';

export const metadata: Metadata = { title: 'Inspection report' };

export default async function RbiReportPage() {
  await requireAccess('/reports/rbi');
  return (
    <>
      <h1 className="text-title font-semibold">Inspection report</h1>
      <p className="mt-2 max-w-prose text-ink-muted">
        For an on-site inspection: pick the customers an inspector asked about and get each one’s
        complete event history with a chain check.
      </p>
      <div className="mt-6">
        <RbiReport />
      </div>
    </>
  );
}
