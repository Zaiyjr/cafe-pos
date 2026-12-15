'use client';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api, queryKeys, type OrderStatus } from '@/lib/api';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { useSession } from 'next-auth/react';
import Link from 'next/link';
import {
  BarChart3,
  CalendarDays,
  CalendarRange,
  Calendar,
  ChevronLeft,
  ChevronRight,
  History,
  ReceiptText,
  RefreshCw,
  SearchX,
  TrendingDown,
  TrendingUp,
  Trophy,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import {
  Badge,
  Button,
  ButtonLink,
  Card,
  EmptyState,
  Input,
  Select,
  Skeleton,
  Table,
  TableWrap,
  TBody,
  TD,
  THead,
  TH,
  TR,
} from '@/components/ui';
import { ORDER_STATUS_META, paymentMethodBadge } from '@/lib/orderDisplay';
import { StatsPeriodModal, currentLaoYear, type StatsPeriodKey } from './components/statsPeriodModal';

interface TopProduct { key: string; name: string; category: string; quantity: number; revenue: number; }
interface RecentOrder {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  paymentMethod: string;
  finalAmount: number;
  createdAt: string;
  cashierName: string | null;
  category: string;
  items: { productName?: string; name?: string; quantity: number }[];
}
interface PaymentBreakdown { method: string; amount: number; count: number; }
interface DateRange { from: string; to: string; }
interface StatsResponse {
  summary: {
    daily: number;
    weekly: number;
    monthly: number;
    yearly: number;
    orderCount: number;
    averageTicket: number;
  };
  previous: {
    daily: number;
    weekly: number;
    monthly: number;
    yearly: number;
    orderCount: number;
    averageTicket: number;
  };
  ranges: Record<'daily' | 'weekly' | 'monthly' | 'yearly', DateRange>;
  range: DateRange;
  previousRange: DateRange;
  historyRange: DateRange;
  historyMeta: { page: number; pageSize: number; total: number; totalPages: number };
  paymentBreakdown: PaymentBreakdown[];
  history: { date: string; sales: number }[];
  topProducts: TopProduct[];
  recentOrders: RecentOrder[];
}

const EMPTY_RANGE: DateRange = { from: '', to: '' };

const EMPTY_STATS: StatsResponse = {
  summary: { daily: 0, weekly: 0, monthly: 0, yearly: 0, orderCount: 0, averageTicket: 0 },
  previous: { daily: 0, weekly: 0, monthly: 0, yearly: 0, orderCount: 0, averageTicket: 0 },
  ranges: { daily: EMPTY_RANGE, weekly: EMPTY_RANGE, monthly: EMPTY_RANGE, yearly: EMPTY_RANGE },
  range: EMPTY_RANGE,
  previousRange: EMPTY_RANGE,
  historyRange: EMPTY_RANGE,
  historyMeta: { page: 1, pageSize: 20, total: 0, totalPages: 1 },
  paymentBreakdown: [],
  history: [],
  topProducts: [],
  recentOrders: [],
};


const summaryCards: {
  key: keyof StatsResponse['summary'];
  label: string;
  icon: LucideIcon;
  tileClass: string;
  suffix: string;
}[] = [
  { key: 'daily', label: 'ຍອດຂາຍມື້ນີ້', icon: CalendarDays, tileClass: 'bg-brand-subtle text-brand-ink', suffix: 'ກີບ' },
  { key: 'weekly', label: 'ຍອດຂາຍອາທິດນີ້', icon: CalendarRange, tileClass: 'bg-accent-subtle text-accent-ink', suffix: 'ກີບ' },
  { key: 'monthly', label: 'ຍອດຂາຍເດືອນນີ້', icon: TrendingUp, tileClass: 'bg-success-subtle text-success-ink', suffix: 'ກີບ' },
  { key: 'yearly', label: 'ຍອດຂາຍປີນີ້', icon: Calendar, tileClass: 'bg-info-subtle text-info-ink', suffix: 'ກີບ' },
  { key: 'orderCount', label: 'ຈຳນວນບິນສຳເລັດ', icon: ReceiptText, tileClass: 'bg-info-subtle text-info-ink', suffix: 'ບິນ' },
  { key: 'averageTicket', label: 'ຍອດສະເລ່ຍ / ບິນ', icon: Wallet, tileClass: 'bg-warning-subtle text-warning-ink', suffix: 'ກີບ' },
];

const historyTabs = [
  { key: 'daily', label: 'ວັນນີ້' },
  { key: 'yesterday', label: 'ມື້ວານ' },
  { key: 'weekly', label: 'ອາທິດນີ້' },
  { key: 'last_week', label: 'ອາທິດກ່ອນ' },
  { key: 'monthly', label: 'ເດືອນນີ້' },
  { key: 'last_month', label: 'ເດືອນກ່ອນ' },
  { key: 'custom_date', label: 'ລະບຸວັນທີ' },
  { key: 'custom_month', label: 'ລະບຸເດືອນ' },
  { key: 'custom_range', label: 'ຊ່ວງວັນທີ' },
];

export default function AdminDashboardPage() {
  const { data: session } = useSession();
  const [filter, setFilter] = useState('weekly');
  const [historyFilter, setHistoryFilter] = useState('daily');
  const [customDate, setCustomDate] = useState('');
  const [customMonth, setCustomMonth] = useState('');
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');
  const [historyPage, setHistoryPage] = useState(1);
  const [statsModalOpen, setStatsModalOpen] = useState(false);
  const [statsModalPeriod, setStatsModalPeriod] = useState<StatsPeriodKey>('daily');
  const [chartYear, setChartYear] = useState(() => String(currentLaoYear()));
  const chartYearOptions = Array.from({ length: 10 }, (_, index) => currentLaoYear() - index);
  const brandColor = 'var(--color-brand)';
  const gridColor = 'var(--color-line)';
  const tickColor = 'var(--color-ink-muted)';

  const customRangeValid = customFrom !== '' && customTo !== '' && customFrom <= customTo;
  const customRangeTooLong =
    customRangeValid && Date.parse(customTo) - Date.parse(customFrom) > 365 * 24 * 60 * 60 * 1000;
  const effectiveHistoryPeriod = historyFilter === 'custom_range' && !customRangeValid ? 'daily' : historyFilter;

  const statsQuery = useQuery({
    queryKey: queryKeys.stats({
      period: filter,
      historyPeriod: effectiveHistoryPeriod,
      selectedDate: historyFilter === 'custom_date' ? customDate : undefined,
      selectedMonth: historyFilter === 'custom_month' ? customMonth : undefined,
      selectedFrom: historyFilter === 'custom_range' && customRangeValid ? customFrom : undefined,
      selectedTo: historyFilter === 'custom_range' && customRangeValid ? customTo : undefined,
      historyPage,
      selectedYear: filter === 'yearly' ? chartYear : undefined,
    }),
    queryFn: async () => {
      let url = `/api/stats?period=${filter}&historyPeriod=${effectiveHistoryPeriod}&historyPage=${historyPage}`;
      if (filter === 'yearly') url += `&selectedYear=${chartYear}`;
      if (historyFilter === 'custom_date' && customDate) url += `&selectedDate=${customDate}`;
      else if (historyFilter === 'custom_month' && customMonth) url += `&selectedMonth=${customMonth}`;
      else if (historyFilter === 'custom_range' && customRangeValid) {
        url += `&selectedFrom=${customFrom}&selectedTo=${customTo}`;
      }
      return api.get<StatsResponse>(url);
    },
    retry: false,
  });
  const data = statsQuery.data ?? EMPTY_STATS;
  const loading = statsQuery.isLoading;
  const paymentTotal = data.paymentBreakdown.reduce((sum, row) => sum + row.amount, 0);
  const chartEmpty = data.history.length === 0 || data.history.every((row) => row.sales === 0);
  const ordersHref = (range?: DateRange) =>
    range?.from ? `/admin/orders?from=${range.from}&to=${range.to}` : '/admin/orders';
  const cardHref = (key: keyof StatsResponse['summary']) =>
    key === 'daily' || key === 'weekly' || key === 'monthly' || key === 'yearly'
      ? ordersHref(data.ranges[key])
      : ordersHref(data.range);
  const errorMessage =
    statsQuery.error instanceof Error && !statsQuery.error.message.toLowerCase().includes('fetch')
      ? statsQuery.error.message
      : 'ເກີດຂໍ້ຜິດພາດໃນການເຊື່ອມຕໍ່ກັບ Server';
  if (session?.user && !session.user.isSuperAdmin && !(session.user.permissions || []).includes('VIEW_SALES')) {
    return (
      <div className='p-4 md:p-8'>
        <Card className='mx-auto max-w-md p-8 text-center'>
          <h1 className='mb-2 text-xl font-bold text-ink'>ບໍ່ມີສິດເບິ່ງຍອດຂາຍ</h1>
          <p className='text-body-sm text-ink-muted'>ຕ້ອງການສິດ VIEW_SALES ເພື່ອເຂົ້າໜ້າ Dashboard</p>
        </Card>
      </div>
    );
  }

  if (statsQuery.isError) {
    return (
      <div className='p-4 md:p-8'>
        <Card className='mx-auto max-w-md p-8 text-center'>
          <span className='mx-auto mb-4 inline-flex h-12 w-12 items-center justify-center rounded-lg bg-danger-subtle text-danger-ink'>
            <SearchX size={24} />
          </span>
          <h1 className='mb-2 text-xl font-bold text-ink'>ບໍ່ສາມາດໂຫຼດຂໍ້ມູນໄດ້</h1>
          <p className='text-body-sm text-ink-muted'>{errorMessage}</p>
          <Button
            variant='primary'
            className='mt-5'
            onClick={() => void statsQuery.refetch()}
            leftIcon={<RefreshCw size={18} />}
          >
            ລອງໃໝ່
          </Button>
        </Card>
      </div>
    );
  }

  return (
    <div className='mx-auto w-full max-w-[1600px] space-y-6 p-4 font-sans text-ink antialiased md:p-8 md:space-y-8'>
      <div className='flex flex-col justify-between gap-4 sm:flex-row sm:items-center'>
        <div className='flex items-center gap-3'>
          <span className='inline-flex h-12 w-12 items-center justify-center rounded-lg bg-brand-subtle text-brand-ink'>
            <BarChart3 size={24} />
          </span>
          <div>
            <h1 className='text-2xl font-bold tracking-tight text-ink md:text-3xl'>Dashboard ຍອດຂາຍ - {session?.user?.tenantName || 'Cafe POS'}</h1>
            <p className='mt-0.5 text-body-sm text-ink-muted'>ວິເຄາະສະຖິຕິການຂາຍ, ລາຍຮັບ ແລະ ປະຫວັດບິນຍ້ອນຫຼັງ</p>
            {statsQuery.dataUpdatedAt > 0 && (
              <p className='mt-1 text-caption tabular-nums text-ink-muted'>
                ອັບເດດລ່າສຸດ {new Date(statsQuery.dataUpdatedAt).toLocaleTimeString('lo-LA', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
              </p>
            )}
          </div>
        </div>
        <div className='flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center'>
          <div className='w-full sm:w-56'>
            <Select value={filter} onChange={(e) => setFilter(e.target.value)} aria-label='ช่วงเวลาสรุป'>
              <option value='weekly'>ສະຖິຕິອາທິດນີ້</option>
              <option value='monthly'>ສະຖິຕິເດືອນນີ້</option>
              <option value='yearly'>ສະຖິຕິປີນີ້</option>
            </Select>
          </div>
          {filter === 'yearly' && (
            <div className='w-full sm:w-36'>
              <Select value={chartYear} onChange={(e) => setChartYear(e.target.value)} aria-label='ເລືອກປີ'>
                {chartYearOptions.map((optionYear) => (
                  <option key={optionYear} value={optionYear}>
                    {optionYear}
                  </option>
                ))}
              </Select>
            </div>
          )}
          <Button
            variant='secondary'
            size='md'
            onClick={() => void statsQuery.refetch()}
            disabled={statsQuery.isFetching}
            leftIcon={<RefreshCw size={20} className={statsQuery.isFetching ? 'animate-spin' : undefined} />}
          >
            ໂຫຼດໃໝ່
          </Button>
          <ButtonLink
            href='/admin/orders'
            variant='secondary'
            size='md'
            leftIcon={<ReceiptText size={20} />}
          >
            ຈັດການບິນ
          </ButtonLink>
        </div>
      </div>

      <div className='grid grid-cols-1 gap-4 sm:grid-cols-2 md:gap-6 lg:grid-cols-3 xl:grid-cols-6'>
        {summaryCards.map((card) => {
          const Icon = card.icon;
          const currentValue = Number(data.summary[card.key]);
          const previousValue = Number(data.previous[card.key]);
          const changePct = previousValue > 0 ? ((currentValue - previousValue) / previousValue) * 100 : null;
          const opensStatsModal = card.key === 'daily' || card.key === 'monthly' || card.key === 'yearly';
          const cardContent = (
            <div className='flex items-start justify-between gap-3'>
              <div>
                <p className='text-caption font-semibold text-ink-muted'>{card.label}</p>
                {loading ? (
                  <Skeleton className='mt-2 h-8 w-28' />
                ) : (
                  <h2 className='mt-2 text-2xl font-bold tabular-nums text-ink'>
                    {currentValue.toLocaleString()}{' '}
                    <span className='text-body-sm font-normal text-ink-muted'>{card.suffix}</span>
                  </h2>
                )}
                {!loading && (
                  <p className='mt-2 flex items-center gap-1.5 text-caption'>
                    {changePct === null ? (
                      <span className='font-bold text-ink-muted'>—</span>
                    ) : (
                      <span className={`inline-flex items-center gap-0.5 font-bold tabular-nums ${changePct >= 0 ? 'text-success-ink' : 'text-danger-ink'}`}>
                        {changePct >= 0 ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
                        {changePct >= 0 ? '+' : ''}
                        {changePct.toLocaleString('lo-LA', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%
                      </span>
                    )}
                    <span className='text-ink-muted'>ທຽບຊ່ວງກ່ອນ</span>
                  </p>
                )}
              </div>
              <span className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg ${card.tileClass}`}>
                <Icon size={20} />
              </span>
            </div>
          );
          return (
            <Card key={card.key} className='group transition-shadow hover:shadow-pop'>
              {opensStatsModal ? (
                <button
                  type='button'
                  className='block w-full rounded-md text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus'
                  aria-label={`ເບິ່ງສະຖິຕິ${card.label}`}
                  onClick={() => {
                    setStatsModalPeriod(card.key as StatsPeriodKey);
                    setStatsModalOpen(true);
                  }}
                >
                  {cardContent}
                </button>
              ) : (
                <Link href={cardHref(card.key)} className='block' aria-label={`ເບິ່ງບິນຂອງ${card.label}`}>
                  {cardContent}
                </Link>
              )}
            </Card>
          );
        })}
      </div>

      <Card>
        <h3 className='mb-6 flex items-center gap-2 text-lg font-bold text-ink'>
          <TrendingUp size={20} className='text-brand-ink' />
          ກາຟສະຖິຕິຍອດຂາຍ ({filter === 'weekly' ? 'ລາຍວັນ' : filter === 'monthly' ? 'ລາຍວັນໃນເດືອນ' : `ລາຍເດືອນ ${chartYear}`})
        </h3>
        <div className='h-64 w-full md:h-80'>
          {loading ? (
            <Skeleton className='h-full w-full' />
          ) : chartEmpty ? (
            <div className='flex h-full items-center justify-center'>
              <EmptyState
                icon={<TrendingUp size={24} />}
                title='ຍັງບໍ່ມີຍອດຂາຍໃນຊ່ວງນີ້'
                description='ຍອດຂາຍຈະປາກົດທີ່ນີ້ຫຼັງມີບິນສຳເລັດແລ້ວ'
              />
            </div>
          ) : (
            <ResponsiveContainer width='100%' height='100%'>
              <AreaChart data={data.history} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id='colorSales' x1='0' y1='0' x2='0' y2='1'>
                    <stop offset='5%' stopColor={brandColor} stopOpacity={0.25} />
                    <stop offset='95%' stopColor={brandColor} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray='3 3' vertical={false} stroke={gridColor} />
                <XAxis dataKey='date' tickLine={false} axisLine={false} tick={{ fill: tickColor, fontSize: 12 }} />
                <YAxis tickLine={false} axisLine={false} tick={{ fill: tickColor, fontSize: 12 }} />
                <Tooltip
                  contentStyle={{ backgroundColor: 'var(--color-paper)', border: '1px solid var(--color-line)', borderRadius: '12px', boxShadow: 'var(--shadow-pop)', color: 'var(--color-ink)' }}
                  formatter={(value) => [`${Number(value ?? 0).toLocaleString()} ກີບ`, 'ຍອດຂາຍ']}
                />
                <Area type='monotone' dataKey='sales' stroke={brandColor} strokeWidth={3} fill='url(#colorSales)' />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>
      </Card>

      <div className='grid items-start grid-cols-1 gap-6 md:gap-8 lg:grid-cols-3'>
        <Card padded={false} className='overflow-hidden lg:col-span-2'>
          <div className='space-y-4 px-5 pt-5'>
            <div className='flex flex-col justify-between gap-4 sm:flex-row sm:items-center'>
              <div>
                <h3 className='flex items-center gap-2 text-lg font-bold text-ink'>
                  <History size={20} className='text-brand-ink' /> ປະຫວັດການຂາຍຍ້ອນຫຼັງ
                </h3>
                <p className='mt-0.5 text-caption text-ink-muted'>ຄົ້ນຫາບິນເກົ່າ ແລະ ກວດເບິ່ງລາຍການເມນູທີ່ເຄີຍຂາຍ</p>
              </div>
              <div className='flex w-full gap-1 overflow-x-auto rounded-md bg-surface-muted p-1 sm:w-auto'>
                {historyTabs.map((tab) => (
                  <button
                    key={tab.key}
                    type='button'
                    onClick={() => {
                      setHistoryFilter(tab.key);
                      setHistoryPage(1);
                    }}
                    aria-pressed={historyFilter === tab.key}
                    className={`flex-1 whitespace-nowrap rounded-sm px-3 py-2 text-caption font-bold transition sm:flex-none ${historyFilter === tab.key ? 'bg-surface text-brand-ink shadow-card' : 'text-ink-muted hover:text-ink'}`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {(historyFilter === 'custom_date' || historyFilter === 'custom_month' || historyFilter === 'custom_range') && (
              <div className='flex flex-wrap items-center gap-3 rounded-lg border border-line bg-surface-muted p-3'>
                <span className='text-body-sm font-semibold text-ink-secondary'>ເລືອກຊ່ວງເວລາອະດີດ:</span>
                {historyFilter === 'custom_date' && (
                  <div className='w-48'>
                    <Input
                      type='date'
                      value={customDate}
                      onChange={(e) => {
                        setCustomDate(e.target.value);
                        setHistoryPage(1);
                      }}
                    />
                  </div>
                )}
                {historyFilter === 'custom_month' && (
                  <div className='w-48'>
                    <Input
                      type='month'
                      value={customMonth}
                      onChange={(e) => {
                        setCustomMonth(e.target.value);
                        setHistoryPage(1);
                      }}
                    />
                  </div>
                )}
                {historyFilter === 'custom_range' && (
                  <>
                    <div className='w-44'>
                      <Input
                        type='date'
                        aria-label='ຈາກວັນທີ'
                        value={customFrom}
                        onChange={(e) => {
                          setCustomFrom(e.target.value);
                          setHistoryPage(1);
                        }}
                      />
                    </div>
                    <span className='text-body-sm font-semibold text-ink-secondary'>ຫາ</span>
                    <div className='w-44'>
                      <Input
                        type='date'
                        aria-label='ເຖິງວັນທີ'
                        value={customTo}
                        onChange={(e) => {
                          setCustomTo(e.target.value);
                          setHistoryPage(1);
                        }}
                      />
                    </div>
                  </>
                )}
                <span className='text-caption text-ink-muted'>
                  {historyFilter === 'custom_date' && !customDate && 'ກະລຸນາເລືອກວັນທີ'}
                  {historyFilter === 'custom_month' && !customMonth && 'ກະລຸນາເລືອກເດືອນ'}
                  {historyFilter === 'custom_date' && customDate && `ກຳລັງສະແດງບິນຂອງວັນທີ ${new Date(customDate).toLocaleDateString('lo-LA')}`}
                  {historyFilter === 'custom_month' && customMonth && `ກຳລັງສະແດງບິນຂອງເດືອນ ${customMonth}`}
                  {historyFilter === 'custom_range' && (!customFrom || !customTo) && 'ກະລຸນາເລືອກວັນທີເລີ່ມ ແລະ ວັນທີສິ້ນສຸດ'}
                  {historyFilter === 'custom_range' && customFrom && customTo && customFrom > customTo && 'ວັນທີເລີ່ມຕ້ອງກ່ອນ ຫຼື ເທົ່າກັບວັນທີສິ້ນສຸດ'}
                  {historyFilter === 'custom_range' &&
                    customRangeValid &&
                    `ກຳລັງສະແດງບິນຊ່ວງ ${new Date(customFrom).toLocaleDateString('lo-LA')} ຫາ ${new Date(customTo).toLocaleDateString('lo-LA')}`}
                  {historyFilter === 'custom_range' && customRangeTooLong && 'ຊ່ວງຍາວເກີນ 366 ວັນ — ລະບົບຈະສະແດງສູງສຸດ 366 ວັນທຳອິດ'}
                </span>
              </div>
            )}
          </div>

          <div className='px-5 pb-5 pt-4'>
            <TableWrap className='rounded-lg border border-line'>
              <Table className='min-w-[760px]'>
                <THead>
                  <TR>
                    <TH>ວັນທີ/ເວລາ</TH>
                    <TH>ເລກບິນ</TH>
                    <TH>ລາຍການເມນູ</TH>
                    <TH className='text-center'>ຈຳນວນ</TH>
                    <TH>ສະຖານະ</TH>
                    <TH className='text-right'>ຍອດລວມ</TH>
                  </TR>
                </THead>
                <TBody>
                  {data.recentOrders.map((order) => {
                    const status = ORDER_STATUS_META[order.status];
                    return (
                      <TR key={order.id}>
                        <TD className='whitespace-nowrap font-medium tabular-nums text-ink-muted'>
                          {new Date(order.createdAt).toLocaleDateString('lo-LA', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                        </TD>
                        <TD className='whitespace-nowrap'>
                          <Badge tone='neutral' className='font-mono'>{order.orderNumber}</Badge>
                          <span className='mt-1 block text-caption text-ink-muted'>{order.cashierName ?? 'ບໍ່ລະບຸພະນັກງານ'}</span>
                        </TD>
                        <TD className='max-w-[200px]'>
                          <div className='flex flex-col space-y-1'>
                            {order.items?.map((item, idx) => (
                              <span key={idx} className='block truncate font-medium text-ink-secondary'>
                                {item.productName || item.name || 'ບໍ່ມີຊື່ເມນູ'}
                              </span>
                            ))}
                          </div>
                        </TD>
                        <TD className='text-center'>
                          <div className='flex flex-col items-center space-y-1'>
                            {order.items?.map((item, idx) => (
                              <Badge key={idx} tone='neutral' className='tabular-nums'>x{item.quantity}</Badge>
                            ))}
                          </div>
                        </TD>
                        <TD>
                          <Badge tone={status.tone}>{status.label}</Badge>
                        </TD>
                        <TD className={`whitespace-nowrap text-right font-bold tabular-nums ${order.status === 'CANCELLED' ? 'text-ink-muted' : 'text-success-ink'}`}>
                          <span className={order.status === 'CANCELLED' ? 'line-through' : undefined}>
                            {order.finalAmount.toLocaleString()}{' '}
                            <span className='text-caption font-normal text-ink-muted'>ກີບ</span>
                          </span>
                        </TD>
                      </TR>
                    );
                  })}
                  {(!data.recentOrders || data.recentOrders.length === 0) && (
                    <TR>
                      <TD colSpan={6}>
                        <EmptyState icon={<SearchX size={24} />} title='ບໍ່ມີປະຫວັດການຂາຍໃນຊ່ວງເວລານີ້' className='py-8' />
                      </TD>
                    </TR>
                  )}
                </TBody>
              </Table>
            </TableWrap>
            {data.historyMeta.total > 0 && (
              <div className='mt-4 flex flex-wrap items-center justify-between gap-3'>
                <div className='flex flex-wrap items-center gap-2'>
                  {data.historyMeta.totalPages > 1 && (
                    <>
                      <Button
                        size='sm'
                        variant='secondary'
                        disabled={data.historyMeta.page <= 1}
                        onClick={() => setHistoryPage((page) => Math.max(1, page - 1))}
                        leftIcon={<ChevronLeft size={16} />}
                      >
                        ກ່ອນໜ້າ
                      </Button>
                      <span className='text-caption tabular-nums text-ink-muted'>
                        ໜ້າ {data.historyMeta.page}/{data.historyMeta.totalPages}
                      </span>
                      <Button
                        size='sm'
                        variant='secondary'
                        disabled={data.historyMeta.page >= data.historyMeta.totalPages}
                        onClick={() => setHistoryPage((page) => page + 1)}
                      >
                        ຖັດໄປ <ChevronRight size={16} />
                      </Button>
                    </>
                  )}
                  <span className='text-caption tabular-nums text-ink-muted'>
                    ທັງໝົດ {data.historyMeta.total.toLocaleString()} ບິນ
                  </span>
                </div>
                <ButtonLink
                  href={ordersHref(data.historyRange)}
                  variant='secondary'
                  size='sm'
                  leftIcon={<ReceiptText size={16} />}
                >
                  ເບິ່ງບິນທັງໝົດ
                </ButtonLink>
              </div>
            )}
          </div>
        </Card>

        <div className='space-y-6'>
          <Card>
            <h3 className='mb-5 flex items-center gap-2 text-lg font-bold text-ink'>
              <Wallet size={20} className='text-brand-ink' /> ຊ່ອງທາງຊຳລະເງິນ
            </h3>
            {data.paymentBreakdown.length === 0 ? (
              <EmptyState icon={<Wallet size={24} />} title='ຍັງບໍ່ມີການຊຳລະໃນຊ່ວງນີ້' className='py-8' />
            ) : (
              <div className='space-y-4'>
                {data.paymentBreakdown.map((row) => {
                  const isTransfer = row.method === 'TRANSFER';
                  const percent = paymentTotal > 0 ? Math.round((row.amount / paymentTotal) * 100) : 0;
                  return (
                    <div key={row.method}>
                      <div className='mb-1.5 flex items-center justify-between gap-2'>
                        <Badge tone={paymentMethodBadge(row.method).tone}>{paymentMethodBadge(row.method).label}</Badge>
                        <span className='text-caption tabular-nums text-ink-muted'>{row.count} ບິນ · {percent}%</span>
                      </div>
                      <div className='h-2 w-full overflow-hidden rounded-pill bg-surface-muted'>
                        <div
                          className={`h-full rounded-pill ${isTransfer ? 'bg-info' : 'bg-brand'}`}
                          style={{ width: `${percent}%` }}
                        />
                      </div>
                      <p className='mt-1 text-body-sm font-bold tabular-nums text-ink'>{row.amount.toLocaleString()} ກີບ</p>
                    </div>
                  );
                })}
                <p className='border-t border-line pt-3 text-caption text-ink-muted'>
                  ລວມທັງໝົດ {paymentTotal.toLocaleString()} ກີບ ຈາກບິນທີ່ສຳເລັດ
                </p>
              </div>
            )}
          </Card>

          <Card>
            <h3 className='mb-5 flex items-center gap-2 text-lg font-bold text-ink'>
              <Trophy size={20} className='text-accent-ink' /> 5 ອັນດັບເມນູຂາຍດີ
            </h3>
            {(!data.topProducts || data.topProducts.length === 0) ? (
              <EmptyState icon={<Trophy size={24} />} title='ຍັງບໍ່ມີຂໍ້ມູນເມນູຂາຍດີ' description='ເມື່ອມີການຂາຍ ລາຍການຂາຍດີຈະປາກົດທີ່ນີ້' className='py-8' />
            ) : (
              <div className='space-y-3'>
              {data.topProducts.map((product, index) => (
                <div key={product.key} className='flex items-center justify-between gap-3 rounded-lg bg-surface-muted p-3 transition-colors hover:bg-surface-hover'>
                  <div className='flex min-w-0 items-center gap-3'>
                    <span className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-pill text-caption font-bold tabular-nums ${index === 0 ? 'bg-accent-subtle text-accent-ink' : 'bg-surface text-ink-secondary shadow-card'}`}>
                      {index + 1}
                    </span>
                    <div className='min-w-0'>
                      <h4 className='truncate text-body-sm font-bold text-ink'>{product.name}</h4>
                      <p className='mt-0.5 text-caption tabular-nums text-ink-muted'>{product.category} · ຂາຍໄດ້ {product.quantity} ແກ້ວ</p>
                    </div>
                  </div>
                  <div className='shrink-0 pl-2 text-right'>
                    <span className='block text-caption font-semibold text-ink-muted'>ຍອດລວມ</span>
                    <p className='text-body-sm font-bold tabular-nums text-ink'>{product.revenue.toLocaleString()} ກີບ</p>
                  </div>
                </div>
              ))}
              </div>
            )}
          </Card>
        </div>
      </div>

      <StatsPeriodModal
        key={`${statsModalPeriod}-${statsModalOpen ? 'open' : 'closed'}`}
        open={statsModalOpen}
        initialPeriod={statsModalPeriod}
        onClose={() => setStatsModalOpen(false)}
      />
    </div>
  );
}
