import clsx from 'clsx';
import type { ReactNode } from 'react';

export interface Column<T> {
  key: string;
  header: string;
  cell: (row: T) => ReactNode;
  className?: string;
}

/**
 * A real table on wide screens. On narrow screens each row becomes a stack with the column name
 * printed before each value, so nothing needs horizontal scrolling. Explicit roles keep the table
 * semantics when the layout changes. The first column is the row's identity (a row header).
 */
export function DataTable<T>({
  caption,
  columns,
  rows,
  rowKey,
  busy,
}: {
  caption: string;
  columns: Column<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  busy?: boolean;
}) {
  const [first, ...rest] = columns;
  if (!first) return null;
  return (
    <table
      role="table"
      aria-busy={busy || undefined}
      className={clsx('w-full border-collapse text-left max-md:block', busy && 'opacity-60')}
    >
      <caption className="sr-only">{caption}</caption>
      <thead className="max-md:sr-only">
        <tr role="row" className="border-b border-border text-sm text-ink-muted">
          {columns.map((c) => (
            <th key={c.key} role="columnheader" scope="col" className="py-2 pr-4 font-medium">
              {c.header}
            </th>
          ))}
        </tr>
      </thead>
      <tbody className="max-md:block">
        {rows.map((row) => (
          <tr
            key={rowKey(row)}
            role="row"
            className="border-b border-border max-md:grid max-md:gap-1 max-md:py-3"
          >
            <th
              role="rowheader"
              scope="row"
              className={clsx('py-3 pr-4 font-medium max-md:py-0', first.className)}
            >
              {first.cell(row)}
            </th>
            {rest.map((c) => (
              <td
                key={c.key}
                data-label={c.header}
                className={clsx(
                  'py-3 pr-4 max-md:flex max-md:gap-2 max-md:py-0 max-md:before:min-w-28 max-md:before:text-sm max-md:before:text-ink-muted max-md:before:content-[attr(data-label)]',
                  c.className,
                )}
              >
                <span>{c.cell(row)}</span>
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
