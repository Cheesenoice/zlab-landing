'use client';

import * as Dialog from '@radix-ui/react-dialog';
import { Menu, X } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';

export function PublicMenu({ links, current }: {
  links: readonly (readonly [href: string, label: string])[];
  current?: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className="portal-public-mobile-menu">
      <Dialog.Root open={open} onOpenChange={setOpen}>
        <Dialog.Trigger asChild>
          <button type="button" className="portal-icon-button" aria-label="Mở menu">
            <Menu size={22} aria-hidden="true" />
          </button>
        </Dialog.Trigger>
        <Dialog.Portal>
          <Dialog.Overlay className="portal-overlay" />
          <Dialog.Content className="portal-drawer portal-public-drawer">
            <Dialog.Title>ZLAB</Dialog.Title>
            <Dialog.Description className="sr-only">Điều hướng trang ZLAB</Dialog.Description>
            <Dialog.Close className="portal-icon-button portal-dialog-close" aria-label="Đóng menu">
              <X size={20} aria-hidden="true" />
            </Dialog.Close>
            <nav className="portal-side-nav" aria-label="Menu chính">
              {links.map(([href, label]) => (
                <Link key={href} href={href} aria-current={current === href ? 'page' : undefined} onClick={() => setOpen(false)}>
                  {label}
                </Link>
              ))}
            </nav>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}
