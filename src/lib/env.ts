import 'server-only';
import { z } from 'zod';

/**
 * The BFF appends `/api/v1/<path>`, so the base must be the bare origin. A trailing slash or a
 * pasted `/api/v1` suffix would otherwise turn every call into a backend 404.
 */
export function normaliseBackendUrl(url: string): string {
  return url
    .trim()
    .replace(/\/+$/, '')
    .replace(/\/api\/v1$/, '');
}

const schema = z
  .object({
    BACKEND_URL: z.url().transform(normaliseBackendUrl),
    DEMO_MODE: z
      .enum(['true', 'false'])
      .default('false')
      .transform((v) => v === 'true'),
    DEMO_JWT_SECRET: z.string().min(16).optional(),
    SESSION_SECRET: z.string().min(32, 'SESSION_SECRET must be at least 32 characters'),
  })
  .refine((e) => !e.DEMO_MODE || e.DEMO_JWT_SECRET, {
    message: 'DEMO_MODE=true requires DEMO_JWT_SECRET (the backend JWT_SECRET)',
    path: ['DEMO_JWT_SECRET'],
  });

export type ServerEnv = z.infer<typeof schema>;

let cached: ServerEnv | undefined;

/** Validated server configuration. Throws a readable error on first use if anything is missing. */
export function env(): ServerEnv {
  if (cached) return cached;
  const parsed = schema.safeParse(process.env);
  if (!parsed.success) {
    const problems = parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ');
    throw new Error(`Invalid server configuration — ${problems}`);
  }
  cached = parsed.data;
  return cached;
}
