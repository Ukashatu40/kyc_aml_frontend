import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { requireAccess } from '@/lib/auth/guard';
import { homeFor } from '@/lib/auth/route-policy';
import { Today } from '@/features/home/today';

export const metadata: Metadata = { title: 'Today' };

export default async function HomePage() {
  const session = await requireAccess('/');
  // A customer's home is their own verification, not the staff work list.
  if (session.role === 'customer') redirect(homeFor(session.role));
  return <Today userRole={session.role} />;
}
