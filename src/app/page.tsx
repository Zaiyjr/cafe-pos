import Link from 'next/link';
import { auth } from '@/auth';
import { LogoutButton } from '@/components/logoutButton';
import { Coffee } from 'lucide-react';
import { Badge } from '@/components/ui';

export default async function Home() {
  const session = await auth();
  const needsOnboarding = !!session?.user && !session.user.tenantId && !session.user.isSuperAdmin;

  return (
    <div className='flex min-h-screen flex-col items-center justify-center bg-page p-6'>
      <div className='relative w-full max-w-md overflow-hidden rounded-xl border border-line bg-surface p-8 text-center shadow-pop'>
        <div className='absolute inset-x-0 top-0 h-1.5 bg-brand' />
        <div className='inline-flex h-16 w-16 items-center justify-center rounded-xl bg-brand-subtle text-brand-ink'>
          <Coffee size={32} />
        </div>
        <h1 className='mt-4 text-2xl font-bold tracking-tight text-ink'>
          {session?.user?.tenantName || 'Cafe Management'}
        </h1>
        <div className='mt-3 flex items-center justify-center gap-2'>
          {session?.user?.tenantPlan && <Badge tone='accent' className='uppercase'>{session.user.tenantPlan} Plan</Badge>}
          {session?.user?.role && <Badge tone='brand'>{session.user.role}</Badge>}
        </div>
        <p className='mt-3 text-body-sm text-ink-secondary'>
          ສະບາຍດີ, <strong className='font-semibold text-ink'>{session?.user?.name}</strong>
        </p>
        <p className='mt-1 text-body-sm text-ink-muted'>ຈັດການຮ້ານກາເຟ ຂາຍສິນຄ້າ ແລະ ເບິ່ງຍອດຂາຍ</p>

        <div className='mt-8 space-y-3'>
          {needsOnboarding ? (
            <>
              <p className='rounded-lg border border-line bg-warning-subtle px-4 py-3 text-body-sm font-medium text-warning-ink'>
                ເກືອບສຳເລັດ! ຕັ້ງຊື່ຮ້ານຂອງທ່ານກ່ອນເພື່ອເລີ່ມໃຊ້ງານ
              </p>
              <Link
                href='/onboarding'
                className='flex h-14 w-full items-center justify-center rounded-md bg-brand text-lg font-semibold text-ink-inverse shadow-card transition hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus active:scale-[0.98]'
              >
                ຕັ້ງຊື່ຮ້ານຂອງຂ້ອຍ
              </Link>
            </>
          ) : (
            <>
              <Link
                href='/pos'
                className='flex h-14 w-full items-center justify-center rounded-md bg-brand text-lg font-semibold text-ink-inverse shadow-card transition hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus active:scale-[0.98]'
              >
                ໜ້າຂາຍ (POS)
              </Link>
              <Link
                href='/admin'
                className='flex h-14 w-full items-center justify-center rounded-md border border-line-strong bg-surface text-lg font-semibold text-ink transition hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus active:scale-[0.98]'
              >
                ເບິ່ງຍອດຂາຍ
              </Link>
            </>
          )}
        </div>

        <div className='mt-8 border-t border-line pt-6'>
          <LogoutButton className='mx-auto text-body-sm font-medium text-ink-muted hover:text-danger-ink' />
        </div>

        <div className='mt-4 text-caption text-ink-muted'>
          ພັດທະນາໂດຍ <strong className='font-semibold'>Zaiy.DEV</strong>
        </div>
      </div>
    </div>
  );
}
