'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { TrendingDown, TrendingUp, Trophy } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { api } from '@/lib/api';
import { Button, EmptyState, Modal, Select, Skeleton } from '@/components/ui';

export type StatsPeriodKey = 'daily' | 'monthly' | 'yearly';

interface PeriodStatsResponse {
  summary: { daily: number; weekly: number; monthly: number; yearly: number; orderCount: number; averageTicket: number };
  previous: { daily: number; weekly: number; monthly: number; yearly: number; orderCount: number; averageTicket: number };
  history: { date: string; sales: number; orders: number }[];
  topProducts: { key: string; name: string; category: string; quantity: number; revenue: number }[];
}

const EMPTY_PERIOD_STATS: PeriodStatsResponse = {
  summary: { daily: 0, weekly: 0, monthly: 0, yearly: 0, orderCount: 0, averageTicket: 0 },
  previous: { daily: 0, weekly: 0, monthly: 0, yearly: 0, orderCount: 0, averageTicket: 0 },
  history: [],
  topProducts: [],
};

export function currentLaoYear(): number {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Vientiane', year: 'numeric' }).format(new Date());
  const year = Number.parseInt(parts, 10);
  return Number.isFinite(year) ? year : new Date().getFullYear();
}

const PERIOD_TABS: { key: StatsPeriodKey; label: string; previousLabel: string; chartTitle: string }[] = [
  { key: 'daily', label: 'ມື້ນີ້', previousLabel: 'ມື້ວານ', chartTitle: 'ຍອດຂາຍແຍກຕາມຊົ່ວໂມງ' },
  { key: 'monthly', label: 'ເດືອນນີ້', previousLabel: 'ເດືອນກ່ອນ', chartTitle: 'ຍອດຂາຍແຍກຕາມວັນ' },
  { key: 'yearly', label: 'ປີນີ້', previousLabel: 'ປີກ່ອນ', chartTitle: 'ຍອດຂາຍແຍກຕາມເດືອນ' },
];

