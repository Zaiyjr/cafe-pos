import { ShoppingCart, Trash2 } from 'lucide-react';
import type { CartItem } from '@/store/useCartStore';
import { Badge, Button, EmptyState } from '@/components/ui';

export interface PosCartProps {
  cart: CartItem[];
  updateQuantity: (productId: string, quantity: number) => void;
  getTotalPrice: () => number;
  onCheckout?: () => void;
}

export function PosCart({ cart, updateQuantity, getTotalPrice, onCheckout }: PosCartProps) {
  return (
    <div className='sticky bottom-0 z-20 flex h-fit w-full flex-col border-t border-line bg-surface shadow-pop md:sticky md:top-0 md:h-full md:border-l md:border-t-0 lg:w-1/4'>
      <div className='flex items-center gap-3 border-b border-line p-5'>
        <span className='inline-flex h-10 w-10 items-center justify-center rounded-lg bg-brand-subtle text-brand-ink'>
          <ShoppingCart size={20} />
        </span>
        <h2 className='text-xl font-bold text-ink'>ກະຕ່າສິນຄ້າ</h2>
        <Badge tone='brand'>{cart.length} ລາຍການ</Badge>
      </div>

      <div className='flex-1 space-y-3 overflow-y-auto p-4'>
        {cart.length === 0 ? (
          <EmptyState
            icon={<ShoppingCart size={26} />}
            title='ຕະກ້າວ່າງເປົ່າ'
            description='ແຕະທີ່ເມນູເພື່ອເພີ່ມສິນຄ້າລົງຕະກ້າ'
            className='py-8'
          />
        ) : (
          cart.map((item) => (
            <div key={item.id} className='flex items-center gap-3 rounded-lg border border-line bg-surface-muted p-3'>
              <div className='h-14 w-14 shrink-0 overflow-hidden rounded-md border border-line bg-surface'>
                {/* eslint-disable-next-line @next/next/no-img-element -- ຮູບສິນຄ້າເປັນ URL ພາຍນອກ ບໍ່ໄດ້ຕັ້ງ remotePatterns */}
                <img
                  src={item.image || 'https://placehold.co/150?text=No+Img'}
                  alt={item.name}
                  className='h-full w-full object-cover'
                />
              </div>

              <div className='min-w-0 flex-1'>
                <div className='truncate text-body-sm font-semibold text-ink'>{item.name}</div>
                <Badge tone='brand' className='mt-1'>{item.category?.name || 'ທົ່ວໄປ'}</Badge>
                <div className='mt-1 text-body-sm font-bold tabular-nums text-brand-ink'>
                  {(item.price * item.quantity).toLocaleString()} ກີບ
                </div>
              </div>

              <div className='flex items-center gap-2'>
                <button
                  type='button'
                  onClick={() => updateQuantity(item.id, item.quantity - 1)}
                  aria-label='ลดจำนวน'
                  className='inline-flex h-10 w-10 items-center justify-center rounded-md border border-line-strong bg-surface text-lg font-bold text-ink transition hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus'
                >
                  -
                </button>
                <span className='w-7 text-center text-body font-bold tabular-nums text-ink'>{item.quantity}</span>
                <button
                  type='button'
                  onClick={() => updateQuantity(item.id, item.quantity + 1)}
                  aria-label='เพิ่มจำนวน'
                  className='inline-flex h-10 w-10 items-center justify-center rounded-md border border-line-strong bg-surface text-lg font-bold text-ink transition hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus'
                >
                  +
                </button>
              </div>

              <button
                type='button'
                onClick={() => updateQuantity(item.id, 0)}
                aria-label='ลบรายการนี้'
                className='inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md text-danger-ink transition hover:bg-danger-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus'
              >
                <Trash2 size={19} />
              </button>
            </div>
          ))
        )}
      </div>

      <div className='space-y-4 border-t border-line bg-surface-muted p-5'>
        <div className='flex items-end justify-between'>
          <span className='text-body-sm font-semibold text-ink-secondary'>ລວມທັງໝົດ:</span>
          <span className='text-2xl font-bold tabular-nums text-brand-ink'>{getTotalPrice().toLocaleString()} ກີບ</span>
        </div>
        {onCheckout ? (
          <Button variant='primary' size='pos' className='w-full' disabled={cart.length === 0} onClick={onCheckout}>
            ຊຳລະເງິນ ({cart.length} ລາຍການ)
          </Button>
        ) : (
          <p className='rounded-md bg-danger-subtle px-4 py-3 text-center text-body-sm font-semibold text-danger-ink'>
            ບໍ່ມີສິດສ້າງອໍເດີ້
          </p>
        )}
      </div>
    </div>
  );
}
