import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requirePermission, PERMISSIONS, tenantErrorResponse } from '@/lib/tenant';
import { orderDetailSelect, serializeOrderDetail } from '@/lib/orders';

/** GET /api/orders/[id] — ລາຍລະອຽດບິນ; ບິນຂອງ tenant ອື່ນຕອບ 404 */
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> | { id: string } },
) {
  try {
    const { tenantId } = await requirePermission(PERMISSIONS.VIEW_SALES);
    const resolvedParams = 'then' in params ? await params : params;
    const id = resolvedParams.id;
    if (!id) {
      return NextResponse.json({ error: 'ບໍ່ພົບ ID ຂອງບິນ' }, { status: 400 });
    }

    const order = await prisma.order.findFirst({
      where: { id, tenantId },
      select: orderDetailSelect,
    });

    if (!order) {
      return NextResponse.json({ error: 'ບໍ່ພົບບິນທີ່ຕ້ອງການ' }, { status: 404 });
    }

    return NextResponse.json(serializeOrderDetail(order));
  } catch (error) {
    const denied = tenantErrorResponse(error);
    if (denied) return denied;
    console.error('GET_ORDER_ERROR:', error);
    return NextResponse.json({ error: 'ບໍ່ສາມາດດຶງຂໍ້ມູນບິນໄດ້' }, { status: 500 });
  }
}
