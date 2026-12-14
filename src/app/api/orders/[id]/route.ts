import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requirePermission, PERMISSIONS, forbiddenResponse } from '@/lib/tenant';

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
      select: {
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
      },
    });

    if (!order) {
      return NextResponse.json({ error: 'ບໍ່ພົບບິນທີ່ຕ້ອງການ' }, { status: 404 });
    }

    return NextResponse.json(order);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : '';
    if (message === 'UNAUTHORIZED' || message === 'NO_TENANT') {
      return NextResponse.json({ error: 'ບໍ່ມີສິດເຂົ້າເຖິງ' }, { status: 401 });
    }
    if (message === 'FORBIDDEN') {
      return forbiddenResponse();
    }
    console.error('GET_ORDER_ERROR:', error);
    return NextResponse.json({ error: 'ບໍ່ສາມາດດຶງຂໍ້ມູນບິນໄດ້' }, { status: 500 });
  }
}
