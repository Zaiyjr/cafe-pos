'use client';

import { useSession } from 'next-auth/react';
import Link from 'next/link';
import { BarChart3, Coffee } from 'lucide-react';
import { LogoutButton } from '@/components/logoutButton';
import { Badge } from '@/components/ui';

export function PosHeader() {
  const { data: session } = useSession();

  return (
    <div className='mb-4 flex shrink-0 items-center justify-between gap-3'>
      <div className='flex min-w-0 items-center gap-3'>
        <span className='inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-brand-subtle text-brand-ink'>
          <Coffee size={22} />
        </span>
        <div className='min-w-0'>
          <h1 className='truncate text-xl font-bold tracking-tight text-ink'>
            {session?.user?.tenantName || 'CAFE POS'}
          </h1>
          {session?.user?.tenantPlan && (
            <Badge tone='accent' className='mt-0.5 uppercase'>{session.user.tenantPlan}</Badge>
          )}
        </div>
      </div>

      <div className='flex shrink-0 items-center gap-2'>
        <Link
          href='/admin'
          className='inline-flex h-11 items-center gap-2 rounded-md border border-line-strong bg-surface px-3 text-body-sm font-semibold text-ink-secondary transition hover:bg-surface-hover hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus'
        >
          <BarChart3 size={18} />
          <span className='hidden sm:inline'>ຍອດຂາຍ</span>
        </Link>
        <LogoutButton
          showLabel={false}
          className='inline-flex h-11 w-11 items-center justify-center rounded-md text-ink-muted transition hover:bg-danger-subtle hover:text-danger-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus'
        />
      </div>
    </div>
  );
}
