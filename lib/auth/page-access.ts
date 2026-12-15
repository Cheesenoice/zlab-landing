import { notFound, redirect } from 'next/navigation';
import { getSessionUser } from './session';
import type { SessionUser, UserRole } from '@/lib/types/zlab';

export async function requirePageRole(roles: readonly UserRole[], section: string): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(section)}`);
  if (!roles.includes(user.role)) notFound();
  return user;
}
