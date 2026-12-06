'use client';

import clsx from 'clsx';
import { useState } from 'react';
import type { components } from '@/lib/api/schema';
import { formatDateTime } from '@/lib/format/dates';
import { eventLabel, linkStates, type LinkState } from './event-labels';

type AuditEvent = components['schemas']['AuditEventDto'];

const LINK_TEXT: Record<LinkState, string> = {
  verified: 'Linked to the next event; chain check passed',
  unchecked: 'Linked to the next event; chain not checked yet',
  unconfirmed: 'Not confirmed: the chain break is elsewhere',
  broken: 'Chain break detected at this link',
};

const LINK_STYLE: Record<LinkState, string> = {
  verified: 'border-l-2 border-verified',
  unchecked: 'border-l-2 border-dashed border-ink-muted',
  unconfirmed: 'border-l-2 border-dotted border-attention',
  broken: 'border-l-2 border-dashed border-danger',
};

function short(hash: string | null) {
  return hash ? `${hash.slice(0, 8)}…${hash.slice(-6)}` : 'none (first event)';
}

/** Payloads can hold personal data (names, justifications), so each is shown only on request. */
function Payload({ payload }: { payload: Record<string, unknown> }) {
  const [shown, setShown] = useState(false);
  const entries = Object.entries(payload);
  if (entries.length === 0) return <p className="text-sm text-ink-muted">No details recorded.</p>;
  return shown ? (
    <div>
      <p className="text-sm text-ink-muted">May contain personal data.</p>
      <dl className="mt-1 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
        {entries.map(([k, v]) => (
          <div key={k} className="contents">
            <dt className="text-ink-muted">{k}</dt>
            <dd className="break-words">{typeof v === 'string' ? v : JSON.stringify(v)}</dd>
          </div>
        ))}
      </dl>
      <button
        type="button"
        className="mt-1 text-sm underline underline-offset-4"
        onClick={() => setShown(false)}
      >
        Hide details
      </button>
    </div>
  ) : (
    <button
      type="button"
      className="text-sm underline underline-offset-4"
      onClick={() => setShown(true)}
    >
      Show details
    </button>
  );
}

/**
 * The audit trail as a rail of linked seals. A link is drawn solid only when the chain has been
 * checked and holds; dashed when not checked; red at a break. As an ordered list it reads the same
 * way to a screen reader, with the state of each link in text.
 */
export function ChainRail({
  events,
  verdict,
}: {
  events: AuditEvent[];
  verdict: { valid: boolean; brokenAtEventId: string | null } | undefined;
}) {
  const links = linkStates(events, verdict);
  return (
    <ol aria-label="Audit events, oldest first" className="m-0 list-none p-0">
      {events.map((e, i) => {
        const link = links[i];
        const isBreak = verdict?.brokenAtEventId === e.eventId;
        return (
          <li key={e.eventId} className="relative flex gap-4 pb-6 last:pb-0">
            <div className="relative flex w-6 shrink-0 justify-center" aria-hidden="true">
              <span
                className={clsx(
                  'z-10 mt-1 grid size-6 place-items-center rounded-full border-2 bg-surface',
                  isBreak ? 'border-danger' : 'border-primary',
                )}
              >
                <span
                  className={clsx('size-2 rounded-full', isBreak ? 'bg-danger' : 'bg-primary')}
                />
              </span>
              {link ? (
                <span
                  className={clsx(
                    'rail-link absolute left-1/2 top-7 -ml-px h-[calc(100%-0.25rem)]',
                    LINK_STYLE[link],
                  )}
                  style={{ '--i': i } as React.CSSProperties}
                />
              ) : null}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-baseline gap-x-3">
                <h3 className="font-medium">{eventLabel(e.eventType)}</h3>
                <time dateTime={e.createdAt} className="text-sm text-ink-muted">
                  {formatDateTime(e.createdAt)}
                </time>
              </div>
              <p className="text-sm text-ink-muted">
                by <span className="font-mono">{e.actorId}</span> ({e.actorType.toLowerCase()})
              </p>
              <p className="mt-1 font-mono text-xs text-ink-muted">
                hash {short(e.eventHash)} · previous {short(e.previousEventHash)}
              </p>
              {isBreak ? (
                <p className="mt-1 text-sm font-medium text-danger">
                  This is where the chain check failed.
                </p>
              ) : null}
              <div className="mt-2">
                <Payload payload={e.eventPayload} />
              </div>
              {link ? <p className="sr-only">{LINK_TEXT[link]}</p> : null}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
