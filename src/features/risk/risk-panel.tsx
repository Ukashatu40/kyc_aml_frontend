'use client';

import { ErrorState } from '@/components/ui/error-state';
import { Skeleton } from '@/components/ui/skeleton';
import { useRisk } from '@/lib/api/hooks';
import { FACTOR_KEYS, FACTOR_LABEL } from './factors';
import dynamic from 'next/dynamic';
import { RiskGauge } from './risk-gauge';

const RecalculateRisk = dynamic(
  () => import('./recalculate-dialog').then((m) => m.RecalculateRisk),
  { ssr: false, loading: () => <Skeleton className="h-11 w-40" /> },
);

export function RiskPanel({ customerId }: { customerId: string }) {
  const { data, error, isPending, refetch } = useRisk(customerId);

  if (isPending) return <Skeleton className="h-40 w-full max-w-2xl" />;
  if (error || !data)
    return (
      <ErrorState error={error} onRetry={() => void refetch()} title="Risk couldn’t be loaded" />
    );

  const known = FACTOR_KEYS.filter((k) => typeof data.riskFactors[k] === 'number');
  return (
    <div className="flex flex-wrap gap-x-12 gap-y-6">
      <RiskGauge score={data.riskScore} />
      <div className="min-w-64 flex-1">
        {known.length === 0 ? (
          <p className="max-w-prose text-ink-muted">
            There is no factor breakdown yet. Score the five factors to record one.
          </p>
        ) : (
          <ul className="space-y-3" aria-label="Risk factors">
            {known.map((k) => {
              const value = data.riskFactors[k] as number;
              return (
                <li key={k}>
                  <div className="flex justify-between text-sm">
                    <span>{FACTOR_LABEL[k]}</span>
                    <span className="font-mono">{value}</span>
                  </div>
                  <div className="mt-1 h-2 rounded-full bg-border" aria-hidden="true">
                    <div
                      className="h-2 rounded-full bg-primary"
                      style={{ width: `${Math.min(100, value)}%` }}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        <div className="mt-5">
          <RecalculateRisk customerId={customerId} />
        </div>
      </div>
    </div>
  );
}
