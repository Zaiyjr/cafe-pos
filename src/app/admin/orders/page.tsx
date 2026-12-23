'use client';

import { Suspense, useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import { useSearchParams } from 'next/navigation';
import {
  Ban,
  ChevronLeft,
  ChevronRight,
  Eye,
  ReceiptText,
  RefreshCw,
  Search,
  SearchX,
} from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  FormField,
  Input,
  Modal,
  Select,
  Skeleton,
  Table,
  TableWrap,
  TBody,
  TD,
  TH,
  THead,
  TR,
  Textarea,
} from '@/components/ui';
import type { OrderFilters, OrderStatus, PaymentMethod } from '@/lib/api';
import { ORDER_STATUS_META, paymentMethodBadge, resolveOrderItemName } from '@/lib/orderDisplay';
import { useOrders } from './hooks/useOrders';

const PAGE_SIZE = 20;

function formatMoney(value: number): string {
  return `${value.toLocaleString()} ກີບ`;
}

function formatDateTime(value: string): string {
  return new Date(value).toLocaleString('lo-LA', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function useDebouncedValue<T>(value: T, delay = 300): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}

function AdminOrdersContent() {
  const { data: session } = useSession();
  const canView =
    !!session?.user &&
    (session.user.isSuperAdmin || (session.user.permissions || []).includes('VIEW_SALES'));
  const canVoid =
    !!session?.user &&
    (session.user.isSuperAdmin || (session.user.permissions || []).includes('VOID_ORDER'));

  const [page, setPage] = useState(1);
  const [query, setQuery] = useState('');
  const debouncedQuery = useDebouncedValue(query.trim(), 300);
  const [statusFilter, setStatusFilter] = useState<OrderStatus | 'ALL'>('ALL');
  const [paymentFilter, setPaymentFilter] = useState<PaymentMethod | 'ALL'>('ALL');
  // ອ່ານຊ່ວງວັນທີຈາກ URL (Dashboard ລິ້ງມາ) ເປັນຄ່າເລີ່ມຕົ້ນຂອງ filter
  const searchParams = useSearchParams();
  const initialFrom = searchParams.get('from') ?? '';
  const initialTo = searchParams.get('to') ?? '';
  const [fromDate, setFromDate] = useState(() => (/^\d{4}-\d{2}-\d{2}$/.test(initialFrom) ? initialFrom : ''));
  const [toDate, setToDate] = useState(() => (/^\d{4}-\d{2}-\d{2}$/.test(initialTo) ? initialTo : ''));
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [voidReason, setVoidReason] = useState('');

  const filters: OrderFilters = {
    page,
    pageSize: PAGE_SIZE,
    ...(statusFilter !== 'ALL' ? { status: statusFilter } : {}),
    ...(paymentFilter !== 'ALL' ? { paymentMethod: paymentFilter } : {}),
    ...(fromDate ? { from: fromDate } : {}),
    ...(toDate ? { to: toDate } : {}),
    ...(debouncedQuery ? { q: debouncedQuery } : {}),
  };

  const orders = useOrders(filters);
  const detail = orders.detail;
  const detailStatus = detail ? ORDER_STATUS_META[detail.status] : null;
  const startRow = orders.meta.total === 0 ? 0 : (orders.meta.page - 1) * orders.meta.pageSize + 1;
  const endRow = Math.min(orders.meta.page * orders.meta.pageSize, orders.meta.total);

  const handleConfirmVoid = async () => {
    if (!detail) return;
    const success = await orders.voidOrder(detail.id, voidReason.trim());
    if (success) {
      setConfirmOpen(false);
      setVoidReason('');
    }
  };

  if (session?.user && !canView) {
    return (
      <div className='p-4 md:p-8'>
        <Card className='mx-auto max-w-md p-8 text-center'>
          <h1 className='mb-2 text-xl font-bold text-ink'>ບໍ່ມີສິດເບິ່ງບິນ</h1>
          <p className='text-body-sm text-ink-muted'>ຕ້ອງການສິດ VIEW_SALES ເພື່ອເຂົ້າໜ້າຈັດການບິນ</p>
        </Card>
      </div>
    );
  }

  return (
    <div className='mx-auto w-full max-w-[1600px] space-y-6 p-4 font-sans text-ink antialiased md:p-8'>
      <div className='flex flex-col justify-between gap-4 sm:flex-row sm:items-center'>
        <div className='flex items-center gap-3'>
          <span className='inline-flex h-12 w-12 items-center justify-center rounded-lg bg-brand-subtle text-brand-ink'>
            <ReceiptText size={24} />
          </span>
          <div>
            <h1 className='text-2xl font-bold tracking-tight text-ink md:text-3xl'>ຈັດການບິນ ແລະ ການຊຳລະເງິນ</h1>
            <p className='mt-0.5 text-body-sm text-ink-muted'>
              ຄົ້ນຫາບິນ, ເບິ່ງລາຍລະອຽດ ແລະ ຍົກເລີກບິນຜິດພາດແບບເກັບປະຫວັດ
            </p>
          </div>
        </div>
        <Badge tone='brand' className='h-8 self-start px-3 text-body-sm sm:self-auto'>
          {orders.meta.total.toLocaleString()} ບິນ
        </Badge>
      </div>

      <Card className='space-y-4'>
        <div className='grid gap-3 md:grid-cols-2 xl:grid-cols-12'>
          <div className='xl:col-span-4'>
            <FormField label='ຄົ້ນຫາ' htmlFor='orders-search'>
              <Input
                id='orders-search'
                leftIcon={<Search size={20} />}
                placeholder='ເລກບິນ ຫຼື ຊື່ພະນັກງານ'
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setPage(1);
                }}
                aria-label='ຄົ້ນຫາບິນ'
              />
            </FormField>
          </div>
          <div className='xl:col-span-2'>
            <FormField label='ສະຖານະ' htmlFor='orders-status'>
              <Select
                id='orders-status'
                value={statusFilter}
                onChange={(event) => {
                  setStatusFilter(event.target.value as OrderStatus | 'ALL');
                  setPage(1);
                }}
                aria-label='ກອງຕາມສະຖານະ'
              >
                <option value='ALL'>ທຸກສະຖານະ</option>
                <option value='COMPLETED'>ສຳເລັດ</option>
                <option value='CANCELLED'>ຍົກເລີກ</option>
                <option value='PENDING'>ລໍຖ້າ</option>
              </Select>
            </FormField>
          </div>
          <div className='xl:col-span-2'>
            <FormField label='ການຊຳລະ' htmlFor='orders-payment'>
              <Select
                id='orders-payment'
                value={paymentFilter}
                onChange={(event) => {
                  setPaymentFilter(event.target.value as PaymentMethod | 'ALL');
                  setPage(1);
                }}
                aria-label='ກອງຕາມການຊຳລະ'
              >
                <option value='ALL'>ທຸກຊ່ອງທາງ</option>
                <option value='CASH'>ເງິນສົດ</option>
                <option value='TRANSFER'>ໂອນ / QR</option>
              </Select>
            </FormField>
          </div>
          <div className='xl:col-span-2'>
            <FormField label='ຈາກວັນທີ' htmlFor='orders-from'>
              <Input
                id='orders-from'
                type='date'
                value={fromDate}
                onChange={(event) => {
                  setFromDate(event.target.value);
                  setPage(1);
                }}
                aria-label='ຈາກວັນທີ'
              />
            </FormField>
          </div>
          <div className='xl:col-span-2'>
            <FormField label='ຮອດວັນທີ' htmlFor='orders-to'>
              <Input
                id='orders-to'
                type='date'
                value={toDate}
                onChange={(event) => {
                  setToDate(event.target.value);
                  setPage(1);
                }}
                aria-label='ຮອດວັນທີ'
              />
            </FormField>
          </div>
        </div>
        <div className='flex items-center justify-between gap-3 border-t border-line pt-3'>
          <p className='text-caption text-ink-muted'>
            ສະແດງ {startRow}–{endRow} ຈາກ {orders.meta.total.toLocaleString()} ບິນ
          </p>
          <Button
            variant='ghost'
            size='sm'
            onClick={() => orders.refetch()}
            loading={orders.isFetching}
            leftIcon={<RefreshCw size={16} />}
          >
            ໂຫຼດໃໝ່
          </Button>
        </div>
      </Card>

      <Card padded={false} className='overflow-hidden'>
        {orders.isLoading ? (
          <div className='space-y-2 p-5'>
            {Array.from({ length: 7 }).map((_, index) => (
              <Skeleton key={index} className='h-11 w-full' />
            ))}
          </div>
        ) : orders.error ? (
          <div className='space-y-3 p-8 text-center'>
            <p className='text-body-sm font-semibold text-danger-ink'>{orders.error}</p>
            <Button variant='secondary' onClick={() => orders.refetch()}>
              ລອງໃໝ່
            </Button>
          </div>
        ) : orders.orders.length === 0 ? (
          <EmptyState
            icon={<SearchX size={24} />}
            title='ບໍ່ພົບບິນຕາມເງື່ອນໄຂ'
            description='ລອງປ່ຽນຊ່ວງວັນທີ, ສະຖານະ ຫຼື ຄຳຄົ້ນຫາ'
            className='py-16'
          />
        ) : (
          <>
            <TableWrap>
              <Table className='min-w-[860px]'>
                <THead>
                  <TR>
                    <TH>ວັນທີ / ເວລາ</TH>
                    <TH>ເລກບິນ / ພະນັກງານ</TH>
                    <TH>ລາຍການ</TH>
                    <TH>ການຊຳລະ</TH>
                    <TH className='text-right'>ຍອດລວມ</TH>
                    <TH>ສະຖານະ</TH>
                    <TH className='text-right'>ເບິ່ງ</TH>
                  </TR>
                </THead>
                <TBody>
                  {orders.orders.map((order) => {
                    const status = ORDER_STATUS_META[order.status];
                    const firstItem = resolveOrderItemName(order.items[0], 'ບໍ່ມີລາຍການ');
                    return (
                      <TR key={order.id}>
                        <TD className='whitespace-nowrap tabular-nums text-ink-muted'>{formatDateTime(order.createdAt)}</TD>
                        <TD className='whitespace-nowrap'>
                          <span className='block font-mono text-body-sm font-semibold text-ink'>{order.orderNumber}</span>
                          <span className='mt-0.5 block text-caption text-ink-muted'>{order.user?.name ?? 'ບໍ່ລະບຸພະນັກງານ'}</span>
                        </TD>
                        <TD className='max-w-[220px]'>
                          <span className='block truncate text-ink-secondary'>{firstItem}</span>
                          {order.items.length > 1 && (
                            <span className='text-caption text-ink-muted'>+{order.items.length - 1} ລາຍການ</span>
                          )}
                        </TD>
                        <TD>
                          <Badge tone={paymentMethodBadge(order.paymentMethod).tone}>
                            {paymentMethodBadge(order.paymentMethod).label}
                          </Badge>
                        </TD>
                        <TD className='whitespace-nowrap text-right font-bold tabular-nums'>
                          <span className={order.status === 'CANCELLED' ? 'text-ink-muted line-through' : 'text-success-ink'}>
                            {formatMoney(order.finalAmount)}
                          </span>
                        </TD>
                        <TD>
                          <Badge tone={status.tone}>{status.label}</Badge>
                        </TD>
                        <TD className='text-right'>
                          <Button
                            variant='ghost'
                            size='sm'
                            onClick={() => orders.openDetail(order.id)}
                            aria-label={`ເບິ່ງບິນ ${order.orderNumber}`}
                          >
                            <Eye size={20} />
                          </Button>
                        </TD>
                      </TR>
                    );
                  })}
                </TBody>
              </Table>
            </TableWrap>
            <div className='flex flex-col items-center justify-between gap-3 border-t border-line px-5 py-3 sm:flex-row'>
              <p className='text-caption text-ink-muted'>
                ໜ້າ {orders.meta.page} ຈາກ {Math.max(1, orders.meta.totalPages)}
              </p>
              <div className='flex items-center gap-2'>
                <Button
                  variant='secondary'
                  size='sm'
                  onClick={() => setPage((current) => Math.max(1, current - 1))}
                  disabled={orders.meta.page <= 1}
                  leftIcon={<ChevronLeft size={16} />}
                >
                  ກ່ອນ
                </Button>
                <Button
                  variant='secondary'
                  size='sm'
                  onClick={() => setPage((current) => current + 1)}
                  disabled={orders.meta.page >= orders.meta.totalPages}
                >
                  ຕໍ່ໄປ
                  <ChevronRight size={16} />
                </Button>
              </div>
            </div>
          </>
        )}
      </Card>

      <Modal
        open={!!orders.selectedOrderId}
        onClose={orders.closeDetail}
        title={detail ? `ບິນ ${detail.orderNumber}` : 'ລາຍລະອຽດບິນ'}
        size='lg'
        footer={
          detail ? (
            <>
              <Button variant='secondary' onClick={orders.closeDetail}>
                ປິດ
              </Button>
              {detail.status === 'COMPLETED' && canVoid && (
                <Button
                  variant='danger'
                  leftIcon={<Ban size={20} />}
                  onClick={() => {
                    setVoidReason('');
                    setConfirmOpen(true);
                  }}
                >
                  ຍົກເລີກບິນ
                </Button>
              )}
            </>
          ) : undefined
        }
      >
        {orders.isDetailLoading || !detail ? (
          <div className='space-y-3'>
            <Skeleton className='h-20 w-full' />
            <Skeleton className='h-40 w-full' />
          </div>
        ) : (
          <div className='space-y-5'>
            <div className='grid grid-cols-2 gap-3 rounded-lg border border-line bg-surface-muted p-4 sm:grid-cols-4'>
              <div>
                <span className='block text-caption font-semibold text-ink-muted'>ວັນທີ</span>
                <span className='mt-0.5 block text-body-sm font-semibold text-ink'>{formatDateTime(detail.createdAt)}</span>
              </div>
              <div>
                <span className='block text-caption font-semibold text-ink-muted'>ພະນັກງານ</span>
                <span className='mt-0.5 block text-body-sm font-semibold text-ink'>{detail.user?.name ?? 'ບໍ່ລະບຸ'}</span>
              </div>
              <div>
                <span className='block text-caption font-semibold text-ink-muted'>ການຊຳລະ</span>
                <span className='mt-0.5 block'>
                  <Badge tone={paymentMethodBadge(detail.paymentMethod).tone}>
                    {paymentMethodBadge(detail.paymentMethod).label}
                  </Badge>
                </span>
              </div>
              <div>
                <span className='block text-caption font-semibold text-ink-muted'>ສະຖານະ</span>
                <span className='mt-0.5 block'>
                  {detailStatus && <Badge tone={detailStatus.tone}>{detailStatus.label}</Badge>}
                </span>
              </div>
            </div>

            <TableWrap className='rounded-lg border border-line'>
              <Table className='min-w-[560px]'>
                <THead>
                  <TR>
                    <TH>ລາຍການ</TH>
                    <TH className='text-center'>ຈຳນວນ</TH>
                    <TH className='text-right'>ລາຄາ / ໜ່ວຍ</TH>
                    <TH className='text-right'>ລວມ</TH>
                  </TR>
                </THead>
                <TBody>
                  {detail.items.map((item) => (
                    <TR key={item.id}>
                      <TD>
                        <span className='block font-semibold text-ink'>
                          {resolveOrderItemName(item, 'ລາຍການທີ່ຖືກລຶບ')}
                        </span>
                        {item.product?.category?.name && (
                          <span className='text-caption text-ink-muted'>{item.product.category.name}</span>
                        )}
                      </TD>
                      <TD className='text-center tabular-nums text-ink-secondary'>{item.quantity}</TD>
                      <TD className='text-right tabular-nums text-ink-secondary'>{formatMoney(item.price)}</TD>
                      <TD className='text-right font-semibold tabular-nums text-ink'>{formatMoney(item.price * item.quantity)}</TD>
                    </TR>
                  ))}
                </TBody>
              </Table>
            </TableWrap>

            <div className='ml-auto w-full max-w-sm space-y-1.5 rounded-lg bg-surface-muted p-4 text-body-sm'>
              <div className='flex items-center justify-between gap-3 text-ink-secondary'>
                <span>ລວມກ່ອນຫຼຸດ</span>
                <span className='tabular-nums'>{formatMoney(detail.totalAmount)}</span>
              </div>
              {detail.discount > 0 && (
                <div className='flex items-center justify-between gap-3 text-danger-ink'>
                  <span>ສ່ວນຫຼຸດ</span>
                  <span className='tabular-nums'>-{formatMoney(detail.discount)}</span>
                </div>
              )}
              <div className='flex items-center justify-between gap-3 border-t border-line pt-2 text-body font-bold text-brand-ink'>
                <span>ຍອດສຸດທ້າຍ</span>
                <span className='tabular-nums'>{formatMoney(detail.finalAmount)}</span>
              </div>
              {detail.paymentMethod === 'CASH' && detail.cashReceived !== null && (
                <>
                  <div className='flex items-center justify-between gap-3 pt-2 text-ink-secondary'>
                    <span>ຮັບເງິນສົດ</span>
                    <span className='tabular-nums'>{formatMoney(detail.cashReceived)}</span>
                  </div>
                  <div className='flex items-center justify-between gap-3 text-success-ink'>
                    <span>ເງິນທອນ</span>
                    <span className='tabular-nums'>{formatMoney(detail.changeAmount ?? 0)}</span>
                  </div>
                </>
              )}
            </div>

            {detail.status === 'CANCELLED' && (
              <div className='rounded-lg border border-danger/30 bg-danger-subtle p-4 text-body-sm text-danger-ink'>
                <p className='font-bold'>ບິນນີ້ຖືກຍົກເລີກແລ້ວ</p>
                <p className='mt-1'>
                  {detail.voidedAt ? formatDateTime(detail.voidedAt) : ''} · {detail.voidedBy?.name ?? 'ບໍ່ລະບຸ'}
                </p>
                {detail.voidReason && <p className='mt-1'>ເຫດຜົນ: {detail.voidReason}</p>}
              </div>
            )}
          </div>
        )}
      </Modal>

      <Modal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title='ຍົກເລີກບິນ'
        size='sm'
        footer={
          <>
            <Button variant='secondary' onClick={() => setConfirmOpen(false)}>
              ປິດ
            </Button>
            <Button
              variant='danger'
              onClick={handleConfirmVoid}
              disabled={voidReason.trim().length < 3}
              loading={orders.isVoiding}
            >
              ຢືນຢັນຍົກເລີກ
            </Button>
          </>
        }
      >
        <div className='space-y-4'>
          <p className='text-body-sm text-ink-secondary'>
            ບິນ {detail?.orderNumber} ຈະຖືກໝາຍເປັນ CANCELLED ແລະ ບໍ່ຖືກນັບໃນຍອດຂາຍ.
            ຂໍ້ມູນບິນຈະຍັງຢູ່ໃນລະບົບເພື່ອກວດສອບ.
          </p>
          <Textarea
            label='ເຫດຜົນການຍົກເລີກ'
            value={voidReason}
            onChange={(event) => setVoidReason(event.target.value)}
            rows={3}
            maxLength={300}
            hint='ຢ່າງໜ້ອຍ 3 ຕົວອັກສອນ'
            autoFocus
          />
        </div>
      </Modal>
    </div>
  );
}

export default function AdminOrdersPage() {
  return (
    <Suspense fallback={null}>
      <AdminOrdersContent />
    </Suspense>
  );
}
