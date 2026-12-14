import type { Prisma } from '@prisma/client';

/** ຄ່າເງິນທີ່ Prisma ສົ່ງກັບມາ (Decimal) ຫຼື ຄ່າຕົວເລກທຳມະດາ */
export type MoneyValue = Prisma.Decimal | number | string | null | undefined;

/** ຄ່າສູງສຸດທີ່ DECIMAL(12, 2) ຮອງຮັບໄດ້ */
export const MAX_MONEY_AMOUNT = 9_999_999_999.99;

/** ແປງ Decimal ເປັນ number ໂດຍຮັກສາ null (ເຊັ່ນ cashReceived ຂອງ TRANSFER) */
export function toNullableMoneyNumber(value: MoneyValue): number | null {
  if (value === null || value === undefined) return null;
  return typeof value === 'number' ? value : Number(value);
}

/** ແປງ Decimal ເປັນ number ສຳລັບ JSON API — null/undefined ນັບເປັນ 0 */
export function toMoneyNumber(value: MoneyValue): number {
  return toNullableMoneyNumber(value) ?? 0;
}

/** ປັດເງິນເປັນ 2 ຕຳແໜ່ງກ່ອນບັນທຶກ/ສະແດງ (ຫຼີກເວັ້ນ float rounding error ເຊັ່ນ 1.005) */
export function roundMoney(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Number(`${Math.round(Number(`${value}e2`))}e-2`);
}

/** ກວດ ແລະ ປັດຄ່າເງິນທີ່ຕ້ອງ > 0 ແລະ ບໍ່ເກີນ DECIMAL(12, 2) */
export function parsePositiveMoney(input: unknown): number | null {
  let raw: number;
  if (typeof input === 'number') {
    raw = input;
  } else if (typeof input === 'string' && input.trim() !== '') {
    raw = Number(input);
  } else {
    return null;
  }

  if (!Number.isFinite(raw)) return null;
  const rounded = roundMoney(raw);
  if (rounded <= 0 || rounded > MAX_MONEY_AMOUNT) return null;
  return rounded;
}
