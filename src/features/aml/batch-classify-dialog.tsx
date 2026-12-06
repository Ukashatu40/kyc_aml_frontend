'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { ErrorState } from '@/components/ui/error-state';
import { Skeleton } from '@/components/ui/skeleton';
import { Field, inputClass } from '@/components/forms/field';
import { useAmlMatches, useBatchClassify } from '@/lib/api/hooks';
import { asAppError } from '@/lib/api/errors';
import { FALSE_POSITIVE_BELOW, TRUE_MATCH_FROM, previewCounts } from './thresholds';

const BATCH_LIMIT = 100;
const CONFIRM_WORD = 'FREEZE';

/**
 * Classifies the pending matches automatically. Because a high-confidence match freezes an account
 * and opens a suspicious-transaction task, the dialog first shows what would happen, and asks the
 * officer to type a word before anything is frozen.
 */
export function BatchClassify() {
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState('');
  const pending = useAmlMatches(
    { disposition: 'PENDING', page: 1, pageSize: BATCH_LIMIT },
    { enabled: open },
  );
  const run = useBatchClassify();
  const serverError = run.error ? asAppError(run.error) : null;

  const items = pending.data?.items ?? [];
  const counts = previewCounts(items.map((m) => m.matchConfidence));
  const needsTyping = counts.TRUE_MATCH > 0;
  const ready = !needsTyping || typed.trim().toUpperCase() === CONFIRM_WORD;

  const close = (next: boolean) => {
    setOpen(next);
    if (!next) {
      setTyped('');
      run.reset();
    }
  };

  return (
    <>
      <Button variant="secondary" onClick={() => setOpen(true)}>
        Classify pending matches
      </Button>
      <Dialog
        open={open}
        onOpenChange={close}
        title="Classify pending matches"
        description={`Sorts up to ${BATCH_LIMIT} pending matches by confidence and acts on them.`}
      >
        {run.isSuccess ? (
          <div role="status" className="space-y-2">
            <p>Classified {run.data.totalMatches} matches.</p>
            <ul className="list-disc pl-5 text-sm">
              <li>{run.data.falsePositiveCount} cleared as false positives</li>
              <li>{run.data.ambiguousCount} sent for review</li>
              <li>
                {run.data.trueMatchCount} true matches: accounts frozen and suspicious-transaction
                tasks created
              </li>
            </ul>
            <div className="flex justify-end pt-3">
              <Button onClick={() => close(false)}>Done</Button>
            </div>
          </div>
        ) : pending.isPending ? (
          <Skeleton className="h-24 w-full" />
        ) : pending.error ? (
          <ErrorState
            error={pending.error}
            onRetry={() => void pending.refetch()}
            title="Pending matches couldn’t be loaded"
          />
        ) : items.length === 0 ? (
          <p className="text-ink-muted">There are no pending matches to classify.</p>
        ) : (
          <div className="space-y-4">
            <p className="text-sm">What will happen to the {items.length} pending matches:</p>
            <ul className="space-y-1 text-sm">
              <li>
                <strong className="font-mono">{counts.FALSE_POSITIVE}</strong> below{' '}
                {FALSE_POSITIVE_BELOW}% confidence: cleared as false positives
              </li>
              <li>
                <strong className="font-mono">{counts.AMBIGUOUS}</strong> from{' '}
                {FALSE_POSITIVE_BELOW}% to under {TRUE_MATCH_FROM}%: sent for review
              </li>
              <li>
                <strong className="font-mono">{counts.TRUE_MATCH}</strong> at {TRUE_MATCH_FROM}% or
                more: accounts frozen and suspicious-transaction tasks created
              </li>
            </ul>
            {needsTyping ? (
              <div className="border-l-2 border-danger pl-4">
                <p className="text-sm">
                  This will freeze {counts.TRUE_MATCH}{' '}
                  {counts.TRUE_MATCH === 1 ? 'account' : 'accounts'}. A freeze can’t be undone from
                  this console.
                </p>
                <div className="mt-3">
                  <Field label={`Type ${CONFIRM_WORD} to confirm`}>
                    {(p) => (
                      <input
                        {...p}
                        value={typed}
                        onChange={(e) => setTyped(e.target.value)}
                        className={inputClass}
                        autoComplete="off"
                        spellCheck={false}
                      />
                    )}
                  </Field>
                </div>
              </div>
            ) : null}
            {serverError ? (
              <ErrorState error={serverError} title="The batch didn’t complete" />
            ) : null}
            <div className="flex justify-end gap-3">
              <Button variant="secondary" onClick={() => close(false)}>
                Cancel
              </Button>
              <Button
                variant={needsTyping ? 'danger' : 'primary'}
                disabled={!ready}
                pending={run.isPending}
                pendingLabel="Classifying…"
                onClick={() =>
                  run.mutate({
                    matches: items.map((m) => ({
                      matchId: m.matchId,
                      customerId: m.customerId,
                      matchedName: m.matchedName,
                      matchedList: m.matchedList,
                      matchConfidencePercent: m.matchConfidence,
                    })),
                  })
                }
              >
                Classify {items.length} matches
              </Button>
            </div>
          </div>
        )}
      </Dialog>
    </>
  );
}
