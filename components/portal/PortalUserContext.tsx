'use client';

import { createContext, useContext, type ReactNode } from 'react';
import type { SessionUser } from '@/lib/types/zlab';

const PortalUserContext = createContext<SessionUser | null>(null);

export function PortalUserProvider({ user, children }: { user: SessionUser; children: ReactNode }) {
  return <PortalUserContext.Provider value={user}>{children}</PortalUserContext.Provider>;
}

export function usePortalUser(): SessionUser {
  const user = useContext(PortalUserContext);
  if (!user) throw new Error('usePortalUser requires a PortalUserProvider');
  return user;
}
