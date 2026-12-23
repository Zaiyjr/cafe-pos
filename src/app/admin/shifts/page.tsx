'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Clock, Play, Square, Wallet, Banknote, Smartphone, ReceiptText } from 'lucide-react';
import {
  Button,
  Card,
  CardHeader,
  CardTitle,
  Badge,
  Input,
  Textarea,
  FormField,
  Modal,
  Table,
  TableWrap,
  THead,
  TBody,
  TR,
  TH,
  TD,
  SkeletonCard,
  EmptyState,
} from '@/components/ui';
import { useToastStore } from '@/store/useToastStore';
import { formatLAK } from '@/lib/money';

interface ActiveShift {
  id: string;
  status: 'OPEN';
  openingCash: number;
  expectedCash: number;
  cashSales: number;
  transferSales: number;
  totalSales: number;
  orderCount: number;
  note: string | null;
  openedAt: string;
  openedBy: { id: string; name: string } | null;
}

interface ClosedShift {
  id: string;
  status: 'CLOSED';
  openingCash: number;
  expectedCash: number | null;
  actualCash: number | null;
  difference: number | null;
  note: string | null;
  openedAt: string;
  closedAt: string | null;
  openedBy: { id: string; name: string } | null;
  closedBy: { id: string; name: string } | null;
  orderCount: number;
}

interface ShiftsResponse {
  activeShift: ActiveShift | null;
  history: ClosedShift[];
}

