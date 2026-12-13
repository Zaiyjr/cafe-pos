'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { Coffee, Store } from 'lucide-react';
import { Button, Input } from '@/components/ui';

export default function OnboardingPage() {
  const router = useRouter();
  const { data: session, update } = useSession();
  const [storeName, setStoreName] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);
    try {
      const res = await fetch('/api/onboarding', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ storeName: storeName.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || 'ບໍ່ສາມາດສ້າງຮ້ານໄດ້');
        setIsLoading(false);
        return;
      }
      await update();
      router.push('/pos');
      router.refresh();
    } catch {
      setError('ບໍ່ສາມາດເຊື່ອມຕໍ່ກັບເຊີບເວີໄດ້');
      setIsLoading(false);
    }
  };

  return (
    <div className='flex min-h-screen flex-col items-center justify-center bg-page p-6'>
      <div className='w-full max-w-md rounded-xl border border-line bg-surface p-8 shadow-pop'>
        <div className='mb-8 text-center'>
          <div className='mb-4 inline-flex h-16 w-16 items-center justify-center rounded-xl bg-brand-subtle text-brand-ink'>
            <Store size={32} />
          </div>
          <h1 className='text-2xl font-bold tracking-tight text-ink'>ຕັ້ງຊື່ຮ້ານຂອງທ່ານ</h1>
          <p className='mt-2 text-body-sm text-ink-muted'>ເກືອບສຳເລັດແລ້ວ — ບອກພວກເຮົາວ່າຮ້ານຂອງທ່ານຊື່ຫຍັງ</p>
          {session?.user && (
            <p className='mt-4 inline-flex items-center gap-2 rounded-pill border border-line bg-surface-muted px-3 py-1.5 text-caption font-semibold text-ink-secondary'>
              {session.user.image && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={session.user.image} alt='' className='h-5 w-5 rounded-pill' />
              )}
              {session.user.name} · {session.user.email}
            </p>
          )}
        </div>

        <form onSubmit={handleSubmit} className='space-y-4'>
          <Input
            label='ຊື່ຮ້ານ'
            value={storeName}
            onChange={(e) => setStoreName(e.target.value)}
            placeholder='ເຊັ່ນ: ກາເຟບ້ານນາ'
            maxLength={80}
            leftIcon={<Coffee size={18} />}
            hint='ຊື່ຈະຖືກເຮັດເປັນ slug (a-z, 0-9) ສຳລັບລະບຸຮ້ານໃນລະບົບ'
            required
          />
          {error && (
            <div role='alert' className='rounded-md bg-danger-subtle px-4 py-3 text-center text-body-sm font-medium text-danger-ink'>
              {error}
            </div>
          )}
          <Button type='submit' variant='primary' size='lg' className='w-full' loading={isLoading} disabled={!storeName.trim()}>
            ສ້າງຮ້ານ ແລະ ເລີ່ມໃຊ້ງານ
          </Button>
        </form>
      </div>
    </div>
  );
}
