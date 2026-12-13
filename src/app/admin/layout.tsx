'use client';

import { AdminSidebar } from '@/components/adminSidebar';
import { Menu } from 'lucide-react';
import { useUiStore } from '@/store/useUiStore';
import { useSession } from 'next-auth/react';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const setSidebarOpen = useUiStore((state) => state.setSidebarOpen);
  const { data: session } = useSession();

  return (
    <div className='flex min-h-screen flex-col bg-page text-ink antialiased lg:flex-row'>
      <AdminSidebar />
      <div className='flex min-w-0 w-full flex-1 flex-col lg:pl-64'>
        <header className='sticky top-0 z-40 flex items-center justify-between bg-surface-inverse px-5 py-4 text-ink-inverse shadow-card lg:hidden'>
          <span className='truncate text-lg font-bold tracking-tight'>
            {session?.user?.tenantName || 'Cafe POS Admin'}
          </span>
          <button
            onClick={() => setSidebarOpen(true)}
            className='rounded-md p-2 text-ink-inverse/80 transition hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus'
            aria-label='ເປີດເມນູ'
          >
            <Menu size={22} />
          </button>
        </header>
        <main className='w-full flex-1'>{children}</main>
      </div>
    </div>
  );
}
