'use client';

import { useState } from 'react';
import { Button, Modal, Select } from '@/components/ui';
import { currentLaoYear } from './statsPeriodModal';

export type HistoryPeriodKey = 'weekly' | 'last_week' | 'monthly' | 'last_month' | 'last_12_months' | 'year';

export interface HistoryFilterSelection {
  period: HistoryPeriodKey;
  year: string;
}

interface HistoryFilterModalProps {
  open: boolean;
  onClose: () => void;
  value: HistoryFilterSelection;
  onApply: (selection: HistoryFilterSelection) => void;
}

const WEEKLY_PRESETS: { key: HistoryPeriodKey; label: string }[] = [
  { key: 'weekly', label: 'ອາທິດນີ້' },
  { key: 'last_week', label: 'ອາທິດກ່ອນ' },
];

const MONTHLY_PRESETS: { key: HistoryPeriodKey; label: string }[] = [
  { key: 'monthly', label: 'ເດືອນນີ້' },
  { key: 'last_month', label: 'ເດືອນກ່ອນ' },
  { key: 'last_12_months', label: '12 ເດືອນຍ້ອນຫຼັງ' },
];

export const HISTORY_PERIOD_LABELS: Record<HistoryPeriodKey, string> = {
  weekly: 'ອາທິດນີ້',
  last_week: 'ອາທິດກ່ອນ',
  monthly: 'ເດືອນນີ້',
  last_month: 'ເດືອນກ່ອນ',
  last_12_months: '12 ເດືອນຍ້ອນຫຼັງ',
  year: 'ລາຍປີ',
};

function PresetGroup({
  title,
  presets,
  active,
  onSelect,
}: {
  title: string;
  presets: { key: HistoryPeriodKey; label: string }[];
  active: HistoryPeriodKey;
  onSelect: (key: HistoryPeriodKey) => void;
}) {
  return (
    <div>
      <h3 className='mb-3 text-body-sm font-bold text-ink'>{title}</h3>
      <div className='grid grid-cols-2 gap-2 sm:grid-cols-3'>
        {presets.map((preset) => (
          <Button
            key={preset.key}
            size='lg'
            variant={active === preset.key ? 'primary' : 'secondary'}
            aria-pressed={active === preset.key}
            onClick={() => onSelect(preset.key)}
          >
            {preset.label}
          </Button>
        ))}
      </div>
    </div>
  );
}

export function HistoryFilterModal({ open, onClose, value, onApply }: HistoryFilterModalProps) {
  // draft ພາຍໃນ modal — ກົດ ນຳໃຊ້ ຈຶ່ງມີຜົນກັບໜ້າ (parent remount ໂຕນີ້ທຸກຄັ້ງທີ່ເປີດ)
  const [period, setPeriod] = useState<HistoryPeriodKey>(value.period);
  const [year, setYear] = useState(value.year || String(currentLaoYear()));
  const yearOptions = Array.from({ length: 10 }, (_, index) => currentLaoYear() - index);
  const yearActive = period === 'year';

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
          <Button variant='primary' onClick={() => onApply({ period, year })}>
            ນຳໃຊ້
          </Button>
        </>
      )}
    >
      <div className='space-y-5'>
        <PresetGroup title='ລາຍອາທິດ' presets={WEEKLY_PRESETS} active={period} onSelect={setPeriod} />

        <PresetGroup title='ລາຍເດືອນ' presets={MONTHLY_PRESETS} active={period} onSelect={setPeriod} />

        <div>
          <h3 className='mb-3 text-body-sm font-bold text-ink'>ລາຍປີ</h3>
          <div className='flex flex-wrap items-center gap-3'>
            <Button
              size='lg'
              variant={yearActive ? 'primary' : 'secondary'}
              aria-pressed={yearActive}
              onClick={() => setPeriod('year')}
            >
              ເລືອກປີ
            </Button>
            <div className='w-40'>
              <Select
                id='history-filter-year'
                aria-label='ເລືອກປີ'
                value={year}
                onChange={(e) => {
                  setYear(e.target.value);
                  setPeriod('year');
                }}
              >
                {yearOptions.map((optionYear) => (
                  <option key={optionYear} value={optionYear}>
                    ປີ {optionYear}
                  </option>
                ))}
              </Select>
            </div>
          </div>
          {yearActive && (
            <p className='mt-2 text-caption text-ink-muted'>ກຳລັງສະແດງປະຫວັດຂອງປີ {year}</p>
          )}
        </div>
      </div>
    </Modal>
  );
}
