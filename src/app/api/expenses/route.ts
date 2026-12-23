import { NextResponse } from 'next/server';
import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { requirePermission, PERMISSIONS, tenantErrorResponse } from '@/lib/tenant';
import { parseRangeBoundary } from '@/lib/dates';
import { parsePositiveMoney, toMoneyNumber } from '@/lib/money';
import { isExpenseCategory, serializeExpense } from '@/lib/expenses';

/** GET /api/expenses — ລາຍການລາຍຈ່າຍຕາມ tenant + filter */
export async function GET(request: Request) {
  try {
    const { tenantId } = await requirePermission(PERMISSIONS.MANAGE_EXPENSES);

    const { searchParams } = new URL(request.url);
    const category = searchParams.get('category');
    const fromParam = searchParams.get('from');
    const toParam = searchParams.get('to');

    const where: Prisma.ExpenseWhereInput = { tenantId };
    if (category && category !== 'ALL') {
      if (!isExpenseCategory(category)) {
        return NextResponse.json({ error: 'ໝວດໝູ່ລາຍຈ່າຍບໍ່ຖືກຕ້ອງ' }, { status: 400 });
      }
      where.category = category;
    }

    const expenseDate: Prisma.DateTimeFilter = {};
    if (fromParam) {
      const from = parseRangeBoundary(fromParam, false);
      if (!from) return NextResponse.json({ error: 'ວັນທີເລີ່ມຕົ້ນບໍ່ຖືກຕ້ອງ' }, { status: 400 });
      expenseDate.gte = from;
    }
    if (toParam) {
      const to = parseRangeBoundary(toParam, true);
      if (!to) return NextResponse.json({ error: 'ວັນທີສິ້ນສຸດບໍ່ຖືກຕ້ອງ' }, { status: 400 });
      expenseDate.lt = to;
    }
    if (Object.keys(expenseDate).length > 0) {
      where.expenseDate = expenseDate;
    }

    const [expenses, agg] = await Promise.all([
      prisma.expense.findMany({
        where,
        include: { createdBy: { select: { id: true, name: true } } },
        orderBy: [{ expenseDate: 'desc' }, { createdAt: 'desc' }],
        take: 200,
      }),
      prisma.expense.aggregate({
        _sum: { amount: true },
        where,
      }),
    ]);

    return NextResponse.json(
      {
        data: expenses.map(serializeExpense),
        totalAmount: toMoneyNumber(agg._sum.amount),
      },
      { status: 200 },
    );
  } catch (error) {
    const denied = tenantErrorResponse(error);
    if (denied) return denied;
    console.error('GET_EXPENSES_ERROR:', error);
    return NextResponse.json({ error: 'ບໍ່ສາມາດໂຫຼດລາຍການລາຍຈ່າຍໄດ້' }, { status: 500 });
  }
}

/** POST /api/expenses — ບັນທຶກລາຍຈ່າຍໃໝ່ */
export async function POST(req: Request) {
  try {
    const { tenantId, userId } = await requirePermission(PERMISSIONS.MANAGE_EXPENSES);

    const body = await req.json();
    const title = typeof body.title === 'string' ? body.title.trim() : '';
    const amount = parsePositiveMoney(body.amount);
    const category = typeof body.category === 'string' && isExpenseCategory(body.category)
      ? body.category
      : 'OTHER';
    const note = typeof body.note === 'string' && body.note.trim() ? body.note.trim().slice(0, 300) : null;

    if (!title || amount === null) {
      return NextResponse.json({ error: 'ກະລຸນາປ້ອນຊື່ລາຍການ ແລະ ຈຳນວນເງິນໃຫ້ຖືກຕ້ອງ' }, { status: 400 });
    }

    let expenseDate = new Date();
    if (typeof body.expenseDate === 'string' && body.expenseDate.trim()) {
      const parsed = new Date(body.expenseDate);
      if (Number.isNaN(parsed.getTime())) {
        return NextResponse.json({ error: 'ວັນທີບໍ່ຖືກຕ້ອງ' }, { status: 400 });
      }
      expenseDate = parsed;
    }

    const created = await prisma.expense.create({
      data: {
        title: title.slice(0, 120),
        category,
        amount,
        expenseDate,
        note,
        createdById: userId,
        tenantId,
      },
      include: { createdBy: { select: { id: true, name: true } } },
    });

    return NextResponse.json(serializeExpense(created), { status: 201 });
  } catch (error) {
    const denied = tenantErrorResponse(error);
    if (denied) return denied;
    console.error('CREATE_EXPENSE_ERROR:', error);
    return NextResponse.json({ error: 'ບໍ່ສາມາດບັນທຶກລາຍຈ່າຍໄດ້' }, { status: 500 });
  }
}
