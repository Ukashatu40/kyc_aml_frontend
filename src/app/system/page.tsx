import type { Metadata } from 'next';
import { AppShell } from '@/components/shell/app-shell';
import { SystemView } from '@/features/health/system-view';
import { getSession } from '@/lib/auth/session';

export const metadata: Metadata = { title: 'System status' };

export default async function SystemPage() {
  const session = await getSession();
  const isStaff = session?.role === 'compliance_officer' || session?.role === 'ops_admin';
  return (
    <AppShell session={session}>
      <h1 className="text-title font-semibold">System status</h1>
      <p className="mt-2 max-w-prose text-ink-muted">
        Whether the verification providers and the database are responding. Open this first if a
        verification is taking longer than expected.
      </p>
      <div className="mt-6">
        <SystemView showOperatorDetail={isStaff} />
      </div>
    </AppShell>
  );
}
