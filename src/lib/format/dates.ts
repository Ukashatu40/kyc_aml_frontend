import { format, formatDistanceToNowStrict } from 'date-fns';

export function formatDateTime(value: string | null | undefined): string {
  return value ? format(new Date(value), 'd MMM yyyy, HH:mm') : '—';
}

export function formatDate(value: string | null | undefined): string {
  return value ? format(new Date(value), 'd MMM yyyy') : '—';
}

export function formatRelative(value: string | null | undefined): string {
  return value ? `${formatDistanceToNowStrict(new Date(value))} ago` : '—';
}

/** `3f2b8c1e-…-9c11`: enough to recognise an id without a 36-character wall. */
export function shortId(id: string): string {
  return id.length > 13 ? `${id.slice(0, 8)}…${id.slice(-4)}` : id;
}
