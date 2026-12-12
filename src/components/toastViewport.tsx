'use client';

import { X } from 'lucide-react';
import { useToastStore } from '@/store/useToastStore';

// แถบแจ้งเตือนกลางทั้งระบบ (แทน toast ประจำหน้าและ alert เดิม)
export function ToastViewport() {
  const toasts = useToastStore((state) => state.toasts);
  const dismiss = useToastStore((state) => state.dismiss);

  if (toasts.length === 0) return null;

  return (
    <div className='fixed top-6 right-6 z-[100] flex w-[min(92vw,360px)] flex-col gap-2 pointer-events-none' aria-live='polite'>
      {toasts.map((toast) => (
        <div
          key={toast.id}
          role='status'
          className={`pointer-events-auto flex items-center justify-between gap-3 rounded-md px-4 py-3 text-body-sm font-semibold text-ink-inverse shadow-pop ${toast.type === 'success' ? 'bg-success' : 'bg-danger'}`}
        >
          <span>{toast.message}</span>
          <button type='button' onClick={() => dismiss(toast.id)} aria-label='ปิดการแจ้งเตือน' className='shrink-0 opacity-80 transition hover:opacity-100'>
            <X size={16} />
          </button>
        </div>
      ))}
    </div>
  );
}
