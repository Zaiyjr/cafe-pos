import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requirePermission, PERMISSIONS, tenantErrorResponse } from '@/lib/tenant';

const roleSelect = {
  id: true,
  name: true,
  description: true,
  isDefault: true,
  permissions: { select: { permission: { select: { name: true } } } },
  _count: { select: { users: true } },
} as const;

function serializeRole(role: {
  id: string;
  name: string;
  description: string | null;
  isDefault: boolean;
  permissions: { permission: { name: string } }[];
  _count: { users: number };
}) {
  return {
    id: role.id,
    name: role.name,
    description: role.description,
    isDefault: role.isDefault,
    permissions: role.permissions.map((entry) => entry.permission.name),
    userCount: role._count.users,
  };
}

// GET: ບົດບາດຂອງ tenant ພ້ອມຊື່ permission (ຕ້ອງມີ MANAGE_USERS)
export async function GET() {
  try {
    const { tenantId } = await requirePermission(PERMISSIONS.MANAGE_USERS);

    const roles = await prisma.role.findMany({
      where: { tenantId },
      select: roleSelect,
      orderBy: { name: 'asc' },
    });

    return NextResponse.json(roles.map(serializeRole), { status: 200 });
  } catch (error) {
    const denied = tenantErrorResponse(error);
    if (denied) return denied;
    console.error('GET_ROLES_ERROR:', error);
    return NextResponse.json({ error: 'ບໍ່ສາມາດດຶງລາຍການບົດບາດໄດ້' }, { status: 500 });
  }
}

// POST: ສ້າງບົດບາດໃໝ່ໃນ tenant (ຕ້ອງມີ MANAGE_USERS)
export async function POST(req: Request) {
  try {
    const { tenantId } = await requirePermission(PERMISSIONS.MANAGE_USERS);

    const body = await req.json();
    const name = typeof body?.name === 'string' ? body.name.trim() : '';
    const description =
      typeof body?.description === 'string' && body.description.trim() !== ''
        ? body.description.trim()
        : null;
    const permissionNames: string[] = Array.isArray(body?.permissions)
      ? body.permissions.filter((p: unknown): p is string => typeof p === 'string')
      : [];

    if (!name) {
      return NextResponse.json({ error: 'ກະລຸນາປ້ອນຊື່ບົດບາດ' }, { status: 400 });
    }

    const duplicate = await prisma.role.findFirst({
      where: { tenantId, name: { equals: name, mode: 'insensitive' } },
      select: { id: true },
    });
    if (duplicate) {
      return NextResponse.json({ error: 'ຊື່ບົດບາດນີ້ມີໃນຮ້ານແລ້ວ' }, { status: 400 });
    }

    const matchedPermissions = permissionNames.length
      ? await prisma.permission.findMany({
          where: { name: { in: permissionNames } },
          select: { id: true },
        })
      : [];

    const role = await prisma.role.create({
      data: {
        name,
        description,
        tenantId,
        permissions: {
          create: matchedPermissions.map((p) => ({ permissionId: p.id })),
        },
      },
      select: roleSelect,
    });

    return NextResponse.json(serializeRole(role), { status: 201 });
  } catch (error) {
    const denied = tenantErrorResponse(error);
    if (denied) return denied;
    console.error('CREATE_ROLE_ERROR:', error);
    return NextResponse.json({ error: 'ບໍ່ສາມາດສ້າງບົດບາດໄດ້' }, { status: 500 });
  }
}
