'use client';

import { useEffect } from 'react';
import type { ReactNode } from 'react';
import { X } from 'lucide-react';
import { cx } from './cn';

export type ModalSize = 'sm' | 'md' | 'lg';

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  children?: ReactNode;
  footer?: ReactNode;
  size?: ModalSize;
}

const sizeClasses: Record<ModalSize, string> = {
  sm: 'max-w-md',
  md: 'max-w-2xl',
  lg: 'max-w-4xl',
};

export function Modal({ open, onClose, title, children, footer, size = 'md' }: ModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className='fixed inset-0 z-[90] flex items-end justify-center bg-black/50 p-4 backdrop-blur-sm sm:items-center'
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role='dialog'
        aria-modal='true'
        aria-label={title}
        className={cx('max-h-[90vh] w-full overflow-y-auto rounded-xl border border-line bg-surface p-6 shadow-modal', sizeClasses[size])}
      >
        <div className='mb-4 flex items-center justify-between gap-3'>
          {title ? <h2 className='text-xl font-bold text-ink'>{title}</h2> : <span />}
            <button
              type='button'
              onClick={onClose}
              aria-label='ปิด'
              className='rounded-md p-2 text-ink-muted transition hover:bg-surface-hover hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus'
            >
              <X size={20} />
          </button>
        </div>
        {children}
        {footer && <div className='mt-6 flex items-center justify-end gap-2'>{footer}</div>}
      </div>
    </div>
  );
}
