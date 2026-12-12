import type { ReactNode } from 'react';
import { cx } from './cn';

export interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}

export function EmptyState({ icon, title, description, action, className }: EmptyStateProps) {
  return (
    <div className={cx('flex flex-col items-center justify-center px-6 py-12 text-center', className)}>
      {icon && (
        <div className='mb-4 inline-flex h-14 w-14 items-center justify-center rounded-pill bg-surface-muted text-ink-muted'>
          {icon}
        </div>
      )}
      <h3 className='text-lg font-bold text-ink'>{title}</h3>
      {description && <p className='mt-1 max-w-sm text-body-sm text-ink-muted'>{description}</p>}
      {action && <div className='mt-5'>{action}</div>}
    </div>
  );
}
