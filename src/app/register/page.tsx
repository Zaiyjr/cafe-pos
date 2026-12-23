'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Coffee, Store, User, Mail, Lock, CheckCircle2, TriangleAlert } from 'lucide-react';
import { GoogleButton, GoogleDivider } from '@/components/googleButton';
import { Button, Input } from '@/components/ui';

export default function RegisterPage() {
  const router = useRouter();
  const [formData, setFormData] = useState({ storeName: '', ownerName: '', email: '', password: '' });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);
    try {
      const res = await fetch('/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });
      const data = await res.json();
      if (res.ok) {
        setSuccess(true);
        setTimeout(() => { router.push('/login'); }, 3000);
      } else {
        setError(data.error || 'ເກີດຂໍ້ຜິດພາດໃນການລົງທະບຽນ');
      }
    } catch {
      setError('ບໍ່ສາມາດເຊື່ອມຕໍ່ກັບເຊີບເວີໄດ້');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className='flex min-h-screen flex-col items-center justify-center bg-page p-6'>
      <div className='relative w-full max-w-md overflow-hidden rounded-xl border border-line bg-surface p-8 shadow-pop'>
        <div className='absolute -right-24 -top-24 h-48 w-48 rounded-pill bg-brand/10 blur-3xl' />
        <div className='absolute -bottom-24 -left-24 h-48 w-48 rounded-pill bg-accent/10 blur-3xl' />

        <div className='relative z-10 mb-8 text-center'>
          <div className='mb-4 inline-flex h-16 w-16 items-center justify-center rounded-xl bg-brand text-ink-inverse shadow-card'>
            <Store size={32} />
          </div>
          <h1 className='text-2xl font-bold tracking-tight text-ink'>ເປີດຮ້ານໃໝ່ຟຣີ!</h1>
          <p className='mt-2 text-body-sm font-medium text-ink-muted'>ລະບົບຈັດການຮ້ານກາເຟ ແລະ ຈຸດຂາຍ (POS)</p>
        </div>

        {success ? (
          <div className='relative z-10 space-y-4 py-8 text-center'>
            <div className='mx-auto flex h-20 w-20 items-center justify-center rounded-pill bg-success-subtle text-success-ink'>
              <CheckCircle2 size={40} />
            </div>
            <h3 className='text-xl font-bold text-ink'>ລົງທະບຽນສຳເລັດ!</h3>
            <p className='text-body-sm text-ink-muted'>ກຳລັງພານຳທ່ານໄປໜ້າເຂົ້າສູ່ລະບົບ...</p>
          </div>
        ) : (
          <>
            <div className='relative z-10'>
              <GoogleButton callbackUrl='/onboarding' label='ສະຫມັກດ້ວຍ Google' />
              <GoogleDivider />
            </div>
            <form onSubmit={handleSubmit} className='relative z-10 space-y-4'>
              <Input label='ຊື່ຮ້ານຂອງທ່ານ' type='text' name='storeName' value={formData.storeName} onChange={handleChange} placeholder='ເຊັ່ນ: ກາເຟບ້ານນາ' leftIcon={<Coffee size={18} />} required />
              <Input label='ຊື່-ນາມສະກຸນ ເຈົ້າຂອງຮ້ານ' type='text' name='ownerName' value={formData.ownerName} onChange={handleChange} placeholder='ຊື່ຂອງທ່ານ' leftIcon={<User size={18} />} required />
              <Input label='ອີເມວ' type='email' name='email' value={formData.email} onChange={handleChange} placeholder='ປ້ອນອີເມວ' leftIcon={<Mail size={18} />} required />
              <Input label='ລະຫັດຜ່ານ' type='password' name='password' value={formData.password} onChange={handleChange} placeholder='ຕັ້ງລະຫັດຜ່ານຢ່າງໜ້ອຍ 6 ຕົວ' minLength={6} leftIcon={<Lock size={18} />} required />

              {error && (
                <div role='alert' className='flex items-center justify-center gap-2 rounded-md border border-line bg-danger-subtle px-4 py-3 text-body-sm font-medium text-danger-ink'>
                  <TriangleAlert size={18} className='shrink-0' /> {error}
                </div>
              )}

              <Button type='submit' variant='primary' size='lg' className='mt-2 w-full' loading={isLoading}>
                {isLoading ? 'ກຳລັງສ້າງຮ້ານໃໝ່...' : 'ເປີດຮ້ານເລີຍ!'}
              </Button>

              <p className='mt-6 text-center text-body-sm font-medium text-ink-muted'>
                ມີຮ້ານຢູ່ແລ້ວບໍ?{' '}
                <Link href='/login' className='rounded-sm font-bold text-brand-ink transition hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus'>
                  ເຂົ້າສູ່ລະບົບ
                </Link>
              </p>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
