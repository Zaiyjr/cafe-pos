import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requirePermission, PERMISSIONS, tenantErrorResponse } from '@/lib/tenant';

// GET: ລາຍການສິດທິທັງໝົດໃນລະບົບ (ໃຊ້ໃນຟອມຈັດການບົດບາດ — ຕ້ອງມີ MANAGE_USERS)
export async function GET() {
  try {
    await requirePermission(PERMISSIONS.MANAGE_USERS);

    const permissions = await prisma.permission.findMany({
      select: { id: true, name: true, description: true },
      orderBy: { name: 'asc' },
    });

    return NextResponse.json(permissions, { status: 200 });
  } catch (error) {
    const denied = tenantErrorResponse(error);
    if (denied) return denied;
    console.error('GET_PERMISSIONS_ERROR:', error);
    return NextResponse.json({ error: 'ບໍ່ສາມາດດຶງລາຍການສິດທິໄດ້' }, { status: 500 });
  }
}
