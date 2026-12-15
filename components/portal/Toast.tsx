'use client';

import { useEffect } from 'react';
import { CircleAlert, CircleCheck, X } from 'lucide-react';

export function Toast({ message, tone = 'success', onDismiss, duration = 5500 }: {
  message: string;
  tone?: 'success' | 'error';
  onDismiss: () => void;
  duration?: number;
}) {
  useEffect(() => {
    if (!message || tone === 'error' || duration <= 0) return;
    const timer = window.setTimeout(onDismiss, duration);
    return () => window.clearTimeout(timer);
  }, [message, tone, onDismiss, duration]);

  const Icon = tone === 'success' ? CircleCheck : CircleAlert;
  return (
    <div className="portal-toast-region" aria-live={tone === 'error' ? 'assertive' : 'polite'}>
      {message && <div className="portal-toast" data-tone={tone}>
        <Icon size={20} aria-hidden="true" /><p>{message}</p>
        <button type="button" className="portal-icon-button" onClick={onDismiss} aria-label="Đóng thông báo"><X size={18} /></button>
      </div>}
    </div>
  );
}
