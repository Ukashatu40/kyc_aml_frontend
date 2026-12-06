/**
 * One error shape for everything the UI can fail on. Upstream messages are deliberately not shown
 * to people: backend text can carry technical detail (and step errors can carry raw exception
 * text), so what is displayed is curated per error code. The upstream message is kept on
 * `detail` for support and logs only.
 */
export interface ErrorEnvelopeBody {
  error?: {
    code?: string;
    message?: string;
    details?: Array<{ field?: string; reason?: string }>;
    correlationId?: string;
  };
}

const COPY: Record<string, string> = {
  VALIDATION_ERROR: 'Some of the information needs correcting.',
  AUTHENTICATION_ERROR: 'Your session has ended. Sign in again to continue.',
  AUTHORISATION_ERROR: 'Your role can’t do this.',
  NOT_FOUND: 'We couldn’t find that record.',
  CONFLICT: 'That action isn’t available while the record is in its current state.',
  RATE_LIMITED: 'Too many requests. Wait a moment, then try again.',
  VENDOR_ERROR: 'A verification provider reported a problem. Nothing has been rejected.',
  VENDOR_UNAVAILABLE:
    'A verification provider is unavailable. Nothing has been rejected; try again shortly.',
  UPSTREAM_UNAVAILABLE: 'The service can’t be reached right now. Try again in a moment.',
  NETWORK_ERROR: 'You appear to be offline. Check your connection and try again.',
  INTERNAL_ERROR:
    'Something went wrong on our side. Try again, and quote the reference if it continues.',
};

const RETRYABLE = new Set([
  'RATE_LIMITED',
  'VENDOR_UNAVAILABLE',
  'UPSTREAM_UNAVAILABLE',
  'NETWORK_ERROR',
]);

export class AppError extends Error {
  readonly code: string;
  readonly status: number;
  readonly correlationId?: string;
  /** field name → reason, for forms. Reasons are validation messages from the DTOs. */
  readonly fieldErrors: Record<string, string>;
  /** Upstream message, for support and logs; not for display. */
  readonly detail?: string;
  /** Extra context on a conflict: the backend lists which events were allowed. */
  readonly hint?: string;

  constructor(init: {
    code: string;
    status: number;
    correlationId?: string;
    fieldErrors?: Record<string, string>;
    detail?: string;
    hint?: string;
  }) {
    super(COPY[init.code] ?? COPY.INTERNAL_ERROR);
    this.name = 'AppError';
    this.code = init.code;
    this.status = init.status;
    this.correlationId = init.correlationId;
    this.fieldErrors = init.fieldErrors ?? {};
    this.detail = init.detail;
    this.hint = init.hint;
  }

  get retryable(): boolean {
    return RETRYABLE.has(this.code) || [502, 503, 504].includes(this.status);
  }
}

export function toAppError(
  status: number,
  body: unknown,
  headerCorrelationId?: string | null,
): AppError {
  const envelope = (typeof body === 'object' && body !== null ? body : {}) as ErrorEnvelopeBody;
  const e = envelope.error;
  const fieldErrors: Record<string, string> = {};
  let hint: string | undefined;
  for (const d of e?.details ?? []) {
    if (!d.field) continue;
    if (d.field === 'status' && d.reason?.startsWith('Allowed events')) hint = d.reason;
    else fieldErrors[d.field] = d.reason ?? 'Check this field.';
  }
  const code = e?.code ?? (status >= 500 ? 'INTERNAL_ERROR' : 'HTTP_ERROR');
  return new AppError({
    code,
    status,
    correlationId: e?.correlationId ?? headerCorrelationId ?? undefined,
    fieldErrors,
    detail: e?.message,
    hint,
  });
}

export function networkError(): AppError {
  return new AppError({ code: 'NETWORK_ERROR', status: 0 });
}

export function asAppError(err: unknown): AppError {
  return err instanceof AppError ? err : new AppError({ code: 'INTERNAL_ERROR', status: 0 });
}
