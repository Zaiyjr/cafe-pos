import { randomInt } from 'crypto';
import { Prisma } from '@prisma/client';
import { laoDateKey } from '@/lib/dates';
import {
  toMoneyNumber,
  toNullableMoneyNumber,
  type MoneyValue,
} from '@/lib/money';

export const PAYMENT_METHODS = ['CASH', 'TRANSFER'] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const ORDER_NUMBER_ATTEMPTS = 5;

/** ຈຳນວນສູງສຸດຕໍ່ລາຍການ — ກັນຄ່າເກີນ Int4 ແລະ ບິນທີ່ບໍ່ສົມເຫດສົມຜົນ */
export const MAX_ITEM_QUANTITY = 1000;

export function isPaymentMethod(value: unknown): value is PaymentMethod {
  return typeof value === 'string' && (PAYMENT_METHODS as readonly string[]).includes(value);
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

type OrderAmountFields = {
  totalAmount: MoneyValue;
  discount: MoneyValue;
  finalAmount: MoneyValue;
  cashReceived: MoneyValue;
  changeAmount: MoneyValue;
};

/** ແປງ Decimal ຂອງບິນເປັນ number ກ່ອນສົ່ງ JSON */
export function serializeOrderAmounts<T extends OrderAmountFields>(order: T) {
  return {
    ...order,
    totalAmount: toMoneyNumber(order.totalAmount),
    discount: toMoneyNumber(order.discount),
    finalAmount: toMoneyNumber(order.finalAmount),
    cashReceived: toNullableMoneyNumber(order.cashReceived),
    changeAmount: toNullableMoneyNumber(order.changeAmount),
  };
}

type OrderListShape = OrderAmountFields & {
  items: Array<{ price: MoneyValue }>;
};

type OrderDetailShape = OrderAmountFields & {
  items: Array<{ price: MoneyValue; product: { price: MoneyValue } | null }>;
};

/** serialize ລາຍການບິນ + ລາຄາລາຍການສຳລັບ API list */
export function serializeOrderListItem<T extends OrderListShape>(order: T) {
  return {
    ...serializeOrderAmounts(order),
    items: order.items.map((item) => ({ ...item, price: toMoneyNumber(item.price) })),
  };
}

/** serialize ລາຍລະອຽດບິນ + ລາຄາລາຍການ ແລະ ລາຄາສິນຄ້າປັດຈຸບັນ */
export function serializeOrderDetail<T extends OrderDetailShape>(order: T) {
  return {
    ...serializeOrderAmounts(order),
    items: order.items.map((item) => ({
      ...item,
      price: toMoneyNumber(item.price),
      product: item.product
        ? { ...item.product, price: toMoneyNumber(item.product.price) }
        : null,
    })),
  };
}

export function isUniqueOrderNumberError(error: unknown): boolean {
  if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== 'P2002') {
    return false;
  }
  const target = error.meta?.target;
  if (Array.isArray(target)) return target.includes('orderNumber');
  return typeof target === 'string' && target.includes('orderNumber');
}
