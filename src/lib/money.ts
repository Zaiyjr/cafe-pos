import type { Prisma } from '@prisma/client';

/** ຄ່າເງິນທີ່ Prisma ສົ່ງກັບມາ (Decimal) ຫຼື ຄ່າຕົວເລກທຳມະດາ */
export type MoneyValue = Prisma.Decimal | number | string | null | undefined;

/** ແປງ Decimal ເປັນ number ສຳລັບ JSON API — null/undefined ນັບເປັນ 0 */
export function toMoneyNumber(value: MoneyValue): number {
  if (value === null || value === undefined) return 0;
  return typeof value === 'number' ? value : Number(value);
}

/** ແປງ Decimal ເປັນ number ໂດຍຮັກສາ null (ເຊັ່ນ cashReceived ຂອງ TRANSFER) */
export function toNullableMoneyNumber(value: MoneyValue): number | null {
  if (value === null || value === undefined) return null;
  return typeof value === 'number' ? value : Number(value);
}

/** ປັດເງິນເປັນ 2 ຕຳແໜ່ງກ່ອນບັນທຶກ/ສະແດງ */
export function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}
