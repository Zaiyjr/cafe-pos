import { randomInt } from 'crypto';
import { Prisma } from '@prisma/client';
import { laoDateKey } from '@/lib/dates';

export const PAYMENT_METHODS = ['CASH', 'TRANSFER'] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const ORDER_NUMBER_ATTEMPTS = 5;

export function isPaymentMethod(value: unknown): value is PaymentMethod {
  return typeof value === 'string' && (PAYMENT_METHODS as readonly string[]).includes(value);
}

/** ເງິນເປັນ Float ໃນ schema ປັດຈຸບັນ — ຄິດໄລ່ໃຫ້ເປັນ 2 ຕຳແໜ່ງກ່ອນບັນທຶກ */
export function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/** ເລກບິນ 6 ຫຼັກ ຕໍ່ວັນ ຕາມເວລາລາວ: CAF-YYYYMMDD-XXXXXX */
export function generateOrderNumber(date: Date = new Date()): string {
  const day = laoDateKey(date).replace(/-/g, '');
  const suffix = randomInt(0, 1_000_000).toString().padStart(6, '0');
  return `CAF-${day}-${suffix}`;
}

/** select กลางของรายละเอียดบิล — ใช้ร่วมกันระหว่าง GET detail กับ void */
export const orderDetailSelect = {
  id: true,
  orderNumber: true,
  status: true,
  paymentMethod: true,
  totalAmount: true,
  discount: true,
  finalAmount: true,
  cashReceived: true,
  changeAmount: true,
  createdAt: true,
  updatedAt: true,
  voidedAt: true,
  voidReason: true,
  user: { select: { id: true, name: true } },
  voidedBy: { select: { id: true, name: true } },
  items: {
    orderBy: { createdAt: 'asc' as const },
    select: {
      id: true,
      quantity: true,
      price: true,
      productName: true,
      createdAt: true,
      product: {
        select: {
          id: true,
          name: true,
          price: true,
          category: { select: { id: true, name: true } },
        },
      },
    },
  },
} satisfies Prisma.OrderSelect;

export function isUniqueOrderNumberError(error: unknown): boolean {
  if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== 'P2002') {
    return false;
  }
  const target = error.meta?.target;
  if (Array.isArray(target)) return target.includes('orderNumber');
  return typeof target === 'string' && target.includes('orderNumber');
}
