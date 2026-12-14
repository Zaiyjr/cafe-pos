'use client';

import { useState } from 'react';
import { usePos } from './hooks/usePos';
import { PosCart } from '@/components/posCart';
import { PosHeader } from '@/components/posHeader';
import { useSession } from 'next-auth/react';
import { Banknote, Check, Plus, QrCode, Search, X } from 'lucide-react';
import { Badge, Button, EmptyState, Input, Modal, Skeleton, SkeletonCard } from '@/components/ui';

export default function PosPage() {
  const {
    products,
    categories,
    isLoading,
    cart,
    addToCart,
    updateQuantity,
    getTotalPrice,
    isCheckoutModalOpen,
    checkoutStatus,
    paymentMethod,
    setPaymentMethod,
    cashReceived,
    setCashReceived,
    changeAmount,
    canConfirmPayment,
    isSubmitting,
    openCheckoutModal,
    confirmPayment,
    closeCheckoutModal
  } = usePos();

  const { data: session } = useSession();
  const canCreateOrder =
    !!session?.user?.isSuperAdmin || (session?.user?.permissions || []).includes('CREATE_ORDER');

  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('all');

  const filteredProducts = selectedCategoryId === 'all'
    ? products
    : products.filter((product) => product.categoryId === selectedCategoryId);

  const quantityByProductId = new Map(cart.map((item) => [item.id, item.quantity]));
  const countByCategoryId = new Map<string, number>();
  for (const product of products) {
    countByCategoryId.set(product.categoryId, (countByCategoryId.get(product.categoryId) ?? 0) + 1);
  }
  const categoryOptions = [
    { id: 'all', name: '🌟 ທັງໝົດ', count: products.length },
    ...categories.map((cat) => ({ id: cat.id, name: cat.name, count: countByCategoryId.get(cat.id) ?? 0 })),
  ];

  if (isLoading) {
    return (
      <div className='min-h-screen bg-page p-4 md:p-6'>
        <Skeleton className='h-11 w-56' />
        <div className='mt-4 flex gap-2'>
          <Skeleton className='h-11 w-28 rounded-md' />
          <Skeleton className='h-11 w-28 rounded-md' />
          <Skeleton className='h-11 w-28 rounded-md' />
        </div>
        <div className='mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4'>
          {Array.from({ length: 8 }).map((_, index) => (
            <SkeletonCard key={index} />
          ))}
        </div>
      </div>
    );
  }

  const total = getTotalPrice();
  const receivedAmount = cashReceived.trim() === '' ? 0 : Number(cashReceived);
  const insufficientCash = paymentMethod === 'CASH' && Number.isFinite(receivedAmount) && receivedAmount < total;

  const modalTitle =
    checkoutStatus === 'success'
      ? 'ຊຳລະເງິນສຳເລັດ!'
      : checkoutStatus === 'error'
        ? 'ເກີດຂໍ້ຜິດພາດ'
        : paymentMethod === 'CASH'
          ? 'ຮັບເງິນສົດ'
          : 'ສະແກນ QR Code ເພື່ອຊຳລະເງິນ';

  return (
    <div className='relative flex flex-col overflow-x-hidden bg-page font-sans text-ink md:h-screen md:flex-row md:overflow-hidden'>
      <div className='flex h-fit w-full flex-col overflow-y-auto p-4 md:h-full md:w-2/3 md:p-6 lg:w-3/4'>
        <PosHeader />

        <div className='no-scrollbar mb-4 flex shrink-0 gap-2 overflow-x-auto pb-1'>
          {categoryOptions.map((option) => {
            const isSelected = selectedCategoryId === option.id;
            return (
              <button
                key={option.id}
                type='button'
                onClick={() => setSelectedCategoryId(option.id)}
                aria-pressed={isSelected}
                className={`inline-flex h-11 shrink-0 items-center gap-2 whitespace-nowrap rounded-md px-4 text-body-sm font-semibold transition active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus ${isSelected ? 'bg-brand text-ink-inverse shadow-card' : 'border border-line bg-surface text-ink-secondary hover:border-line-strong hover:text-ink'}`}
              >
                {option.name}
                <span className={`tabular-nums text-caption font-bold ${isSelected ? 'text-ink-inverse/80' : 'text-ink-muted'}`}>
                  {option.count}
                </span>
              </button>
            );
          })}
        </div>

        <div className='flex-1 overflow-y-auto pr-1'>
          {filteredProducts.length === 0 ? (
            <EmptyState
              icon={<Search size={26} />}
              title='ບໍ່ມີລາຍການເມນູໃນປະເພດນີ້'
              description='ລອງເລືອກປະເພດອື່ນ ຫຼື ສ້າງເມນູໃໝ່ໃນຫລັງບ້ານ'
              action={
                selectedCategoryId !== 'all' ? (
                  <Button variant='secondary' onClick={() => setSelectedCategoryId('all')}>
                    ສະແດງທັງໝົດ
                  </Button>
                ) : undefined
              }
              className='h-64'
            />
          ) : (
            <div className='grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4'>
              {filteredProducts.map((product) => {
                const inCartQuantity = quantityByProductId.get(product.id) ?? 0;
                return (
                  <button
                    key={product.id}
                    type='button'
                    onClick={() => addToCart(product)}
                    className='group flex flex-col overflow-hidden rounded-xl border border-line bg-surface text-left shadow-card transition hover:border-line-strong hover:shadow-pop focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus active:scale-[0.99]'
                  >
                    <div className='relative h-44 w-full overflow-hidden bg-surface-muted'>
                      <img
                        src={product.image || 'https://placehold.co/400x300?text=No+Image'}
                        alt={product.name}
                        className='h-full w-full object-cover object-center transition-transform duration-500 group-hover:scale-105'
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = 'https://placehold.co/400x300?text=No+Image';
                        }}
                      />
                      <Badge tone='brand' className='absolute right-2 top-2 shadow-card'>
                        {product.category?.name || 'ທົ່ວໄປ'}
                      </Badge>
                      {inCartQuantity > 0 && (
                        <Badge tone='accent' className='absolute left-2 top-2 shadow-card'>
                          ×{inCartQuantity} ໃນຕາໜ້າ
                        </Badge>
                      )}
                    </div>

                    <div className='flex flex-1 flex-col justify-between p-3.5'>
                      <div className='line-clamp-2 text-body-sm font-semibold text-ink'>{product.name}</div>
                      <div className='mt-2.5 flex items-center justify-between border-t border-line pt-2.5'>
                        <div className='text-body font-bold tabular-nums text-brand-ink'>
                          {product.price.toLocaleString()}{' '}
                          <span className='text-caption font-semibold text-ink-muted'>ກີບ</span>
                        </div>
                        <span className='inline-flex h-9 w-9 items-center justify-center rounded-pill bg-brand-subtle text-brand-ink transition group-hover:bg-brand group-hover:text-ink-inverse'>
                          <Plus size={18} />
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <PosCart
        cart={cart}
        updateQuantity={updateQuantity}
        getTotalPrice={getTotalPrice}
        onCheckout={canCreateOrder ? openCheckoutModal : undefined}
      />

      <Modal
        open={isCheckoutModalOpen}
        onClose={closeCheckoutModal}
        title={modalTitle}
        size='sm'
        footer={
          checkoutStatus === 'scanning' ? (
            <>
              <Button variant='secondary' size='lg' className='flex-1' onClick={closeCheckoutModal}>
                ຍົກເລີກ
              </Button>
              <Button
                variant='primary'
                size='lg'
                className='flex-1'
                onClick={confirmPayment}
                disabled={!canConfirmPayment}
                loading={isSubmitting}
              >
                {paymentMethod === 'CASH' ? 'ຢືນຢັນຮັບເງິນ' : 'ຢືນຢັນຮັບໂອນ'}
              </Button>
            </>
          ) : undefined
        }
      >
        {checkoutStatus === 'scanning' && (
          <div className='space-y-4'>
            <div className='grid grid-cols-2 gap-2 rounded-lg bg-surface-muted p-1'>
              <button
                type='button'
                onClick={() => setPaymentMethod('CASH')}
                aria-pressed={paymentMethod === 'CASH'}
                className={`inline-flex h-11 items-center justify-center gap-2 rounded-md text-body-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus ${paymentMethod === 'CASH' ? 'bg-surface text-brand-ink shadow-card' : 'text-ink-muted hover:text-ink'}`}
              >
                <Banknote size={18} />
                ເງິນສົດ
              </button>
              <button
                type='button'
                onClick={() => setPaymentMethod('TRANSFER')}
                aria-pressed={paymentMethod === 'TRANSFER'}
                className={`inline-flex h-11 items-center justify-center gap-2 rounded-md text-body-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus ${paymentMethod === 'TRANSFER' ? 'bg-surface text-brand-ink shadow-card' : 'text-ink-muted hover:text-ink'}`}
              >
                <QrCode size={18} />
                ໂອນ / QR
              </button>
            </div>

            <div className='rounded-lg bg-brand-subtle px-4 py-4 text-center'>
              <span className='block text-caption font-bold uppercase tracking-wide text-brand-ink'>
                ຍອດເງິນທີ່ຕ້ອງຊຳລະ
              </span>
              <span className='mt-1 block text-3xl font-bold tabular-nums text-brand-ink'>
                {total.toLocaleString()} ກີບ
              </span>
            </div>

            {paymentMethod === 'CASH' ? (
              <div className='space-y-3'>
                <Input
                  label='ຮັບເງິນສົດ (ກີບ)'
                  type='number'
                  inputMode='numeric'
                  min={0}
                  step={1000}
                  value={cashReceived}
                  onChange={(event) => setCashReceived(event.target.value)}
                  hint='ປ້ອນຍອດທີ່ຮັບຈາກລູກຄ້າ ເພື່ອຄິດເງິນທອນ'
                />
                <div className='flex items-center justify-between gap-2'>
                  <button
                    type='button'
                    onClick={() => setCashReceived(String(total))}
                    className='text-body-sm font-semibold text-brand-ink underline underline-offset-4 hover:text-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus'
                  >
                    ຮັບພໍດີ
                  </button>
                  <span className={`text-body-sm font-bold tabular-nums ${insufficientCash ? 'text-danger-ink' : 'text-success-ink'}`}>
                    {insufficientCash
                      ? `ຍັງຂາດ ${(total - receivedAmount).toLocaleString()} ກີບ`
                      : `ເງິນທອນ ${changeAmount.toLocaleString()} ກີບ`}
                  </span>
                </div>
              </div>
            ) : (
              <>
                <p className='text-center text-body-sm text-ink-muted'>
                  ກະລຸນາໃຫ້ລູກຄ້າສະແກນຄິວອານີ້ເພື່ອໂອນເງິນເຂົ້າບັນຊີຮ້ານ
                </p>
                <div className='mx-auto flex h-56 w-56 items-center justify-center rounded-xl border border-line bg-surface p-3 shadow-card'>
                  <img
                    src={`/QR.jpg?amount=${total}`}
                    alt='Payment QR Code'
                    className='h-full w-full object-contain'
                  />
                </div>
                <p className='flex items-center justify-center gap-2 text-body-sm font-semibold text-warning-ink'>
                  <span className='inline-block h-2 w-2 animate-pulse rounded-pill bg-warning' />
                  ລະບົບກຳລັງລໍຖ້າການຢືນຢັນສະແກນ...
                </p>
              </>
            )}
          </div>
        )}

        {checkoutStatus === 'success' && (
          <div className='space-y-4 text-center'>
            <div className='mx-auto inline-flex h-20 w-20 items-center justify-center rounded-pill bg-success-subtle text-success-ink'>
              <Check size={40} />
            </div>
            <p className='px-4 text-body-sm text-ink-secondary'>
              ບັນທຶກອໍເດີ້ເຂົ້າລະບົບ ແລະ ລ້າງຕະກ້າຮຽບຮ້ອຍແລ້ວ.
            </p>
            <Button variant='primary' size='lg' className='w-full' onClick={closeCheckoutModal}>
              ຮັບອໍເດີ້ຖັດໄປ
            </Button>
          </div>
        )}

        {checkoutStatus === 'error' && (
          <div className='space-y-4 text-center'>
            <div className='mx-auto inline-flex h-20 w-20 items-center justify-center rounded-pill bg-danger-subtle text-danger-ink'>
              <X size={40} />
            </div>
            <p className='text-body-sm text-ink-secondary'>
              ບໍ່ສາມາດບັນທຶກອໍເດີ້ໄດ້, ກະລຸນາກວດສອບ API ຫຼື Network ຄືນໃໝ່.
            </p>
            <div className='flex gap-2'>
              <Button variant='secondary' size='lg' className='flex-1' onClick={closeCheckoutModal}>
                ປິດໜ້າຕ່າງ
              </Button>
              <Button variant='danger' size='lg' className='flex-1' onClick={confirmPayment}>
                ລອງໃໝ່ອີກຄັ້ງ
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
