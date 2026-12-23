'use client';

import { useState, useEffect } from 'react';
import { Store, Users, ShoppingBag, ArrowUpRight } from 'lucide-react';
import { LogoutButton } from '@/components/logoutButton';
import { useSession } from 'next-auth/react';
import { Badge, Card, Table, TableWrap, TBody, TD, THead, TH, TR } from '@/components/ui';

interface TenantRow {
  id: string;
  name: string;
  slug: string;
  plan: string;
  status: string;
  usersCount: number;
  createdAt: string;
}

export default function SuperAdminPage() {
  const { data: session, status } = useSession();
  const [tenants, setTenants] = useState<TenantRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [stats, setStats] = useState({ totalTenants: 0, totalUsers: 0 });

  useEffect(() => {
    // ข้อมูลตัวอย่าง (mock) — API รายชื่อร้านจริงอยู่นอกขอบเขตนี้
    const timer = setTimeout(() => {
      setTenants([
        { id: '1', name: 'ຮ້ານກາເຟ Demo', slug: 'demo-cafe', plan: 'PREMIUM', status: 'ACTIVE', usersCount: 3, createdAt: new Date().toISOString() },
        { id: '2', name: 'Zaiy Cafe', slug: 'zaiy-cafe', plan: 'FREE', status: 'ACTIVE', usersCount: 1, createdAt: new Date().toISOString() },
      ]);
      setStats({ totalTenants: 2, totalUsers: 4 });
      setIsLoading(false);
    }, 1000);
    return () => clearTimeout(timer);
  }, []);

  if (status === 'authenticated' && !session?.user?.isSuperAdmin) {
    return (
      <div className='flex min-h-screen items-center justify-center bg-page p-6'>
        <Card className='max-w-md p-8 text-center'>
          <h1 className='mb-2 text-xl font-bold text-ink'>ບໍ່ມີສິດເຂົ້າເຖິງ</h1>
          <p className='text-body-sm text-ink-muted'>ໜ້ານີ້ສຳລັບ Super Admin ເທົ່ານັ້ນ</p>
        </Card>
      </div>
    );
  }

  const statCards = [
    { label: 'ຮ້ານຄ້າທັງໝົດ', value: `${stats.totalTenants} ຮ້ານ`, icon: <Store size={26} />, tileClass: 'bg-brand-subtle text-brand-ink' },
    { label: 'ຜູ້ໃຊ້ທັງໝົດ', value: `${stats.totalUsers} ຄົນ`, icon: <Users size={26} />, tileClass: 'bg-success-subtle text-success-ink' },
    { label: 'ແພັກເກັດ', value: 'Free / Premium', icon: <ShoppingBag size={26} />, tileClass: 'bg-accent-subtle text-accent-ink' },
  ];

  return (
    <div className='min-h-screen bg-page pb-10 font-sans text-ink'>
      <header className='sticky top-0 z-40 bg-surface-inverse p-5 text-ink-inverse shadow-card'>
        <div className='mx-auto flex max-w-7xl items-center justify-between'>
          <div className='flex items-center gap-3'>
            <span className='inline-flex h-11 w-11 items-center justify-center rounded-lg bg-brand text-ink-inverse'>
              <Store size={22} />
            </span>
            <div>
              <h1 className='text-xl font-bold tracking-tight'>Super Admin</h1>
              <p className='text-caption font-medium text-ink-inverse/70'>Platform Management</p>
            </div>
          </div>
          <LogoutButton className='text-ink-inverse/80 hover:text-ink-inverse' />
        </div>
      </header>

      <main className='mx-auto mt-6 max-w-7xl space-y-6 p-4 md:p-6'>
        <div className='grid grid-cols-1 gap-4 sm:grid-cols-3 md:gap-6'>
          {statCards.map((card) => (
            <Card key={card.label}>
              <div className='flex items-center gap-4'>
                <span className={`inline-flex h-14 w-14 shrink-0 items-center justify-center rounded-lg ${card.tileClass}`}>{card.icon}</span>
                <div>
                  <p className='text-caption font-bold uppercase tracking-wide text-ink-muted'>{card.label}</p>
                  <h3 className='text-2xl font-bold tabular-nums text-ink'>{card.value}</h3>
                </div>
              </div>
            </Card>
          ))}
        </div>

        <Card padded={false} className='overflow-hidden'>
          <div className='flex items-center gap-3 border-b border-line px-5 py-4'>
            <h2 className='text-lg font-bold text-ink'>ລາຍຊື່ຮ້ານຄ້າ (Tenants)</h2>
            <Badge tone='brand'>{tenants.length}</Badge>
          </div>
          <TableWrap>
            <Table>
              <THead>
                <TR>
                  <TH>ຊື່ຮ້ານ / Slug</TH>
                  <TH>ແພັກເກັດ</TH>
                  <TH className='text-center'>ຜູ້ໃຊ້</TH>
                  <TH>ວັນທີສ້າງ</TH>
                  <TH>ສະຖານະ</TH>
                  <TH className='text-right'>ຈັດການ</TH>
                </TR>
              </THead>
              <TBody>
                {isLoading ? (
                  <TR>
                    <TD colSpan={6} className='py-10 text-center text-body-sm font-semibold text-ink-muted'>ກຳລັງໂຫຼດ...</TD>
                  </TR>
                ) : (
                  tenants.map((tenant) => (
                    <TR key={tenant.id}>
                      <TD>
                        <div className='font-semibold text-ink'>{tenant.name}</div>
                        <div className='mt-0.5 font-mono text-caption text-ink-muted'>{tenant.slug}.cafepos.com</div>
                      </TD>
                      <TD>
                        <Badge tone={tenant.plan === 'PREMIUM' ? 'accent' : 'neutral'}>{tenant.plan}</Badge>
                      </TD>
                      <TD className='text-center tabular-nums text-ink-secondary'>{tenant.usersCount} ຄົນ</TD>
                      <TD className='tabular-nums text-ink-muted'>{new Date(tenant.createdAt).toLocaleDateString('lo-LA')}</TD>
                      <TD>
                        <Badge tone='success'>
                          <span className='mr-1 inline-block h-1.5 w-1.5 rounded-pill bg-success' />
                          {tenant.status}
                        </Badge>
                      </TD>
                      <TD className='text-right'>
                        <button type='button' className='inline-flex items-center gap-1 rounded-md px-3 py-2 text-body-sm font-bold text-brand-ink transition hover:bg-brand-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus'>
                          ຈັດການ <ArrowUpRight size={16} />
                        </button>
                      </TD>
                    </TR>
                  ))
                )}
              </TBody>
            </Table>
          </TableWrap>
        </Card>
      </main>
    </div>
  );
}
