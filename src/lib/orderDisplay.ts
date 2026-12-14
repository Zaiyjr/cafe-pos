import type { BadgeTone } from '@/components/ui';
import type { OrderStatus } from '@/lib/api';

/** ป้ายสถานะบิลที่ใช้ร่วมกันทุกหน้า (orders list/detail + dashboard) */
export const ORDER_STATUS_META: Record<OrderStatus, { label: string; tone: BadgeTone }> = {
  PENDING: { label: 'ລໍຖ້າ', tone: 'warning' },
  COMPLETED: { label: 'ສຳເລັດ', tone: 'success' },
  CANCELLED: { label: 'ຍົກເລີກ', tone: 'danger' },
};

/** ป้ายช่องทางชำระเงิน — ค่าเก่าที่ไม่ใช่ TRANSFER ถือเป็นเงินสด */
export function paymentMethodBadge(method: string): { label: string; tone: BadgeTone } {
  return method === 'TRANSFER'
    ? { label: 'ໂອນ / QR', tone: 'info' }
    : { label: 'ເງິນສົດ', tone: 'neutral' };
}
