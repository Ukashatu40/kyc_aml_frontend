import { z } from 'zod';

// Zod 4 probes for `new Function` support to JIT-compile validators. Under a strict CSP the probe
// is blocked and reported as a violation even though the error is swallowed, so turn it off. The
// forms here validate a handful of fields; interpreted validation is more than fast enough.
z.config({ jitless: true });
