'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Save, Store } from 'lucide-react';
import {
  Button,
  Card,
  CardHeader,
  CardTitle,
  Badge,
  Input,
  Textarea,
  FormField,
  SkeletonCard,
} from '@/components/ui';
import { useToastStore } from '@/store/useToastStore';

interface StoreSettings {
  id: string;
  name: string;
  slug: string;
  plan: string;
  phone: string | null;
  address: string | null;
  receiptFooter: string | null;
}

function SettingsForm({ initial }: { initial: StoreSettings }) {
  const queryClient = useQueryClient();
  const addToast = useToastStore((s) => s.push);

  const [name, setName] = useState(initial.name || '');
  const [phone, setPhone] = useState(initial.phone || '');
  const [address, setAddress] = useState(initial.address || '');
  const [receiptFooter, setReceiptFooter] = useState(initial.receiptFooter || '');

  const saveMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch('/api/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          phone,
          address,
          receiptFooter,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'ບໍ່ສາມາດບັນທຶກການຕັ້ງຄ່າໄດ້');
      return json;
    },
    onSuccess: () => {
      addToast('ບັນທຶກຂໍ້ມູນຮ້ານແລ້ວ', 'success');
      queryClient.invalidateQueries({ queryKey: ['store-settings'] });
    },
    onError: (err: Error) => addToast(err.message, 'error'),
  });

  return (
    <Card className='max-w-2xl'>
      <CardHeader className='flex flex-wrap items-center justify-between gap-2'>
        <CardTitle className='flex items-center gap-2'>
          <Store size={18} />
          ຂໍ້ມູນຮ້ານຄ້າ
        </CardTitle>
        {initial.plan && <Badge tone='accent'>{initial.plan}</Badge>}
      </CardHeader>

      <form
        className='mt-4 space-y-4'
        onSubmit={(e) => {
          e.preventDefault();
          saveMutation.mutate();
        }}
      >
        <FormField label='ຊື່ຮ້ານ' htmlFor='store-name'>
          <Input
            id='store-name'
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder='ຊື່ຮ້ານກາເຟຂອງທ່ານ'
            required
          />
        </FormField>

        <FormField label='ເບີໂທຕິດຕໍ່' htmlFor='store-phone'>
          <Input
            id='store-phone'
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder='ເຊັ່ນ: 020 5555 5555'
          />
        </FormField>

        <FormField label='ທີ່ຢູ່ຮ້ານ' htmlFor='store-address'>
          <Textarea
            id='store-address'
            rows={2}
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder='ບ້ານ, ເມືອງ, ແຂວງ'
          />
        </FormField>

        <FormField label='ຂໍ້ຄວາມທ້າຍໃບບິນ' htmlFor='store-footer'>
          <Textarea
            id='store-footer'
            rows={2}
            value={receiptFooter}
            onChange={(e) => setReceiptFooter(e.target.value)}
            placeholder='ເຊັ່ນ: ຂອບໃຈທີ່ມາອຸດໜູນ! Wi-Fi: Cafe1234'
          />
        </FormField>

        <div className='pt-2'>
          <Button type='submit' disabled={saveMutation.isPending}>
            <Save size={16} />
            {saveMutation.isPending ? 'ກຳລັງບັນທຶກ...' : 'ບັນທຶກການຕັ້ງຄ່າ'}
          </Button>
        </div>
      </form>
    </Card>
  );
}

export default function SettingsPage() {
  const { data, isLoading, isError } = useQuery<StoreSettings>({
    queryKey: ['store-settings'],
    queryFn: async () => {
      const res = await fetch('/api/settings');
      if (!res.ok) throw new Error('LOAD_SETTINGS_FAILED');
      return res.json();
    },
  });

  return (
    <div className='mx-auto w-full max-w-[1600px] space-y-6 p-4 md:space-y-8 md:p-8'>
      <div>
        <h1 className='text-heading-lg font-bold text-ink'>ຕັ້ງຄ່າຮ້ານ (Store Settings)</h1>
        <p className='mt-1 text-body-sm text-ink-muted'>
          ຂໍ້ມູນພື້ນຖານຂອງຮ້ານ ແລະ ຂໍ້ຄວາມທ້າຍໃບບິນ
        </p>
      </div>

      {isLoading ? (
        <SkeletonCard />
      ) : isError || !data ? (
        <Card>
          <p className='text-body-sm text-danger-ink'>ບໍ່ສາມາດໂຫຼດການຕັ້ງຄ່າຮ້ານໄດ້</p>
        </Card>
      ) : (
        <SettingsForm key={data.id} initial={data} />
      )}
    </div>
  );
}
