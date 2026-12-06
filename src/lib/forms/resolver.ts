// Imported by every form that validates with Zod, so the CSP-safe Zod setup is applied exactly
// where Zod is used and pages without forms do not load it.
import '@/lib/zod-config';

export { zodResolver } from '@hookform/resolvers/zod';
