import { ROLE_LABELS } from '@/lib/auth/roles';
import { requireAccess } from '@/lib/auth/guard';
import { HomeSystemStrip } from '@/features/health/home-strip';

export default async function HomePage() {
  const session = await requireAccess('/');
  return (
    <>
      <h1 className="text-2xl font-semibold">Welcome, {session.displayName}</h1>
      <p className="mt-2 max-w-prose text-ink-muted">
        You are signed in as {ROLE_LABELS[session.role].name.toLowerCase()}.{' '}
        {ROLE_LABELS[session.role].summary}
      </p>
      <div className="mt-8">
        <HomeSystemStrip />
      </div>
    </>
  );
}
