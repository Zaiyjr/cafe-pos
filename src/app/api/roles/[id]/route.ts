import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requirePermission, PERMISSIONS, tenantErrorResponse } from '@/lib/tenant';

type RoleRouteParams = { params: Promise<{ id: string }> | { id: string } };

const roleSelect = {
  id: true,
  name: true,
  description: true,
  isDefault: true,
  permissions: { select: { permission: { select: { name: true } } } },
  _count: { select: { users: true } },
} as const;

// PUT: ແກ້ໄຂຊື່ / ຄຳອະທິບາຍ / ສິດທິຂອງບົດບາດ
export async function PUT(req: Request, { params }: RoleRouteParams) {
  try {
    const { tenantId, userId } = await requirePermission(PERMISSIONS.MANAGE_USERS);

    const resolvedParams = 'then' in params ? await params : params;
    const id = resolvedParams.id;
    if (!id) {
      return NextResponse.json({ error: 'ບໍ່ພົບ ID ຂອງບົດບາດ' }, { status: 400 });
    }

    const existingRole = await prisma.role.findFirst({
      where: { id, tenantId },
      select: { id: true, name: true },
    });
    if (!existingRole) {
      return NextResponse.json({ error: 'ບໍ່ພົບບົດບາດໃນຮ້ານນີ້' }, { status: 404 });
    }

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
      where: { tenantId, id: { not: id }, name: { equals: name, mode: 'insensitive' } },
      select: { id: true },
    });
    if (duplicate) {
      return NextResponse.json({ error: 'ຊື່ບົດບາດນີ້ມີໃນຮ້ານແລ້ວ' }, { status: 400 });
    }

    // ກັນລັອກຕົນເອງ: ຫ້າມຖອນ MANAGE_USERS ອອກຈາກບົດບາດທີ່ຕົນເອງກຳລັງໃຊ້
    const caller = await prisma.user.findUnique({
      where: { id: userId },
      select: { roleId: true, isSuperAdmin: true },
    });
    if (caller && !caller.isSuperAdmin && caller.roleId === id && !permissionNames.includes(PERMISSIONS.MANAGE_USERS)) {
      return NextResponse.json(
        { error: 'ບໍ່ສາມາດຖອນສິດ MANAGE_USERS ອອກຈາກບົດບາດຂອງຕົນເອງໄດ້' },
        { status: 400 },
      );
    }

    const matchedPermissions = permissionNames.length
      ? await prisma.permission.findMany({
          where: { name: { in: permissionNames } },
          select: { id: true },
        })
      : [];

    const updatedRole = await prisma.$transaction(async (tx) => {
      await tx.rolePermission.deleteMany({ where: { roleId: id } });
      return tx.role.update({
        where: { id },
        data: {
          name,
          description,
          permissions: {
            create: matchedPermissions.map((p) => ({ permissionId: p.id })),
          },
        },
        select: roleSelect,
      });
    });

    return NextResponse.json(
      {
        id: updatedRole.id,
        name: updatedRole.name,
        description: updatedRole.description,
        isDefault: updatedRole.isDefault,
        permissions: updatedRole.permissions.map((entry) => entry.permission.name),
        userCount: updatedRole._count.users,
      },
      { status: 200 },
    );
  } catch (error) {
    const denied = tenantErrorResponse(error);
    if (denied) return denied;
    console.error('UPDATE_ROLE_ERROR:', error);
    return NextResponse.json({ error: 'ບໍ່ສາມາດແກ້ໄຂບົດບາດໄດ້' }, { status: 500 });
  }
}

// DELETE: ລຶບບົດບາດ (ຫ້າມລຶບ role default ຫຼື role ທີ່ຍັງມີຜູ້ໃຊ້ງານຢູ່)
export async function DELETE(_req: Request, { params }: RoleRouteParams) {
  try {
    const { tenantId } = await requirePermission(PERMISSIONS.MANAGE_USERS);

    const resolvedParams = 'then' in params ? await params : params;
    const id = resolvedParams.id;
    if (!id) {
      return NextResponse.json({ error: 'ບໍ່ພົບ ID ຂອງບົດບາດ' }, { status: 400 });
    }

    const existingRole = await prisma.role.findFirst({
      where: { id, tenantId },
      select: { id: true, isDefault: true, _count: { select: { users: true } } },
    });
    if (!existingRole) {
      return NextResponse.json({ error: 'ບໍ່ພົບບົດບາດໃນຮ້ານນີ້' }, { status: 404 });
    }
    if (existingRole.isDefault) {
      return NextResponse.json({ error: 'ບໍ່ສາມາດລຶບບົດບາດເລີ່ມຕົ້ນໄດ້' }, { status: 400 });
    }
    if (existingRole._count.users > 0) {
      return NextResponse.json({ error: 'ບໍ່ສາມາດລຶບບົດບາດທີ່ຍັງມີຜູ້ໃຊ້ງານຢູ່ໄດ້' }, { status: 400 });
    }

    await prisma.role.delete({ where: { id } });

    return NextResponse.json({ message: 'ລຶບບົດບາດສຳເລັດ' }, { status: 200 });
  } catch (error) {
    const denied = tenantErrorResponse(error);
    if (denied) return denied;
    console.error('DELETE_ROLE_ERROR:', error);
    return NextResponse.json({ error: 'ບໍ່ສາມາດລຶບບົດບາດໄດ້' }, { status: 500 });
  }
}
