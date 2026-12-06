import 'server-only';
import { env } from '@/lib/env';

export type VendorMode = 'simulated' | 'placeholder' | null;

/**
 * The provider mode, read on the server so the "simulated providers" banner is in the first
 * render instead of pushing the page down once the browser's health check returns. The health
 * endpoint is public; a slow or failed call returns null and the browser's own check takes over.
 */
export async function readVendorMode(): Promise<VendorMode> {
  try {
    const res = await fetch(new URL('/api/v1/health', env().BACKEND_URL), {
      cache: 'no-store',
      signal: AbortSignal.timeout(1500),
    });
    const body = (await res.json()) as { vendorMode?: unknown };
    const mode = body.vendorMode;
    return mode === 'simulated' || mode === 'placeholder' ? mode : null;
  } catch {
    return null;
  }
}
