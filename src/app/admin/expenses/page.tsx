'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Trash2, Pencil, Receipt } from 'lucide-react';
import {
  Button,
  Card,
  CardHeader,
  CardTitle,
  Badge,
  Input,
  Select,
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
import {
  EXPENSE_CATEGORIES,
  getExpenseCategoryLabel,
  type SerializedExpense,
} from '@/lib/expenses';

interface ExpensesResponse {
  data: SerializedExpense[];
  totalAmount: number;
}

function todayDateInput(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function formatShortDate(iso: string): string {
  return new Date(iso).toLocaleDateString('lo-LA', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

export default function ExpensesPage() {
  const queryClient = useQueryClient();
  const addToast = useToastStore((s) => s.push);

  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<SerializedExpense | null>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<string>('INGREDIENTS');
  const [amount, setAmount] = useState('');
  const [expenseDate, setExpenseDate] = useState(todayDateInput());
  const [note, setNote] = useState('');

  const { data, isLoading, isError } = useQuery<ExpensesResponse>({
    queryKey: ['expenses', categoryFilter, fromDate, toDate],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (categoryFilter !== 'ALL') params.set('category', categoryFilter);
      if (fromDate) params.set('from', fromDate);
      if (toDate) params.set('to', toDate);
      const res = await fetch(`/api/expenses?${params.toString()}`);
      if (!res.ok) throw new Error('LOAD_EXPENSES_FAILED');
      return res.json();
    },
  });

  const openCreateModal = () => {
    setEditing(null);
    setTitle('');
    setCategory('INGREDIENTS');
    setAmount('');
    setExpenseDate(todayDateInput());
    setNote('');
    setModalOpen(true);
  };

  const openEditModal = (exp: SerializedExpense) => {
    setEditing(exp);
    setTitle(exp.title);
    setCategory(exp.category);
    setAmount(String(exp.amount));
    setExpenseDate(exp.expenseDate.slice(0, 10));
    setNote(exp.note ?? '');
    setModalOpen(true);
  };

  const saveMutation = useMutation({
    mutationFn: async () => {
      const url = editing ? `/api/expenses/${editing.id}` : '/api/expenses';
      const method = editing ? 'PATCH' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          category,
          amount: Number(amount),
          expenseDate,
          note,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'ບໍ່ສາມາດບັນທຶກລາຍຈ່າຍໄດ້');
      return json;
    },
    onSuccess: () => {
      addToast(editing ? 'ແກ້ໄຂລາຍຈ່າຍແລ້ວ' : 'ບັນທຶກລາຍຈ່າຍແລ້ວ', 'success');
      setModalOpen(false);
      queryClient.invalidateQueries({ queryKey: ['expenses'] });
      queryClient.invalidateQueries({ queryKey: ['stats'] });
    },
    onError: (err: Error) => addToast(err.message, 'error'),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/expenses/${id}`, { method: 'DELETE' });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'ບໍ່ສາມາດລຶບລາຍຈ່າຍໄດ້');
      return json;
    },
    onSuccess: () => {
      addToast('ລຶບລາຍຈ່າຍແລ້ວ', 'success');
      queryClient.invalidateQueries({ queryKey: ['expenses'] });
      queryClient.invalidateQueries({ queryKey: ['stats'] });
    },
    onError: (err: Error) => addToast(err.message, 'error'),
  });

  const items = data?.data ?? [];
  const totalAmount = data?.totalAmount ?? 0;

  return (
    <div className='mx-auto w-full max-w-[1600px] space-y-6 p-4 md:space-y-8 md:p-8'>
      <div className='flex flex-wrap items-center justify-between gap-3'>
        <div>
          <h1 className='text-heading-lg font-bold text-ink'>ລາຍຈ່າຍປະຈຳວັນ (Expenses)</h1>
          <p className='mt-1 text-body-sm text-ink-muted'>
            ບັນທຶກຄ່າວັດຖຸດິບ ນ້ຳກ້ອນ ແກ້ວ ແລະ ຄ່າໃຊ້ຈ່າຍອື່ນໆ ເພື່ອຄິດໄລ່ກຳໄລສຸດທິ
          </p>
        </div>
        <Button onClick={openCreateModal}>
          <Plus size={18} />
          ເພີ່ມລາຍຈ່າຍ
        </Button>
      </div>

      <Card>
        <div className='grid gap-3 sm:grid-cols-4'>
          <FormField label='ໝວດໝູ່' htmlFor='filter-category'>
            <Select
              id='filter-category'
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
            >
              <option value='ALL'>ທັງໝົດ</option>
              {EXPENSE_CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </Select>
          </FormField>
          <FormField label='ແຕ່ວັນທີ' htmlFor='filter-from'>
            <Input
              id='filter-from'
              type='date'
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
            />
          </FormField>
          <FormField label='ຫາວັນທີ' htmlFor='filter-to'>
            <Input
              id='filter-to'
              type='date'
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
            />
          </FormField>
          <div className='flex flex-col justify-end'>
            <div className='rounded-lg border border-danger/20 bg-danger-subtle px-3.5 py-2'>
              <span className='text-caption text-danger-ink'>ລວມລາຍຈ່າຍ</span>
              <p className='text-lg font-bold tabular-nums text-danger-ink'>
                {formatLAK(totalAmount)}
              </p>
            </div>
          </div>
        </div>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>ລາຍການລາຍຈ່າຍ ({items.length})</CardTitle>
        </CardHeader>

        {isLoading ? (
          <div className='mt-4 grid gap-3'>
            <SkeletonCard />
          </div>
        ) : isError ? (
          <p className='mt-4 text-body-sm text-danger-ink'>ບໍ່ສາມາດໂຫຼດລາຍການລາຍຈ່າຍໄດ້</p>
        ) : items.length === 0 ? (
          <div className='mt-4'>
            <EmptyState
              icon={<Receipt size={28} />}
              title='ຍັງບໍ່ມີລາຍການລາຍຈ່າຍ'
              description='ກົດປຸ່ມ "ເພີ່ມລາຍຈ່າຍ" ເພື່ອບັນທຶກຄ່າໃຊ້ຈ່າຍປະຈຳວັນ'
            />
          </div>
        ) : (
          <TableWrap className='mt-4'>
            <Table>
              <THead>
                <TR>
                  <TH>ວັນທີ</TH>
                  <TH>ລາຍການ</TH>
                  <TH>ໝວດໝູ່</TH>
                  <TH className='text-right'>ຈຳນວນເງິນ</TH>
                  <TH className='text-right'>ຈັດການ</TH>
                </TR>
              </THead>
              <TBody>
                {items.map((exp) => (
                  <TR key={exp.id}>
                    <TD className='whitespace-nowrap text-caption'>
                      {formatShortDate(exp.expenseDate)}
                    </TD>
                    <TD>
                      <div className='font-semibold text-ink'>{exp.title}</div>
                      {exp.note && <div className='text-caption text-ink-muted'>{exp.note}</div>}
                    </TD>
                    <TD>
                      <Badge tone='neutral'>{getExpenseCategoryLabel(exp.category)}</Badge>
                    </TD>
                    <TD className='text-right font-semibold tabular-nums text-danger-ink'>
                      -{formatLAK(exp.amount)}
                    </TD>
                    <TD className='text-right'>
                      <div className='inline-flex items-center gap-1'>
                        <Button
                          size='sm'
                          variant='ghost'
                          onClick={() => openEditModal(exp)}
                          aria-label='ແກ້ໄຂ'
                        >
                          <Pencil size={15} />
                        </Button>
                        <Button
                          size='sm'
                          variant='ghost'
                          onClick={() => {
                            if (window.confirm(`ຕ້ອງການລຶບລາຍຈ່າຍ "${exp.title}" ແທ້ບໍ່?`)) {
                              deleteMutation.mutate(exp.id);
                            }
                          }}
                          aria-label='ລຶບ'
                        >
                          <Trash2 size={15} className='text-danger-ink' />
                        </Button>
                      </div>
                    </TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          </TableWrap>
        )}
      </Card>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'ແກ້ໄຂລາຍຈ່າຍ' : 'ເພີ່ມລາຍຈ່າຍໃໝ່'}
      >
        <form
          className='space-y-4'
          onSubmit={(e) => {
            e.preventDefault();
            saveMutation.mutate();
          }}
        >
          <FormField label='ຊື່ລາຍການ' htmlFor='exp-title'>
            <Input
              id='exp-title'
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder='ເຊັ່ນ: ຊື້ນ້ຳກ້ອນ, ນົມສົດ 5 ກ່ອງ'
              required
            />
          </FormField>

          <div className='grid gap-3 sm:grid-cols-2'>
            <FormField label='ໝວດໝູ່' htmlFor='exp-category'>
              <Select
                id='exp-category'
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                {EXPENSE_CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </Select>
            </FormField>

            <FormField label='ຈຳນວນເງິນ (ກີບ)' htmlFor='exp-amount'>
              <Input
                id='exp-amount'
                type='number'
                min={1}
                step='any'
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder='0'
                required
              />
            </FormField>
          </div>

          <FormField label='ວັນທີຈ່າຍ' htmlFor='exp-date'>
            <Input
              id='exp-date'
              type='date'
              value={expenseDate}
              onChange={(e) => setExpenseDate(e.target.value)}
              required
            />
          </FormField>

          <FormField label='ໝາຍເຫດ (ຖ້າມີ)' htmlFor='exp-note'>
            <Textarea
              id='exp-note'
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder='ລາຍລະອຽດເພີ່ມເຕີມ...'
            />
          </FormField>

          <div className='flex justify-end gap-2 pt-2'>
            <Button type='button' variant='secondary' onClick={() => setModalOpen(false)}>
              ຍົກເລີກ
            </Button>
            <Button type='submit' disabled={saveMutation.isPending}>
              {saveMutation.isPending ? 'ກຳລັງບັນທຶກ...' : 'ບັນທຶກ'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
