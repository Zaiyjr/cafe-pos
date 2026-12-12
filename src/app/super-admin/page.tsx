'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Store, Users, ShoppingBag, ArrowUpRight } from 'lucide-react';
import { LogoutButton } from '@/components/logoutButton';
import { useSession } from 'next-auth/react';

export default function SuperAdminPage() {
  const router = useRouter();
  const { data: session, status } = useSession();
  const [tenants, setTenants] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [stats, setStats] = useState({ totalTenants: 0, totalUsers: 0 });

  useEffect(() => {
    // ດຶງຂໍ້ມູນ Tenant ສຳລັບ Super Admin (Mock ຫຼື API ຖ້າມີ)
    // ສຳລັບດຽວນີ້ ເຮັດ Mock data ກ່ອນ ໃຫ້ເຫັນຮູບຮ່າງ
    setTimeout(() => {
      setTenants([
        { id: '1', name: 'ຮ້ານກາເຟ Demo', slug: 'demo-cafe', plan: 'PREMIUM', status: 'ACTIVE', usersCount: 3, createdAt: new Date().toISOString() },
        { id: '2', name: 'Zaiy Cafe', slug: 'zaiy-cafe', plan: 'FREE', status: 'ACTIVE', usersCount: 1, createdAt: new Date().toISOString() },
      ] as any);
      setStats({ totalTenants: 2, totalUsers: 4 });
      setIsLoading(false);
    }, 1000);
  }, []);

  // ກັນຊັ້ນທີສອງຝັ່ງ client (ຫຼັກແມ່ນ middleware + API ທີ່ backend)
  if (status === 'authenticated' && !session?.user?.isSuperAdmin) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="bg-white rounded-3xl shadow-sm border border-slate-100 p-8 text-center max-w-md">
          <h1 className="text-xl font-black text-slate-800 mb-2">ບໍ່ມີສິດເຂົ້າເຖິງ</h1>
          <p className="text-sm text-slate-500">ໜ້ານີ້ສຳລັບ Super Admin ເທົ່ານັ້ນ</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-800 pb-10">
      
      {/* Header */}
      <header className="bg-slate-900 text-white p-5 sticky top-0 z-40 shadow-md">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="bg-fuchsia-600 p-2 rounded-xl text-white shadow-lg shadow-fuchsia-600/30">
              <Store size={22} />
            </div>
            <div>
              <h1 className="text-xl font-black tracking-tight">Super Admin</h1>
              <p className="text-xs text-slate-400 font-medium">Platform Management</p>
            </div>
          </div>
          
          <LogoutButton className="text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 px-4 py-2 rounded-xl text-sm font-bold transition-all" />
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-4 md:p-6 mt-6 space-y-6">
        
        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100 flex items-center gap-4">
            <div className="p-4 bg-blue-50 text-blue-600 rounded-2xl"><Store size={28} /></div>
            <div>
              <p className="text-sm font-bold text-slate-400 uppercase tracking-wider">ຮ້ານຄ້າທັງໝົດ</p>
              <h3 className="text-2xl font-black text-slate-800">{stats.totalTenants} ຮ້ານ</h3>
            </div>
          </div>
          <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100 flex items-center gap-4">
            <div className="p-4 bg-emerald-50 text-emerald-600 rounded-2xl"><Users size={28} /></div>
            <div>
              <p className="text-sm font-bold text-slate-400 uppercase tracking-wider">ຜູ້ໃຊ້ທັງໝົດ</p>
              <h3 className="text-2xl font-black text-slate-800">{stats.totalUsers} ຄົນ</h3>
            </div>
          </div>
          <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100 flex items-center gap-4">
            <div className="p-4 bg-amber-50 text-amber-600 rounded-2xl"><ShoppingBag size={28} /></div>
            <div>
              <p className="text-sm font-bold text-slate-400 uppercase tracking-wider">ແພັກເກັດ</p>
              <h3 className="text-2xl font-black text-slate-800">Free / Premium</h3>
            </div>
          </div>
        </div>

        {/* Tenants Table */}
        <div className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden">
          <div className="p-6 border-b border-slate-50">
            <h2 className="text-lg font-bold text-slate-800">ລາຍຊື່ຮ້ານຄ້າ (Tenants)</h2>
          </div>
          
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/50 text-slate-400 text-xs font-bold uppercase tracking-wider border-b border-slate-100">
                  <th className="py-4 px-6">ຊື່ຮ້ານ / Slug</th>
                  <th className="py-4 px-6">ແພັກເກັດ</th>
                  <th className="py-4 px-6 text-center">ຜູ້ໃຊ້</th>
                  <th className="py-4 px-6">ວັນທີສ້າງ</th>
                  <th className="py-4 px-6 text-center">ສະຖານະ</th>
                  <th className="py-4 px-6 text-right">ຈັດການ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50 text-sm font-medium text-slate-700">
                {isLoading ? (
                  <tr><td colSpan={6} className="py-10 text-center text-slate-400">ກຳລັງໂຫຼດ...</td></tr>
                ) : (
                  tenants.map((tenant: any) => (
                    <tr key={tenant.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="py-4 px-6">
                        <div className="font-bold text-slate-800">{tenant.name}</div>
                        <div className="text-xs text-slate-400 font-mono mt-0.5">{tenant.slug}.cafepos.com</div>
                      </td>
                      <td className="py-4 px-6">
                        <span className={`px-2.5 py-1 rounded-lg text-xs font-bold ${
                          tenant.plan === 'PREMIUM' ? 'bg-amber-100 text-amber-700' : 'bg-slate-100 text-slate-600'
                        }`}>
                          {tenant.plan}
                        </span>
                      </td>
                      <td className="py-4 px-6 text-center">
                        {tenant.usersCount} ຄົນ
                      </td>
                      <td className="py-4 px-6 text-slate-500">
                        {new Date(tenant.createdAt).toLocaleDateString('lo-LA')}
                      </td>
                      <td className="py-4 px-6 text-center">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-600 text-xs font-bold">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span> ACTIVE
                        </span>
                      </td>
                      <td className="py-4 px-6 text-right">
                        <button className="text-blue-600 hover:text-blue-700 hover:bg-blue-50 p-2 rounded-xl transition-colors font-bold text-sm inline-flex items-center gap-1">
                          ຈັດການ <ArrowUpRight size={16} />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

      </main>
    </div>
  );
}
