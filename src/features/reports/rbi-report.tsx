'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { DataTable, type Column } from '@/components/ui/data-table';
import { ErrorState } from '@/components/ui/error-state';
import { StatusPill } from '@/components/ui/status-pill';
import { Field, inputClass } from '@/components/forms/field';
import { useRbiReport } from '@/lib/api/hooks';
import type { components } from '@/lib/api/schema';
import { isUuid } from '@/lib/ids';
import Link from 'next/link';
import { formatDateTime, shortId } from '@/lib/format/dates';

type Entry = components['schemas']['RbiReportEntryDto'];
const MAX_IDS = 500;

/** Splits pasted text on whitespace, commas and semicolons; keeps order and drops duplicates. */
export function parseIds(text: string): { valid: string[]; invalid: string[] } {
  const seen = new Set<string>();
  const valid: string[] = [];
  const invalid: string[] = [];
  for (const token of text.split(/[\s,;]+/).filter(Boolean)) {
    if (seen.has(token.toLowerCase())) continue;
    seen.add(token.toLowerCase());
    (isUuid(token) ? valid : invalid).push(token);
  }
  return { valid, invalid };
}

const columns: Column<Entry>[] = [
  {
    key: 'customer',
    header: 'Customer',
    cell: (e) => (
      <Link
        href={`/audit/${e.customerId}`}
        className="font-mono text-sm underline underline-offset-4"
      >
        {shortId(e.customerId)}
      </Link>
    ),
  },
  {
    key: 'events',
    header: 'Events',
    cell: (e) => <span className="font-mono">{e.eventCount}</span>,
  },
  {
    key: 'chain',
    header: 'Chain check',
    cell: (e) =>
      e.chainValid ? (
        <StatusPill tone="ok">No break detected</StatusPill>
      ) : (
        <StatusPill tone="danger">
          Break at {e.brokenAtEventId ? shortId(e.brokenAtEventId) : 'unknown'}
        </StatusPill>
      ),
  },
  { key: 'last', header: 'Latest event', cell: (e) => formatDateTime(e.events.at(-1)?.createdAt) },
];

export function RbiReport() {
  const [text, setText] = useState('');
  const report = useRbiReport();
  const { valid, invalid } = parseIds(text);
  const tooMany = valid.length > MAX_IDS;
  const canRun = valid.length > 0 && invalid.length === 0 && !tooMany;

  const download = () => {
    if (!report.data) return;
    const blob = new Blob([JSON.stringify(report.data, null, 2)], { type: 'application/json' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    // The file name carries a date only, never anything about the customers in it.
    link.download = `rbi-inspection-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(link.href);
  };

  const idError = invalid.length
    ? `${invalid.length} ${invalid.length === 1 ? 'entry is' : 'entries are'} not a customer ID: ${invalid.slice(0, 3).join(', ')}${invalid.length > 3 ? '…' : ''}`
    : tooMany
      ? `A report covers at most ${MAX_IDS} customers; you entered ${valid.length}.`
      : undefined;

  return (
    <div className="space-y-8">
      <form
        noValidate
        className="max-w-2xl space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (canRun) report.mutate(valid);
        }}
      >
        <Field
          label="Customer IDs"
          hint="Paste IDs separated by new lines, spaces or commas."
          error={idError}
        >
          {(p) => (
            <textarea
              {...p}
              rows={6}
              value={text}
              onChange={(e) => setText(e.target.value)}
              className={`${inputClass} font-mono text-sm`}
              spellCheck={false}
            />
          )}
        </Field>
        <p className="text-sm text-ink-muted">
          {valid.length} customer {valid.length === 1 ? 'ID' : 'IDs'} ready.
        </p>
        <Button
          type="submit"
          disabled={!canRun}
          pending={report.isPending}
          pendingLabel="Building report…"
        >
          Build report
        </Button>
      </form>

      {report.error ? (
        <ErrorState error={report.error} title="The report couldn’t be built" />
      ) : null}

      {report.data ? (
        <section aria-labelledby="result-h" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="result-h" className="text-lg font-semibold">
              Report for {report.data.customerCount}{' '}
              {report.data.customerCount === 1 ? 'customer' : 'customers'}
            </h2>
            <Button variant="secondary" onClick={download}>
              Download JSON
            </Button>
          </div>
          <p className="text-sm text-ink-muted">
            Generated {formatDateTime(report.data.generatedAt)}. Event details are not included,
            only who did what and when.
          </p>
          <DataTable
            caption="Inspection report"
            columns={columns}
            rows={report.data.entries}
            rowKey={(e) => e.customerId}
          />
        </section>
      ) : null}
    </div>
  );
}
