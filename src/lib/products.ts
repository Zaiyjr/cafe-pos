import type { Prisma } from '@prisma/client';
import { toMoneyNumber } from '@/lib/money';

/** ແປງ Product ຈາກ Prisma (price ເປັນ Decimal) ໃຫ້ເປັນ JSON ທີ່ client ໃຊ້ໄດ້ */
export function serializeProduct<T extends { price: Prisma.Decimal | number | string }>(product: T) {
  return { ...product, price: toMoneyNumber(product.price) };
}
