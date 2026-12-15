'use client';

import * as Dialog from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import type { ReactNode } from 'react';

export function Modal({ open, onOpenChange, title, description, trigger, children }: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  trigger?: ReactNode;
  children: ReactNode;
}) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      {trigger && <Dialog.Trigger asChild>{trigger}</Dialog.Trigger>}
      <Dialog.Portal>
        <Dialog.Overlay className="portal-overlay" />
        <Dialog.Content className="portal-modal">
          <Dialog.Title>{title}</Dialog.Title>
          <Dialog.Description className={description ? 'portal-muted' : 'sr-only'}>{description ?? title}</Dialog.Description>
          <Dialog.Close className="portal-icon-button portal-dialog-close" aria-label="Đóng"><X size={20} /></Dialog.Close>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
