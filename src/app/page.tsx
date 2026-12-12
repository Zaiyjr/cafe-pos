import Link from 'next/link';
import { auth } from '@/auth';
import { LogoutButton } from '@/components/logoutButton';

export default async function Home() {
  const session = await auth();

  return (
    <div className="flex flex-col flex-1 items-center justify-center bg-gray-100 p-6">
      <div className="max-w-md w-full bg-white rounded-3xl shadow-xl p-8 text-center border border-gray-100">
        <span className="text-5xl">☕</span>
        <h1 className="text-3xl font-bold text-gray-800 mt-4 tracking-tight">
          {session?.user?.tenantName || 'Cafe Management'}
        </h1>
        <div className="flex justify-center gap-2 mt-2">
          {session?.user?.tenantPlan && (
            <span className="px-2 py-0.5 bg-amber-100 text-amber-700 text-[10px] font-bold rounded-full uppercase">
              {session.user.tenantPlan} PLAN
            </span>
          )}
          {session?.user?.role && (
            <span className="px-2 py-0.5 bg-blue-100 text-blue-700 text-[10px] font-bold rounded-full uppercase">
              {session.user.role}
            </span>
          )}
        </div>
        <p className="text-gray-500 mt-3 text-sm">
          ສະບາຍດີ, <strong>{session?.user?.name}</strong>
        </p>
        <p className="text-xs text-gray-400 mt-1">
          ຈັດການຮ້ານກາເຟ ຂາຍສິນຄ້າ ແລະ ເບິ່ງຍອດຂາຍ
        </p>

        <div className="mt-8 space-y-4">
          {session?.user && !session.user.tenantId && !session.user.isSuperAdmin ? (
            <>
              <p className="text-sm text-amber-700 bg-amber-50 border border-amber-100 rounded-2xl px-4 py-3 font-medium">
                ເກືອບສຳເລັດ! ຕັ້ງຊື່ຮ້ານຂອງທ່ານກ່ອນເພື່ອເລີ່ມໃຊ້ງານ
              </p>
              <Link
                href="/onboarding"
                className="flex items-center justify-center gap-3 w-full h-14 rounded-2xl bg-amber-600 text-white font-semibold text-lg hover:bg-amber-700 active:scale-[0.98] transition-all shadow-md shadow-amber-200"
              >
                🏪 ຕັ້ງຊື່ຮ້ານຂອງຂ້ອຍ
              </Link>
            </>
          ) : (<>
          <Link
            href="/pos"
            className="flex items-center justify-center gap-3 w-full h-14 rounded-2xl bg-blue-600 text-white font-semibold text-lg hover:bg-blue-700 active:scale-[0.98] transition-all shadow-md shadow-blue-200"
          >
            🛒 ໜ້າຂາຍ (POS)
          </Link>

          <Link
            href="/admin"
            className="flex items-center justify-center gap-3 w-full h-14 rounded-2xl bg-gray-800 text-white font-semibold text-lg hover:bg-gray-900 active:scale-[0.98] transition-all shadow-md shadow-gray-200"
          >
            📊 ເບິ່ງຍອດຂາຍ
          </Link>
          </>)}
        </div>

        <div className="mt-8 pt-6 border-t border-gray-100">
          <LogoutButton className="mx-auto text-sm text-gray-500 hover:text-red-600 font-medium" />
        </div>

        <div className="mt-4 text-xs text-gray-400">
          ພັດທະນາໂດຍ <strong>Zaiy.DEV</strong>
        </div>
      </div>
    </div>
  );
}
