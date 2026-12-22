'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutDashboard, Package, ArrowLeftRight, Coffee, X, ReceiptText, Users, Clock, Wallet, Settings } from 'lucide-react';
import { LogoutButton } from '@/components/logoutButton';
import { Badge } from '@/components/ui';
import { useUiStore } from '@/store/useUiStore';
import { useSession } from 'next-auth/react';

export function AdminSidebar() {
  const pathname = usePathname();
  const { data: session } = useSession();
  const isOpen = useUiStore((state) => state.sidebarOpen);
  const onClose = useUiStore((state) => state.closeSidebar);

  const permissions = session?.user?.permissions || [];
  const isSuperAdmin = !!session?.user?.isSuperAdmin;
  const hasPermission = (permission: string) => isSuperAdmin || permissions.includes(permission);
  // Session ຍັງໂຫຼດບໍ່ເສັດໃຫ້ສະແດງທັງໝົດກ່ອນ (API ຍັງບລັອກຈິງຢູ່ດີຖ້າບໍ່ມີສິດ)
  const showAll = !session?.user;

  const menuItems = [
    { href: '/admin', label: 'Dashboard', icon: <LayoutDashboard size={20} />, visible: showAll || hasPermission('VIEW_SALES') },
    { href: '/admin/orders', label: 'ບິນ ແລະ ການຊຳລະ', icon: <ReceiptText size={20} />, visible: showAll || hasPermission('VIEW_SALES') },
    { href: '/admin/shifts', label: 'ເປີດ-ປິດກະ', icon: <Clock size={20} />, visible: showAll || hasPermission('MANAGE_SHIFTS') },
    { href: '/admin/expenses', label: 'ລາຍຈ່າຍ', icon: <Wallet size={20} />, visible: showAll || hasPermission('MANAGE_EXPENSES') },
    { href: '/admin/products', label: 'ຈັດການເມນູ', icon: <Package size={20} />, visible: showAll || hasPermission('CREATE_PRODUCT') || hasPermission('EDIT_PRODUCT') || hasPermission('DELETE_PRODUCT') },
    { href: '/admin/users', label: 'ຈັດການຜູ້ໃຊ້', icon: <Users size={20} />, visible: showAll || hasPermission('MANAGE_USERS') },
    { href: '/admin/settings', label: 'ຕັ້ງຄ່າຮ້ານ', icon: <Settings size={20} />, visible: showAll || hasPermission('MANAGE_SETTINGS') },
  ].filter((item) => item.visible);

  return (
    <>
      {isOpen && (
        <div
          onClick={onClose}
          className='fixed inset-0 z-40 bg-black/50 backdrop-blur-sm lg:hidden'
        />
      )}

      <aside className={`fixed top-0 left-0 z-50 flex h-screen w-64 flex-col bg-surface-inverse p-6 text-ink-inverse shadow-modal transition-transform duration-300 ${isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}>
        <div className='mb-8 flex items-center justify-between px-1'>
          <div className='flex min-w-0 items-center gap-3'>
            <span className='inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-brand text-ink-inverse'>
              <Coffee size={22} />
            </span>
            <div className='min-w-0'>
              <h2 className='truncate text-lg font-bold tracking-tight text-ink-inverse'>
                {session?.user?.tenantName || 'Cafe POS'}
              </h2>
              {session?.user?.tenantPlan && (
                <Badge tone='accent' className='mt-0.5 uppercase'>{session.user.tenantPlan}</Badge>
              )}
            </div>
          </div>
          <button
            onClick={onClose}
            className='rounded-md p-2 text-ink-inverse/70 transition hover:bg-white/10 hover:text-ink-inverse focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus lg:hidden'
            aria-label='ປິດເມນູ'
          >
            <X size={20} />
          </button>
        </div>

        <nav className='flex-1 space-y-1.5'>
          {menuItems.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onClose}
                aria-current={isActive ? 'page' : undefined}
                className={`flex items-center gap-3 rounded-md px-4 py-3 text-body-sm font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus ${isActive ? 'bg-brand text-ink-inverse shadow-card' : 'text-ink-inverse/70 hover:bg-white/10 hover:text-ink-inverse'}`}
              >
                <span className='shrink-0'>{item.icon}</span>
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className='border-t border-white/10 pt-5'>
          <Link
            href='/pos'
            className='flex items-center gap-3 rounded-md px-4 py-3 text-body-sm font-semibold text-ink-inverse/70 transition hover:bg-white/10 hover:text-ink-inverse focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus'
          >
            <ArrowLeftRight size={20} />
            <span>ກັບໄປໜ້າ POS</span>
          </Link>
          <LogoutButton className='mt-1 w-full rounded-md px-4 py-3 text-danger-100 transition hover:bg-white/10' />
        </div>
      </aside>
    </>
  );
}
