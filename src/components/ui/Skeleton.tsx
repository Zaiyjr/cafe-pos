import type { HTMLAttributes } from 'react';
import { cx } from './cn';

export function Skeleton({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cx('animate-pulse rounded-md bg-surface-muted', className)} {...props} />;
}

export function SkeletonCard({ className }: { className?: string }) {
  return (
    <div className={cx('rounded-xl border border-line bg-surface p-5 shadow-card', className)} aria-hidden='true'>
      <Skeleton className='h-5 w-1/3' />
      <Skeleton className='mt-4 h-4 w-2/3' />
      <Skeleton className='mt-2 h-4 w-1/2' />
    </div>
  );
}
