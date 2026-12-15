'use client';

import { useState } from 'react';
import type { ReactNode } from 'react';
import { Button, Input, Modal } from '@/components/ui';

export interface HistoryFilterSelection {
  period: string;
  date: string;
  month: string;
  from: string;
  to: string;
}

interface HistoryFilterModalProps {
  open: boolean;
  onClose: () => void;
  value: HistoryFilterSelection;
  onApply: (selection: HistoryFilterSelection) => void;
}

const HISTORY_PRESETS = [
  { key: 'daily', label: 'ວັນນີ້' },
  { key: 'yesterday', label: 'ມື້ວານ' },
  { key: 'weekly', label: 'ອາທິດນີ້' },
  { key: 'last_week', label: 'ອາທິດກ່ອນ' },
  { key: 'monthly', label: 'ເດືອນນີ້' },
  { key: 'last_month', label: 'ເດືອນກ່ອນ' },
  { key: 'last_12_months', label: '12 ເດືອນຍ້ອນຫຼັງ' },
  { key: 'year', label: 'ປີນີ້' },
  { key: 'last_year', label: 'ປີກ່ອນ' },
];

export function HistoryFilterModal({ open, onClose, value, onApply }: HistoryFilterModalProps) {
  // ແກ້ຄ່າໃນມານດຣາຟກ່ອນ — ກົດ ນຳໃຊ້ ຈຶ່ງມີຜົນກັບໜ້າ Dashboard (parent remount ໂຕນີ້ທຸກຄັ້ງທີ່ເປີດ)
  const [period, setPeriod] = useState(value.period);
  const [date, setDate] = useState(value.date);
  const [month, setMonth] = useState(value.month);
  const [from, setFrom] = useState(value.from);
  const [to, setTo] = useState(value.to);

  const rangeValid = from !== '' && to !== '' && from <= to;
  const rangeTooLong =
    rangeValid && Date.parse(to) - Date.parse(from) > 365 * 24 * 60 * 60 * 1000;
  const canApply =
    HISTORY_PRESETS.some((preset) => preset.key === period) ||
    (period === 'custom_date' && date !== '') ||
    (period === 'custom_month' && month !== '') ||
    (period === 'custom_range' && rangeValid);

  const renderCustomOption = (key: string, label: string, children?: ReactNode) => {
    const isActive = period === key;
    return (
      <div>
        <button
          type='button'
          onClick={() => setPeriod(key)}
          aria-pressed={isActive}
          className={`flex w-full items-center gap-3 rounded-lg border px-4 py-3 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus ${isActive ? 'border-brand bg-brand-subtle' : 'border-line bg-surface hover:bg-surface-hover'}`}
        >
          <span
            className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-pill border-2 ${isActive ? 'border-brand bg-brand' : 'border-line-strong bg-surface'}`}
          >
            {isActive && <span className='h-2 w-2 rounded-pill bg-surface' />}
          </span>
          <span className='text-body-sm font-bold text-ink'>{label}</span>
        </button>
        {isActive && children}
      </div>
    );
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title='ກັ່ນຕອງປະຫວັດການຂາຍ'
      size='md'
      footer={(
        <>
          <Button variant='secondary' onClick={onClose}>
            ຍົກເລີກ
          </Button>
          <Button
            variant='primary'
            disabled={!canApply}
            onClick={() => onApply({ period, date, month, from, to })}
          >
            ນຳໃຊ້
          </Button>
        </>
      )}
    >
      <div className='space-y-5'>
        <div>
          <h3 className='mb-3 text-body-sm font-bold text-ink'>ໄລຍະເວລາເລືອກໄວ້</h3>
          <div className='grid grid-cols-2 gap-2 sm:grid-cols-3'>
            {HISTORY_PRESETS.map((preset) => (
              <Button
                key={preset.key}
                size='lg'
                variant={period === preset.key ? 'primary' : 'secondary'}
                aria-pressed={period === preset.key}
                onClick={() => setPeriod(preset.key)}
              >
                {preset.label}
              </Button>
            ))}
          </div>
        </div>

        <div>
          <h3 className='mb-3 text-body-sm font-bold text-ink'>ກຳນົດເອງ</h3>
          <div className='space-y-3'>
            {renderCustomOption(
              'custom_date',
              'ລະບຸວັນທີ',
              <div className='mt-2 space-y-1.5'>
                <Input type='date' aria-label='ວັນທີ' value={date} onChange={(e) => setDate(e.target.value)} />
                {date === '' && <p className='text-caption text-ink-muted'>ກະລຸນາເລືອກວັນທີ</p>}
              </div>,
            )}
            {renderCustomOption(
              'custom_month',
              'ລະບຸເດືອນ',
              <div className='mt-2 space-y-1.5'>
                <Input type='month' aria-label='ເດືອນ' value={month} onChange={(e) => setMonth(e.target.value)} />
                {month === '' && <p className='text-caption text-ink-muted'>ກະລຸນາເລືອກເດືອນ</p>}
              </div>,
            )}
            {renderCustomOption(
              'custom_range',
              'ຊ່ວງວັນທີ',
              <div className='mt-2 space-y-1.5'>
                <div className='flex flex-wrap items-end gap-2'>
                  <div className='min-w-40 flex-1'>
                    <Input type='date' label='ຈາກວັນທີ' value={from} onChange={(e) => setFrom(e.target.value)} />
                  </div>
                  <div className='min-w-40 flex-1'>
                    <Input type='date' label='ເຖິງວັນທີ' value={to} onChange={(e) => setTo(e.target.value)} />
                  </div>
                </div>
                {(!from || !to) && (
                  <p className='text-caption text-ink-muted'>ກະລຸນາເລືອກວັນທີເລີ່ມ ແລະ ວັນທີສິ້ນສຸດ</p>
                )}
                {from && to && from > to && (
                  <p className='text-caption font-semibold text-danger-ink'>ວັນທີເລີ່ມຕ້ອງກ່ອນ ຫຼື ເທົ່າກັບວັນທີສິ້ນສຸດ</p>
                )}
                {rangeTooLong && (
                  <p className='text-caption text-warning-ink'>
                    ຊ່ວງຍາວເກີນ 366 ວັນ — ລະບົບຈະສະແດງສູງສຸດ 366 ວັນທຳອິດ
                  </p>
                )}
              </div>,
            )}
          </div>
        </div>
      </div>
    </Modal>
  );
}
