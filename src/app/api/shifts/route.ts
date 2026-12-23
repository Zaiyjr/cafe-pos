import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import {
  requireTenantId,
  requirePermission,
  PERMISSIONS,
  tenantErrorResponse,
} from '@/lib/tenant';
import { MAX_MONEY_AMOUNT, roundMoney, toMoneyNumber, toNullableMoneyNumber } from '@/lib/money';

async function getShiftOrderSummary(tenantId: string, shiftId: string) {
  const [cashAgg, transferAgg, orderCount] = await Promise.all([
    prisma.order.aggregate({
      _sum: { finalAmount: true },
      where: { tenantId, shiftId, status: 'COMPLETED', paymentMethod: 'CASH' },
    }),
    prisma.order.aggregate({
      _sum: { finalAmount: true },
      where: { tenantId, shiftId, status: 'COMPLETED', paymentMethod: 'TRANSFER' },
    }),
    prisma.order.count({
      where: { tenantId, shiftId, status: 'COMPLETED' },
    }),
  ]);

  const cashSales = toMoneyNumber(cashAgg._sum.finalAmount);
  const transferSales = toMoneyNumber(transferAgg._sum.finalAmount);
  return {
    cashSales,
    transferSales,
    totalSales: roundMoney(cashSales + transferSales),
    orderCount,
  };
}

/** GET /api/shifts — ດຶງກະທີ່ເປີດຢູ່ (ຖ້າມີ) + ປະຫວັດກະທີ່ປິດແລ້ວ */
export async function GET() {
  try {
    const { tenantId } = await requireTenantId();

    const [activeShift, recentShifts] = await Promise.all([
      prisma.shift.findFirst({
        where: { tenantId, status: 'OPEN' },
        include: {
          openedBy: { select: { id: true, name: true } },
        },
        orderBy: { openedAt: 'desc' },
      }),
      prisma.shift.findMany({
        where: { tenantId, status: 'CLOSED' },
        include: {
          openedBy: { select: { id: true, name: true } },
          closedBy: { select: { id: true, name: true } },
          _count: { select: { orders: true } },
        },
        orderBy: { closedAt: 'desc' },
        take: 30,
      }),
    ]);

    let activeData = null;
    if (activeShift) {
      const summary = await getShiftOrderSummary(tenantId, activeShift.id);
      const openingCash = toMoneyNumber(activeShift.openingCash);
      activeData = {
        id: activeShift.id,
        status: activeShift.status,
        openingCash,
        expectedCash: roundMoney(openingCash + summary.cashSales),
        cashSales: summary.cashSales,
        transferSales: summary.transferSales,
        totalSales: summary.totalSales,
        orderCount: summary.orderCount,
        note: activeShift.note,
        openedAt: activeShift.openedAt.toISOString(),
        openedBy: activeShift.openedBy,
      };
    }

    const history = recentShifts.map((s) => ({
      id: s.id,
      status: s.status,
      openingCash: toMoneyNumber(s.openingCash),
      expectedCash: toNullableMoneyNumber(s.expectedCash),
      actualCash: toNullableMoneyNumber(s.actualCash),
      difference: toNullableMoneyNumber(s.difference),
      note: s.note,
      openedAt: s.openedAt.toISOString(),
      closedAt: s.closedAt ? s.closedAt.toISOString() : null,
      openedBy: s.openedBy,
      closedBy: s.closedBy,
      orderCount: s._count.orders,
    }));

    return NextResponse.json({ activeShift: activeData, history }, { status: 200 });
  } catch (error) {
    const denied = tenantErrorResponse(error);
    if (denied) return denied;
    console.error('GET_SHIFTS_ERROR:', error);
    return NextResponse.json({ error: 'ບໍ່ສາມາດໂຫຼດຂໍ້ມູນກະໄດ້' }, { status: 500 });
  }
}

/** POST /api/shifts — ເປີດກະໃໝ່ (1 ກະຕໍ່ຮ້ານໃນເວລາດຽວກັນ) */
export async function POST(req: Request) {
  try {
    const { tenantId, userId } = await requirePermission(PERMISSIONS.MANAGE_SHIFTS);

    const body = await req.json();
    const rawOpening = Number(body.openingCash);
    if (!Number.isFinite(rawOpening) || rawOpening < 0 || rawOpening > MAX_MONEY_AMOUNT) {
      return NextResponse.json({ error: 'ກະລຸນາປ້ອນເງິນຕັ້ງຕົ້ນໃຫ້ຖືກຕ້ອງ' }, { status: 400 });
    }
    const openingCash = roundMoney(rawOpening);
    const note = typeof body.note === 'string' && body.note.trim() ? body.note.trim().slice(0, 300) : null;

    const existingOpen = await prisma.shift.findFirst({
      where: { tenantId, status: 'OPEN' },
      select: { id: true },
    });

    if (existingOpen) {
      return NextResponse.json({ error: 'ມີກະທີ່ເປີດຢູ່ແລ້ວ ກະລຸນາປິດກະເກົ່າກ່ອນ' }, { status: 409 });
    }

    const shift = await prisma.shift.create({
      data: {
        tenantId,
        openingCash,
        note,
        openedById: userId,
        status: 'OPEN',
      },
      include: {
        openedBy: { select: { id: true, name: true } },
      },
    });

    return NextResponse.json(
      {
        id: shift.id,
        status: shift.status,
        openingCash: toMoneyNumber(shift.openingCash),
        expectedCash: toMoneyNumber(shift.openingCash),
        cashSales: 0,
        transferSales: 0,
        totalSales: 0,
        orderCount: 0,
        note: shift.note,
        openedAt: shift.openedAt.toISOString(),
        openedBy: shift.openedBy,
      },
      { status: 201 },
    );
  } catch (error) {
    const denied = tenantErrorResponse(error);
    if (denied) return denied;
    console.error('OPEN_SHIFT_ERROR:', error);
    return NextResponse.json({ error: 'ບໍ່ສາມາດເປີດກະໄດ້' }, { status: 500 });
  }
}
