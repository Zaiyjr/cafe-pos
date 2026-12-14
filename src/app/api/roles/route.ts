import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requirePermission, PERMISSIONS, tenantErrorResponse } from '@/lib/tenant';

// GET: ບົດບາດຂອງ tenant ພ້ອມຊື່ permission (ໃຊ້ໃນຟອມຜູ້ໃຊ້ — ຕ້ອງມີ MANAGE_USERS)
export async function GET() {
  try {
    const { tenantId } = await requirePermission(PERMISSIONS.MANAGE_USERS);

    const roles = await prisma.role.findMany({
      where: { tenantId },
      select: {
        id: true,
        name: true,
        description: true,
        isDefault: true,
        permissions: { select: { permission: { select: { name: true } } } },
      },
      orderBy: { name: 'asc' },
    });

    return NextResponse.json(
      roles.map((role) => ({
        id: role.id,
        name: role.name,
        description: role.description,
        isDefault: role.isDefault,
        permissions: role.permissions.map((entry) => entry.permission.name),
      })),
      { status: 200 },
    );
  } catch (error) {
    const denied = tenantErrorResponse(error);
    if (denied) return denied;
    console.error('GET_ROLES_ERROR:', error);
    return NextResponse.json({ error: 'ບໍ່ສາມາດດຶງລາຍການບົດບາດໄດ້' }, { status: 500 });
  }
}
