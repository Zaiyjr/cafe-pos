import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requirePermission, PERMISSIONS, forbiddenResponse } from '@/lib/tenant';

const MAX_REASON_LENGTH = 300;

/** POST /api/orders/[id]/void — ຍົກເລີກແບບ soft-void ສະເພາະບິນ COMPLETED */
export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> | { id: string } },
) {
  try {
    const ctx = await requirePermission(PERMISSIONS.VOID_ORDER);
    const resolvedParams = 'then' in params ? await params : params;
    const id = resolvedParams.id;
    if (!id) {
      return NextResponse.json({ error: 'ບໍ່ພົບ ID ຂອງບິນ' }, { status: 400 });
    }

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: 'ຂໍ້ມູນທີ່ສົ່ງມາບໍ່ຖືກຕ້ອງ' }, { status: 400 });
    }

    const reason = typeof (body as { reason?: unknown })?.reason === 'string'
      ? (body as { reason: string }).reason.trim()
      : '';
    if (reason.length < 3) {
      return NextResponse.json({ error: 'ກະລຸນາລະບຸເຫດຜົນການຍົກເລີກຢ່າງໜ້ອຍ 3 ຕົວອັກສອນ' }, { status: 400 });
    }
    if (reason.length > MAX_REASON_LENGTH) {
      return NextResponse.json({ error: `ເຫດຜົນຍາວເກີນ ${MAX_REASON_LENGTH} ຕົວອັກສອນ` }, { status: 400 });
    }

    const result = await prisma.order.updateMany({
      where: { id, tenantId: ctx.tenantId, status: 'COMPLETED' },
      data: {
        status: 'CANCELLED',
        voidedAt: new Date(),
        voidedById: ctx.userId,
        voidReason: reason,
      },
    });

    if (result.count === 0) {
      const existing = await prisma.order.findFirst({
        where: { id, tenantId: ctx.tenantId },
        select: { status: true },
      });
      if (!existing) {
        return NextResponse.json({ error: 'ບໍ່ພົບບິນທີ່ຕ້ອງການ' }, { status: 404 });
      }
      return NextResponse.json(
        { error: 'ບິນນີ້ຖືກຍົກເລີກແລ້ວ ຫຼື ບໍ່ສາມາດຍົກເລີກໄດ້' },
        { status: 409 },
      );
    }

    const order = await prisma.order.findFirst({
      where: { id, tenantId: ctx.tenantId },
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

    return NextResponse.json({ success: true, order });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : '';
    if (message === 'UNAUTHORIZED' || message === 'NO_TENANT') {
      return NextResponse.json({ error: 'ບໍ່ມີສິດເຂົ້າເຖິງ' }, { status: 401 });
    }
    if (message === 'FORBIDDEN') {
      return forbiddenResponse();
    }
    console.error('VOID_ORDER_ERROR:', error);
    return NextResponse.json({ error: 'ບໍ່ສາມາດຍົກເລີກບິນໄດ້' }, { status: 500 });
  }
}
