'use client';

import { useSession } from 'next-auth/react';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { BarChart3, Clock, Coffee } from 'lucide-react';
import { LogoutButton } from '@/components/logoutButton';
import { Badge } from '@/components/ui';

export function PosHeader() {
  const { data: session } = useSession();

  const { data: shiftData } = useQuery<{ activeShift: { id: string } | null }>({
    queryKey: ['shifts'],
    queryFn: async () => {
      const res = await fetch('/api/shifts');
      if (!res.ok) return { activeShift: null };
      return res.json();
    },
    enabled: !!session?.user?.tenantId,
    staleTime: 60_000,
  });

  const hasOpenShift = !!shiftData?.activeShift;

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
          href='/admin/shifts'
          className='inline-flex h-11 items-center gap-2 rounded-md border border-line-strong bg-surface px-3 text-body-sm font-semibold text-ink-secondary transition hover:bg-surface-hover hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus'
          title={hasOpenShift ? 'ກຳລັງເປີດກະ' : 'ຍັງບໍ່ໄດ້ເປີດກະ'}
        >
          <Clock size={18} />
          <span className='hidden sm:inline'>{hasOpenShift ? 'ກະເປີດຢູ່' : 'ເປີດກະ'}</span>
          <span
            className={`h-2 w-2 rounded-full ${hasOpenShift ? 'bg-success' : 'bg-ink-muted/40'}`}
          />
        </Link>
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
