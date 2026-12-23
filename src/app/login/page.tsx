'use client';

import { useState, Suspense } from 'react';
import { signIn } from 'next-auth/react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Coffee, Store, Mail, Lock } from 'lucide-react';
import { GoogleButton, GoogleDivider } from '@/components/googleButton';
import { Button, Input } from '@/components/ui';

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get('callbackUrl') || '/';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(() => {
    switch (searchParams.get('error')) {
      case 'AccessDenied':
        return 'ການເຂົ້າສູ່ລະບົບຖືກປະຕິເສດ (ບັນຊີ Google ບໍ່ສາມາດໃຊ້ງານໄດ້ ຫຼື ຮ້ານຖືກປິດໃຊ້ງານ)';
      case 'OAuthAccountNotLinked':
        return 'ອີເມວນີ້ມີບັນຊີຢູ່ແລ້ວ — ກະລຸນາເຂົ້າສູ່ລະບົບດ້ວຍລະຫັດຜ່ານ ຫຼື ໃຊ້ອີເມວ Google ອື່ນ';
      case 'Configuration':
        return 'ລະບົບຍັງບໍ່ໄດ້ຕັ້ງຄ່າ Google sign-in';
      default:
        return '';
    }
  });
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = async (loginEmail: string, loginPassword: string) => {
    setError('');
    setIsLoading(true);
    const result = await signIn('credentials', {
      email: loginEmail,
      password: loginPassword,
      redirect: false,
    });
    setIsLoading(false);
    if (result?.error) {
      setError('ອີເມວ ຫຼື ລະຫັດຜ່ານບໍ່ຖືກຕ້ອງ');
      return;
    }
    router.push(callbackUrl);
    router.refresh();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleLogin(email, password);
  };

  const handleDemoLogin = () => {
    setEmail('owner@demo.com');
    setPassword('demo123');
    handleLogin('owner@demo.com', 'demo123');
  };

  return (
    <div className='flex min-h-screen flex-col items-center justify-center bg-page p-6'>
      <div className='relative w-full max-w-md overflow-hidden rounded-xl border border-line bg-surface p-8 shadow-pop'>
        <div className='absolute -right-24 -top-24 h-48 w-48 rounded-pill bg-brand/10 blur-3xl' />
        <div className='absolute -bottom-24 -left-24 h-48 w-48 rounded-pill bg-accent/10 blur-3xl' />

        <div className='relative mb-8 text-center'>
          <div className='mb-4 inline-flex h-16 w-16 items-center justify-center rounded-xl bg-brand-subtle text-brand-ink'>
            <Coffee size={32} />
          </div>
          <h1 className='text-2xl font-bold tracking-tight text-ink'>Cafe Management</h1>
          <p className='mt-2 text-body-sm text-ink-muted'>ເຂົ້າສູ່ລະບົບເພື່ອຈັດການຮ້ານ ແລະ ເບິ່ງຍອດຂາຍ</p>
        </div>

        <form onSubmit={handleSubmit} className='relative space-y-4'>
          <Input
            label='ອີເມວ'
            type='email'
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder='ປ້ອນອີເມວຂອງທ່ານ'
            leftIcon={<Mail size={18} />}
            required
          />
          <Input
            label='ລະຫັດຜ່ານ'
            type='password'
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder='••••••••'
            leftIcon={<Lock size={18} />}
            required
          />

          {error && (
            <div role='alert' className='rounded-md bg-danger-subtle px-4 py-3 text-center text-body-sm font-medium text-danger-ink'>
              {error}
            </div>
          )}

          <Button type='submit' variant='primary' size='lg' className='w-full' loading={isLoading}>
            ເຂົ້າສູ່ລະບົບ
          </Button>
        </form>

        <div className='relative'>
          <GoogleDivider />
          <GoogleButton callbackUrl={callbackUrl} />
        </div>

        <div className='relative mt-8'>
          <div className='my-4 flex items-center gap-3'>
            <div className='h-px flex-1 bg-line' />
            <span className='text-caption font-semibold uppercase tracking-wide text-ink-muted'>Demo</span>
            <div className='h-px flex-1 bg-line' />
          </div>
          <Button variant='secondary' size='lg' className='w-full' loading={isLoading} leftIcon={<Store size={20} />} onClick={handleDemoLogin}>
            Login Demo — ທົດລອງເຂົ້າສູ່ລະບົບ
          </Button>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className='flex min-h-screen items-center justify-center bg-page text-body-sm font-semibold text-ink-muted'>
          ກຳລັງໂຫຼດ...
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
