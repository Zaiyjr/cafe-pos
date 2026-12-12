'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { Coffee, Loader2, Store } from 'lucide-react';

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

      // refresh JWT claims ໃຫ້ມີ tenantId/role ໃໝ່ທັນທີ ໂດຍບໍ່ຕ້ອງ login ໃໝ່
      await update();
      router.push('/pos');
      router.refresh();
    } catch {
      setError('ບໍ່ສາມາດເຊື່ອມຕໍ່ກັບເຊີບເວີໄດ້');
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col flex-1 items-center justify-center bg-gray-50 p-6 min-h-screen">
      <div className="max-w-md w-full bg-white rounded-3xl shadow-xl p-8 border border-gray-100">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-amber-100 rounded-2xl mb-4">
            <Store className="text-amber-700" size={32} />
          </div>
          <h1 className="text-2xl font-bold text-gray-800 tracking-tight">ຕັ້ງຊື່ຮ້ານຂອງທ່ານ</h1>
          <p className="text-gray-500 mt-2 text-sm">
            ເກືອບສຳເລັດແລ້ວ — ບອກພວກເຮົາວ່າຮ້ານຂອງທ່ານຊື່ຫຍັງ
          </p>
          {session?.user && (
            <p className="mt-4 inline-flex items-center gap-2 bg-gray-50 border border-gray-100 rounded-full px-3 py-1.5 text-xs font-semibold text-gray-600">
              {session.user.image && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={session.user.image} alt="" className="w-5 h-5 rounded-full" />
              )}
              {session.user.name} · {session.user.email}
            </p>
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1.5">ຊື່ຮ້ານ</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-4 flex items-center text-gray-400">
                <Coffee size={18} />
              </span>
              <input
                type="text"
                value={storeName}
                onChange={(e) => setStoreName(e.target.value)}
                placeholder="ເຊັ່ນ: ກາເຟບ້ານນາ"
                maxLength={80}
                className="w-full h-12 pl-11 pr-4 rounded-xl border border-gray-200 bg-gray-50 text-gray-800 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent transition-all"
                required
              />
            </div>
            <p className="text-xs text-gray-400 mt-1.5">
              ຊື່ຈະຖືກເຮັດເປັນ slug (a-z, 0-9) ສຳລັບລະບຸຮ້ານໃນລະບົບ
            </p>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-red-50 text-red-600 text-sm font-medium text-center">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={isLoading || !storeName.trim()}
            className="flex items-center justify-center gap-2 w-full h-12 rounded-xl bg-amber-600 text-white font-semibold hover:bg-amber-700 active:scale-[0.98] transition-all shadow-md shadow-amber-200 disabled:opacity-60"
          >
            {isLoading ? <Loader2 size={20} className="animate-spin" /> : null}
            ສ້າງຮ້ານ ແລະ ເລີ່ມໃຊ້ງານ
          </button>
        </form>
      </div>
    </div>
  );
}