function formatDateTime(iso: string | null): string {
  if (!iso) return '-';
  return new Date(iso).toLocaleString('lo-LA', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function ShiftsPage() {
  const queryClient = useQueryClient();
  const addToast = useToastStore((s) => s.push);

  const [openingCash, setOpeningCash] = useState('0');
  const [openNote, setOpenNote] = useState('');

  const [closeModalOpen, setCloseModalOpen] = useState(false);
  const [actualCash, setActualCash] = useState('');
  const [closeNote, setCloseNote] = useState('');

  const { data, isLoading, isError } = useQuery<ShiftsResponse>({
    queryKey: ['shifts'],
    queryFn: async () => {
      const res = await fetch('/api/shifts');
      if (!res.ok) throw new Error('LOAD_SHIFTS_FAILED');
      return res.json();
    },
  });

  const openMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch('/api/shifts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          openingCash: Number(openingCash || 0),
          note: openNote,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'ບໍ່ສາມາດເປີດກະໄດ້');
      return json;
    },
    onSuccess: () => {
      addToast('ເປີດກະສຳເລັດແລ້ວ', 'success');
      setOpeningCash('0');
      setOpenNote('');
      queryClient.invalidateQueries({ queryKey: ['shifts'] });
    },
    onError: (err: Error) => addToast(err.message, 'error'),
  });

  const closeMutation = useMutation({
    mutationFn: async (shiftId: string) => {
      const res = await fetch(`/api/shifts/${shiftId}/close`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          actualCash: Number(actualCash || 0),
          note: closeNote,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'ບໍ່ສາມາດປິດກະໄດ້');
      return json;
    },
    onSuccess: () => {
      addToast('ປິດກະສຳເລັດແລ້ວ', 'success');
      setCloseModalOpen(false);
      setActualCash('');
      setCloseNote('');
      queryClient.invalidateQueries({ queryKey: ['shifts'] });
    },
    onError: (err: Error) => addToast(err.message, 'error'),
  });

  const active = data?.activeShift ?? null;
  const history = data?.history ?? [];

  const parsedActual = Number(actualCash);
  const previewDiff =
    active && actualCash !== '' && Number.isFinite(parsedActual)
      ? parsedActual - active.expectedCash
      : null;

  return (
    <div className='mx-auto w-full max-w-[1600px] space-y-6 p-4 md:space-y-8 md:p-8'>
      <div>
        <h1 className='text-heading-lg font-bold text-ink'>ເປີດ-ປິດກະ (Shifts)</h1>
        <p className='mt-1 text-body-sm text-ink-muted'>
          ກະທົບຍອດເງິນສົດໃນລິ້ນຊັກປະຈຳກະ — ບໍ່ບັງຄັບເປີດກະ ແຕ່ຖ້າເປີດໄວ້ທຸກບິນຈະຜູກເຂົ້າກະອັດຕະໂນມັດ
        </p>
      </div>

      {isLoading ? (
        <div className='grid gap-4 sm:grid-cols-2'>
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : isError ? (
        <Card>
          <p className='text-body-sm text-danger-ink'>ບໍ່ສາມາດໂຫຼດຂໍ້ມູນກະໄດ້</p>
        </Card>
      ) : active ? (
        <Card>
          <CardHeader className='flex flex-wrap items-center justify-between gap-3'>
            <div className='flex items-center gap-2.5'>
              <Badge tone='success'>ກຳລັງເປີດກະ</Badge>
              <span className='text-body-sm text-ink-muted'>
                ເປີດເມື່ອ {formatDateTime(active.openedAt)}
                {active.openedBy ? ` ໂດຍ ${active.openedBy.name}` : ''}
              </span>
            </div>
            <Button
              variant='danger'
              onClick={() => {
                setActualCash(String(active.expectedCash));
                setCloseNote(active.note ?? '');
                setCloseModalOpen(true);
              }}
            >
              <Square size={16} />
              ປິດກະ
            </Button>
          </CardHeader>

          <div className='mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4'>
            <div className='rounded-lg border border-line bg-surface-muted p-3.5'>
              <div className='flex items-center gap-2 text-caption text-ink-muted'>
                <Wallet size={15} />
                <span>ເງິນຕັ້ງຕົ້ນ</span>
              </div>
              <p className='mt-1 text-lg font-bold tabular-nums text-ink'>
                {formatLAK(active.openingCash)}
              </p>
            </div>
            <div className='rounded-lg border border-line bg-surface-muted p-3.5'>
              <div className='flex items-center gap-2 text-caption text-ink-muted'>
                <Banknote size={15} />
                <span>ຂາຍເງິນສົດ</span>
              </div>
              <p className='mt-1 text-lg font-bold tabular-nums text-ink'>
                {formatLAK(active.cashSales)}
              </p>
            </div>
            <div className='rounded-lg border border-line bg-surface-muted p-3.5'>
              <div className='flex items-center gap-2 text-caption text-ink-muted'>
                <Smartphone size={15} />
                <span>ຂາຍເງິນໂອນ</span>
              </div>
              <p className='mt-1 text-lg font-bold tabular-nums text-ink'>
                {formatLAK(active.transferSales)}
              </p>
            </div>
            <div className='rounded-lg border border-brand/30 bg-brand-subtle p-3.5'>
              <div className='flex items-center gap-2 text-caption text-brand-ink'>
                <ReceiptText size={15} />
                <span>ເງິນສົດຄາດຫວັງ ({active.orderCount} ບິນ)</span>
              </div>
              <p className='mt-1 text-lg font-bold tabular-nums text-brand-ink'>
                {formatLAK(active.expectedCash)}
              </p>
            </div>
          </div>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle className='flex items-center gap-2'>
              <Clock size={18} />
              ເປີດກະໃໝ່
            </CardTitle>
          </CardHeader>
          <form
            className='mt-4 grid gap-4 sm:grid-cols-2'
            onSubmit={(e) => {
              e.preventDefault();
              openMutation.mutate();
            }}
          >
            <FormField label='ເງິນສົດຕັ້ງຕົ້ນໃນລິ້ນຊັກ (ກີບ)' htmlFor='opening-cash'>
              <Input
                id='opening-cash'
                type='number'
                min={0}
                step='any'
                value={openingCash}
                onChange={(e) => setOpeningCash(e.target.value)}
                placeholder='0'
                required
              />
            </FormField>
            <FormField label='ໝາຍເຫດ (ຖ້າມີ)' htmlFor='open-note'>
              <Input
                id='open-note'
                value={openNote}
                onChange={(e) => setOpenNote(e.target.value)}
                placeholder='ເຊັ່ນ: ກະເຊົ້າ'
              />
            </FormField>
            <div className='sm:col-span-2'>
              <Button type='submit' disabled={openMutation.isPending}>
                <Play size={16} />
                {openMutation.isPending ? 'ກຳລັງເປີດກະ...' : 'ເປີດກະ'}
              </Button>
            </div>
          </form>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>ປະຫວັດກະທີ່ປິດແລ້ວ</CardTitle>
        </CardHeader>

        {history.length === 0 ? (
          <div className='mt-4'>
            <EmptyState
              icon={<Clock size={28} />}
              title='ຍັງບໍ່ມີປະຫວັດກະ'
              description='ເມື່ອເປີດ ແລະ ປິດກະແລ້ວ ປະຫວັດການກະທົບຍອດຈະສະແດງຢູ່ບ່ອນນີ້'
            />
          </div>
        ) : (
          <TableWrap className='mt-4'>
            <Table>
              <THead>
                <TR>
                  <TH>ເວລາເປີດ - ປິດ</TH>
                  <TH>ຜູ້ເປີດ / ປິດ</TH>
                  <TH className='text-right'>ຕັ້ງຕົ້ນ</TH>
                  <TH className='text-right'>ຄາດຫວັງ</TH>
                  <TH className='text-right'>ນັບໄດ້ຈິງ</TH>
                  <TH className='text-right'>ສ່ວນຕ່າງ</TH>
                  <TH className='text-right'>ບິນ</TH>
                </TR>
              </THead>
              <TBody>
                {history.map((shift) => {
                  const diff = shift.difference ?? 0;
                  const diffTone = diff === 0 ? 'success' : diff > 0 ? 'accent' : 'danger';
                  return (
                    <TR key={shift.id}>
                      <TD className='whitespace-nowrap text-caption'>
                        <div>{formatDateTime(shift.openedAt)}</div>
                        <div className='text-ink-muted'>→ {formatDateTime(shift.closedAt)}</div>
                      </TD>
                      <TD className='text-body-sm'>
                        <div>{shift.openedBy?.name || '-'}</div>
                        {shift.closedBy && shift.closedBy.id !== shift.openedBy?.id && (
                          <div className='text-caption text-ink-muted'>ປິດ: {shift.closedBy.name}</div>
                        )}
                      </TD>
                      <TD className='text-right tabular-nums'>{formatLAK(shift.openingCash)}</TD>
                      <TD className='text-right tabular-nums'>
                        {shift.expectedCash !== null ? formatLAK(shift.expectedCash) : '-'}
                      </TD>
                      <TD className='text-right tabular-nums font-semibold'>
                        {shift.actualCash !== null ? formatLAK(shift.actualCash) : '-'}
                      </TD>
                      <TD className='text-right tabular-nums'>
                        <Badge tone={diffTone}>
                          {diff > 0 ? '+' : ''}
                          {formatLAK(diff)}
                        </Badge>
                      </TD>
                      <TD className='text-right tabular-nums'>{shift.orderCount}</TD>
                    </TR>
                  );
                })}
              </TBody>
            </Table>
          </TableWrap>
        )}
      </Card>

      <Modal
        open={closeModalOpen}
        onClose={() => setCloseModalOpen(false)}
        title='ປິດກະ ແລະ ກະທົບຍອດເງິນສົດ'
      >
        {active && (
          <form
            className='space-y-4'
            onSubmit={(e) => {
              e.preventDefault();
              closeMutation.mutate(active.id);
            }}
          >
            <div className='rounded-lg border border-line bg-surface-muted p-3.5 text-body-sm'>
              <div className='flex justify-between'>
                <span className='text-ink-muted'>ເງິນຕັ້ງຕົ້ນ</span>
                <span className='font-semibold tabular-nums'>{formatLAK(active.openingCash)}</span>
              </div>
              <div className='mt-1 flex justify-between'>
                <span className='text-ink-muted'>ຍອດຂາຍເງິນສົດ</span>
                <span className='font-semibold tabular-nums'>{formatLAK(active.cashSales)}</span>
              </div>
              <div className='mt-2 flex justify-between border-t border-line pt-2'>
                <span className='font-semibold text-ink'>ເງິນສົດຄາດຫວັງໃນລິ້ນຊັກ</span>
                <span className='font-bold tabular-nums text-brand-ink'>
                  {formatLAK(active.expectedCash)}
                </span>
              </div>
            </div>

            <FormField label='ເງິນສົດທີ່ນັບໄດ້ຈິງ (ກີບ)' htmlFor='actual-cash'>
              <Input
                id='actual-cash'
                type='number'
                min={0}
                step='any'
                value={actualCash}
                onChange={(e) => setActualCash(e.target.value)}
                required
              />
            </FormField>

            {previewDiff !== null && (
              <div className='flex items-center justify-between rounded-md border border-line px-3 py-2 text-body-sm'>
                <span className='text-ink-muted'>ສ່ວນຕ່າງ (ນັບໄດ້ - ຄາດຫວັງ)</span>
                <Badge tone={previewDiff === 0 ? 'success' : previewDiff > 0 ? 'accent' : 'danger'}>
                  {previewDiff > 0 ? '+' : ''}
                  {formatLAK(previewDiff)}
                </Badge>
              </div>
            )}

            <FormField label='ໝາຍເຫດ (ຖ້າມີ)' htmlFor='close-note'>
              <Textarea
                id='close-note'
                rows={2}
                value={closeNote}
                onChange={(e) => setCloseNote(e.target.value)}
                placeholder='ບັນທຶກເພີ່ມເຕີມຕອນປິດກະ...'
              />
            </FormField>

            <div className='flex justify-end gap-2 pt-2'>
              <Button type='button' variant='secondary' onClick={() => setCloseModalOpen(false)}>
                ຍົກເລີກ
              </Button>
              <Button type='submit' variant='danger' disabled={closeMutation.isPending}>
                {closeMutation.isPending ? 'ກຳລັງປິດກະ...' : 'ຢືນຢັນປິດກະ'}
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
