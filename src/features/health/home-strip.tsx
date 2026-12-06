'use client';

import Link from 'next/link';
import { StatusPill } from '@/components/ui/status-pill';
import { OVERALL } from './labels';
import { useHealth } from './use-health';

/** One-line system status for the home page; the full detail lives at /system. */
export function HomeSystemStrip() {
  const { data, error, isPending } = useHealth();
  const overall = data
    ? (OVERALL[data.status] ?? { tone: 'neutral' as const, text: data.status })
    : null;
  return (
    <section
      aria-labelledby="strip-heading"
      className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-border pt-4"
    >
      <h2 id="strip-heading" className="font-semibold">
        System
      </h2>
      {isPending ? <span className="text-ink-muted">Checking…</span> : null}
      {error ? <StatusPill tone="danger">Status unavailable</StatusPill> : null}
      {overall ? <StatusPill tone={overall.tone}>{overall.text}</StatusPill> : null}
      <Link href="/system" className="text-sm underline underline-offset-4">
        View details
      </Link>
    </section>
  );
}
