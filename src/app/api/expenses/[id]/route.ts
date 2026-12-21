import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requirePermission, PERMISSIONS, tenantErrorResponse } from '@/lib/tenant';
import { parsePositiveMoney } from '@/lib/money';
import { isExpenseCategory, serializeExpense } from '@/lib/expenses';

/** PATCH /api/expenses/[id] — ແກ້ໄຂລາຍຈ່າຍ */
export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { tenantId } = await requirePermission(PERMISSIONS.MANAGE_EXPENSES);
    const { id } = await context.params;

    const existing = await prisma.expense.findFirst({
      where: { id, tenantId },
      select: { id: true },
    });
    if (!existing) {
      return NextResponse.json({ error: 'ບໍ່ພົບລາຍການລາຍຈ່າຍ' }, { status: 404 });
    }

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

    let expenseDate: Date | undefined;
    if (typeof body.expenseDate === 'string' && body.expenseDate.trim()) {
      const parsed = new Date(body.expenseDate);
      if (Number.isNaN(parsed.getTime())) {
        return NextResponse.json({ error: 'ວັນທີບໍ່ຖືກຕ້ອງ' }, { status: 400 });
      }
      expenseDate = parsed;
    }

    const updated = await prisma.expense.update({
      where: { id },
      data: {
        title: title.slice(0, 120),
        category,
        amount,
        ...(expenseDate ? { expenseDate } : {}),
        note,
      },
      include: { createdBy: { select: { id: true, name: true } } },
    });

    return NextResponse.json(serializeExpense(updated), { status: 200 });
  } catch (error) {
    const denied = tenantErrorResponse(error);
    if (denied) return denied;
    console.error('UPDATE_EXPENSE_ERROR:', error);
    return NextResponse.json({ error: 'ບໍ່ສາມາດແກ້ໄຂລາຍຈ່າຍໄດ້' }, { status: 500 });
  }
}

/** DELETE /api/expenses/[id] — ລຶບລາຍຈ່າຍ */
export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { tenantId } = await requirePermission(PERMISSIONS.MANAGE_EXPENSES);
    const { id } = await context.params;

    const deleted = await prisma.expense.deleteMany({
      where: { id, tenantId },
    });

    if (deleted.count === 0) {
      return NextResponse.json({ error: 'ບໍ່ພົບລາຍການລາຍຈ່າຍ' }, { status: 404 });
    }

    return NextResponse.json({ ok: true }, { status: 200 });
  } catch (error) {
    const denied = tenantErrorResponse(error);
    if (denied) return denied;
    console.error('DELETE_EXPENSE_ERROR:', error);
    return NextResponse.json({ error: 'ບໍ່ສາມາດລຶບລາຍຈ່າຍໄດ້' }, { status: 500 });
  }
}
