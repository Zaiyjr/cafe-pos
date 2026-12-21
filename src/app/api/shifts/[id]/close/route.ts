import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requirePermission, PERMISSIONS, tenantErrorResponse } from '@/lib/tenant';
import { MAX_MONEY_AMOUNT, roundMoney, toMoneyNumber } from '@/lib/money';

/** POST /api/shifts/[id]/close — ປິດກະ ແລະ ຄິດໄລ່ສ່ວນຕ່າງເງິນສົດ */
export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { tenantId, userId } = await requirePermission(PERMISSIONS.MANAGE_SHIFTS);
    const { id } = await context.params;

    const body = await req.json();
    const rawActual = Number(body.actualCash);
    if (!Number.isFinite(rawActual) || rawActual < 0 || rawActual > MAX_MONEY_AMOUNT) {
      return NextResponse.json({ error: 'ກະລຸນາປ້ອນຈຳນວນເງິນທີ່ນັບໄດ້ໃຫ້ຖືກຕ້ອງ' }, { status: 400 });
    }
    const actualCash = roundMoney(rawActual);
    const note = typeof body.note === 'string' && body.note.trim() ? body.note.trim().slice(0, 300) : undefined;

    const shift = await prisma.shift.findFirst({
      where: { id, tenantId },
    });

    if (!shift) {
      return NextResponse.json({ error: 'ບໍ່ພົບຂໍ້ມູນກະ' }, { status: 404 });
    }
    if (shift.status !== 'OPEN') {
      return NextResponse.json({ error: 'ກະນີ້ຖືກປິດໄປແລ້ວ' }, { status: 409 });
    }

    const cashAgg = await prisma.order.aggregate({
      _sum: { finalAmount: true },
      where: {
        tenantId,
        shiftId: shift.id,
        status: 'COMPLETED',
        paymentMethod: 'CASH',
      },
    });

    const openingCash = toMoneyNumber(shift.openingCash);
    const cashSales = toMoneyNumber(cashAgg._sum.finalAmount);
    const expectedCash = roundMoney(openingCash + cashSales);
    const difference = roundMoney(actualCash - expectedCash);

    const updated = await prisma.shift.update({
      where: { id: shift.id },
      data: {
        status: 'CLOSED',
        expectedCash,
        actualCash,
        difference,
        closedAt: new Date(),
        closedById: userId,
        ...(note !== undefined ? { note } : {}),
      },
      include: {
        openedBy: { select: { id: true, name: true } },
        closedBy: { select: { id: true, name: true } },
      },
    });

    return NextResponse.json(
      {
        id: updated.id,
        status: updated.status,
        openingCash: toMoneyNumber(updated.openingCash),
        expectedCash: toMoneyNumber(updated.expectedCash),
        actualCash: toMoneyNumber(updated.actualCash),
        difference: toMoneyNumber(updated.difference),
        note: updated.note,
        openedAt: updated.openedAt.toISOString(),
        closedAt: updated.closedAt?.toISOString() ?? null,
        openedBy: updated.openedBy,
        closedBy: updated.closedBy,
      },
      { status: 200 },
    );
  } catch (error) {
    const denied = tenantErrorResponse(error);
    if (denied) return denied;
    console.error('CLOSE_SHIFT_ERROR:', error);
    return NextResponse.json({ error: 'ບໍ່ສາມາດປິດກະໄດ້' }, { status: 500 });
  }
}
