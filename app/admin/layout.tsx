import type { ReactNode } from 'react';
import { PortalShell } from '@/components/portal/PortalShell';
import { PortalUserProvider } from '@/components/portal/PortalUserContext';
import { requirePageRole } from '@/lib/auth/page-access';

export default async function Layout({ children }: { children: ReactNode }) {
  const user = await requirePageRole(['ADMIN'], '/admin');
  return (
    <PortalUserProvider user={user}>
      <PortalShell user={user} section="ADMIN">{children}</PortalShell>
    </PortalUserProvider>
  );
}