export function StatsPeriodModal({
  open,
  initialPeriod,
  onClose,
}: {
  open: boolean;
  initialPeriod: StatsPeriodKey;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<StatsPeriodKey>(initialPeriod);
  const [year, setYear] = useState(() => currentLaoYear());
  const yearOptions = Array.from({ length: 10 }, (_, index) => currentLaoYear() - index);
  const activeTab = PERIOD_TABS.find((item) => item.key === tab) ?? PERIOD_TABS[0];

  const query = useQuery({
    queryKey: ['stats-period', tab, tab === 'yearly' ? year : 'current'],
    queryFn: () =>
      api.get<PeriodStatsResponse>(
        `/api/stats?period=${tab}&historyPeriod=daily${tab === 'yearly' ? `&selectedYear=${year}` : ''}`,
      ),
    enabled: open,
    retry: false,
  });
  const data = query.data ?? EMPTY_PERIOD_STATS;
  const total = tab === 'daily' ? data.summary.daily : tab === 'monthly' ? data.summary.monthly : data.summary.yearly;
  const previousTotal =
    tab === 'daily' ? data.previous.daily : tab === 'monthly' ? data.previous.monthly : data.previous.yearly;
  const changePct = previousTotal > 0 ? ((total - previousTotal) / previousTotal) * 100 : null;
  const chartEmpty = data.history.length === 0 || data.history.every((row) => row.sales === 0);
  const errorMessage =
    query.error instanceof Error && !query.error.message.toLowerCase().includes('fetch')
      ? query.error.message
      : 'ເກີດຂໍ້ຜິດພາດໃນການເຊື່ອມຕໍ່ກັບ Server';

  return (
    <Modal
      open={open}
      onClose={onClose}
      title='ສະຖິຕິຍອດຂາຍ'
      size='lg'
      footer={(
        <Button variant='secondary' onClick={onClose}>
          ປິດ
        </Button>
      )}
    >
      <div className='space-y-5'>
        <div className='flex gap-1 rounded-md bg-surface-muted p-1'>
          {PERIOD_TABS.map((item) => (
            <Button
              key={item.key}
              size='lg'
              className='flex-1'
              variant={tab === item.key ? 'primary' : 'ghost'}
              aria-pressed={tab === item.key}
              onClick={() => setTab(item.key)}
            >
              {item.label}
            </Button>
          ))}
        </div>

        {tab === 'yearly' && (
          <div className='flex items-center gap-3'>
            <label htmlFor='stats-modal-year' className='text-body-sm font-bold text-ink'>
              ປີ
            </label>
            <div className='w-40'>
              <Select
                id='stats-modal-year'
                value={String(year)}
                onChange={(e) => setYear(Number(e.target.value))}
              >
                {yearOptions.map((optionYear) => (
                  <option key={optionYear} value={optionYear}>
                    {optionYear}
                  </option>
                ))}
              </Select>
            </div>
          </div>
        )}

        {query.isError ? (
          <div className='py-8 text-center'>
            <p className='text-body-sm font-semibold text-ink'>ບໍ່ສາມາດໂຫຼດຂໍ້ມູນໄດ້</p>
            <p className='mt-1 text-caption text-ink-muted'>{errorMessage}</p>
            <Button variant='primary' className='mt-4' onClick={() => void query.refetch()}>
              ລອງໃໝ່
            </Button>
          </div>
        ) : (
          <>
            <div className='grid grid-cols-2 gap-3 lg:grid-cols-4'>
              <div className='rounded-lg bg-brand-subtle p-4'>
                <p className='text-caption font-semibold text-ink-muted'>ຍອດຂາຍລວມ</p>
                <p className='mt-1 text-xl font-bold tabular-nums text-ink'>
                  {query.isLoading ? '—' : `${total.toLocaleString()} ກີບ`}
                </p>
              </div>
              <div className='rounded-lg bg-surface-muted p-4'>
                <p className='text-caption font-semibold text-ink-muted'>ຈຳນວນບິນສຳເລັດ</p>
                <p className='mt-1 text-xl font-bold tabular-nums text-ink'>
                  {query.isLoading ? '—' : `${data.summary.orderCount.toLocaleString()} ບິນ`}
                </p>
              </div>
              <div className='rounded-lg bg-surface-muted p-4'>
                <p className='text-caption font-semibold text-ink-muted'>ຍອດສະເລ່ຍຕໍ່ບິນ</p>
                <p className='mt-1 text-xl font-bold tabular-nums text-ink'>
                  {query.isLoading ? '—' : `${data.summary.averageTicket.toLocaleString()} ກີບ`}
                </p>
              </div>
              <div className='rounded-lg bg-surface-muted p-4'>
                <p className='text-caption font-semibold text-ink-muted'>ທຽບ{activeTab.previousLabel}</p>
                {query.isLoading ? (
                  <p className='mt-1 text-xl font-bold text-ink-muted'>—</p>
                ) : changePct === null ? (
                  <p className='mt-1 text-xl font-bold text-ink-muted'>—</p>
                ) : (
                  <p className='mt-1 flex items-center gap-1 text-xl font-bold tabular-nums'>
                    <span className={`inline-flex items-center gap-1 ${changePct >= 0 ? 'text-success-ink' : 'text-danger-ink'}`}>
                      {changePct >= 0 ? <TrendingUp size={18} /> : <TrendingDown size={18} />}
                      {changePct >= 0 ? '+' : ''}
                      {changePct.toLocaleString('lo-LA', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%
                    </span>
                  </p>
                )}
              </div>
            </div>

            <div>
              <h3 className='mb-3 text-body-sm font-bold text-ink'>{activeTab.chartTitle}</h3>
              <div className='h-56 w-full md:h-64'>
                {query.isLoading ? (
                  <Skeleton className='h-full w-full' />
                ) : chartEmpty ? (
                  <div className='flex h-full items-center justify-center'>
                    <EmptyState
                      icon={<TrendingUp size={24} />}
                      title='ຍັງບໍ່ມີຍອດຂາຍໃນຊ່ວງນີ້'
                      description='ຍອດຂາຍຈະປາກົດຫຼັງມີບິນສຳເລັດແລ້ວ'
                    />
                  </div>
                ) : (
                  <ResponsiveContainer width='100%' height='100%'>
                    <BarChart data={data.history} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray='3 3' vertical={false} stroke='var(--color-line)' />
                      <XAxis
                        dataKey='date'
                        tickLine={false}
                        axisLine={false}
                        tick={{ fill: 'var(--color-ink-muted)', fontSize: 11 }}
                        interval={tab === 'yearly' ? 0 : 2}
                      />
                      <YAxis tickLine={false} axisLine={false} tick={{ fill: 'var(--color-ink-muted)', fontSize: 12 }} />
                      <Tooltip
                        cursor={{ fill: 'var(--color-brand-subtle)' }}
                        contentStyle={{ backgroundColor: 'var(--color-paper)', border: '1px solid var(--color-line)', borderRadius: '12px', boxShadow: 'var(--shadow-pop)', color: 'var(--color-ink)' }}
                        formatter={(value) => [`${Number(value ?? 0).toLocaleString()} ກີບ`, 'ຍອດຂາຍ']}
                      />
                      <Bar dataKey='sales' fill='var(--color-brand)' radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>

            <div className='grid grid-cols-1 gap-5 md:grid-cols-2'>
              <div>
                <h3 className='mb-2 text-body-sm font-bold text-ink'>ລາຍລະອຽດແຕ່ລະຊ່ວງ</h3>
                <div className='max-h-56 overflow-y-auto pr-1'>
                  {data.history.map((row) => (
                    <div
                      key={row.date}
                      className='flex items-center justify-between gap-3 border-b border-line py-2 text-body-sm'
                    >
                      <span className='font-semibold tabular-nums text-ink-secondary'>{row.date}</span>
                      <span className='tabular-nums text-ink-muted'>{row.orders} ບິນ</span>
                      <span className='font-bold tabular-nums text-ink'>{row.sales.toLocaleString()} ກີບ</span>
                    </div>
                  ))}
                  {data.history.length === 0 && (
                    <p className='py-4 text-center text-caption text-ink-muted'>ບໍ່ມີຂໍ້ມູນ</p>
                  )}
                </div>
              </div>

              <div>
                <h3 className='mb-2 flex items-center gap-2 text-body-sm font-bold text-ink'>
                  <Trophy size={18} className='text-accent-ink' /> ເມນູຂາຍດີໃນຊ່ວງນີ້
                </h3>
                {data.topProducts.length === 0 ? (
                  <p className='py-4 text-center text-caption text-ink-muted'>ຍັງບໍ່ມີຂໍ້ມູນເມນູຂາຍດີ</p>
                ) : (
                  <div className='space-y-2'>
                    {data.topProducts.map((product, index) => (
                      <div key={product.key} className='flex items-center justify-between gap-3 rounded-lg bg-surface-muted p-3'>
                        <div className='min-w-0'>
                          <p className='truncate text-body-sm font-bold text-ink'>
                            {index + 1}. {product.name}
                          </p>
                          <p className='text-caption tabular-nums text-ink-muted'>
                            {product.category} · ຂາຍໄດ້ {product.quantity}
                          </p>
                        </div>
                        <p className='shrink-0 text-body-sm font-bold tabular-nums text-ink'>
                          {product.revenue.toLocaleString()} ກີບ
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </Modal>
  );
}
