'use server';

import { randomUUID } from 'node:crypto';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { env } from '@/lib/env';
import { ROLES, ROLE_LABELS } from './roles';
import { canOpen, homeFor, safeReturnPath } from './route-policy';
import { openSession } from './session';

export interface SignInState {
  error?: string;
}

const input = z
  .object({
    role: z.enum(ROLES),
    customerId: z.string().trim().optional(),
    returnTo: z.string().optional(),
  })
  .superRefine((v, ctx) => {
    if (v.role === 'customer' && !z.uuid().safeParse(v.customerId).success) {
      ctx.addIssue({
        code: 'custom',
        path: ['customerId'],
        message: 'Enter the customer ID this session may act for (a UUID).',
      });
    }
  });

/**
 * DEMO sign-in: picks a role, nothing is authenticated. Exists only when DEMO_MODE=true and is the
 * single place a real identity provider would plug in. (Server Actions are same-origin checked by
 * Next.js, which covers CSRF for this form.)
 */
export async function signInDemo(_prev: SignInState, formData: FormData): Promise<SignInState> {
  if (!env().DEMO_MODE) return { error: 'Demo sign-in is not enabled on this deployment.' };

  const parsed = input.safeParse({
    role: formData.get('role'),
    customerId: formData.get('customerId') || undefined,
    returnTo: formData.get('returnTo') || undefined,
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? 'Choose a role to continue.' };
  }
  const { role, customerId, returnTo } = parsed.data;

  const session = await openSession();
  const now = Date.now();
  session.role = role;
  session.actorId = `demo-${role}-${randomUUID().slice(0, 8)}`;
  session.displayName = `Demo ${ROLE_LABELS[role].name.toLowerCase()}`;
  session.customerId = role === 'customer' ? customerId : undefined;
  session.signedInAt = now;
  session.lastActiveAt = now;
  await session.save();

  const target = safeReturnPath(returnTo);
  redirect(target && canOpen(role, target) ? target : homeFor(role));
}

export async function signOut(): Promise<void> {
  (await openSession()).destroy();
  redirect('/sign-in');
}
