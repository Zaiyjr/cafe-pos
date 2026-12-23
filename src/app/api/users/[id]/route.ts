import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/prisma';
import { forbiddenResponse, requirePermission, PERMISSIONS, roleBelongsToTenant, tenantErrorResponse } from '@/lib/tenant';
import { serializeTenantUser, tenantUserSelect } from '@/lib/users';

type UserRouteParams = { params: Promise<{ id: string }> | { id: string } };

// PUT: ແກ້ໄຂຊື່ / ບົດບາດ / ຕັ້ງລະຫັດຜ່ານໃໝ່ (password ຫວ່າງ = ບໍ່ປ່ຽນ)
export async function PUT(req: Request, { params }: UserRouteParams) {
  try {
    const { tenantId, userId } = await requirePermission(PERMISSIONS.MANAGE_USERS);

    const resolvedParams = 'then' in params ? await params : params;
    const id = resolvedParams.id;
    if (!id) {
      return NextResponse.json({ error: 'ບໍ່ພົບ ID ຂອງຜູ້ໃຊ້' }, { status: 400 });
    }

    const existingUser = await prisma.user.findFirst({
      where: { id, tenantId },
      select: { id: true, roleId: true, isSuperAdmin: true },
    });
    if (!existingUser) {
      return NextResponse.json({ error: 'ບໍ່ພົບຜູ້ໃຊ້ໃນຮ້ານນີ້' }, { status: 404 });
    }
    if (existingUser.isSuperAdmin) {
      return forbiddenResponse();
    }

    const body = await req.json();
    const data: { name?: string; roleId?: string | null; password?: string } = {};

    if (body?.name !== undefined) {
      const name = typeof body.name === 'string' ? body.name.trim() : '';
      if (!name) {
        return NextResponse.json({ error: 'ຊື່ຜູ້ໃຊ້ບໍ່ຖືກຕ້ອງ' }, { status: 400 });
      }
      data.name = name;
    }

    if (body?.roleId !== undefined) {
      const roleId = body.roleId;
      if (roleId !== null && (typeof roleId !== 'string' || !(await roleBelongsToTenant(tenantId, roleId)))) {
        return NextResponse.json({ error: 'ບົດບາດບໍ່ຖືກຕ້ອງຂອງຮ້ານນີ້' }, { status: 400 });
      }
      // ກັນລັອກຕົນເອງອອກຈາກສິດ: ຫ້າມປ່ຽນບົດບາດຂອງຕົນເອງ
      if (id === userId && roleId !== existingUser.roleId) {
        return NextResponse.json({ error: 'ບໍ່ສາມາດປ່ຽນບົດບາດຂອງຕົນເອງໄດ້' }, { status: 400 });
      }
      data.roleId = roleId;
    }

    if (typeof body?.password === 'string' && body.password.length > 0) {
      if (body.password.length < 6) {
        return NextResponse.json({ error: 'ລະຫັດຜ່ານຕ້ອງມີຢ່າງໜ້ອຍ 6 ຕົວອັກສອນ' }, { status: 400 });
      }
      data.password = await bcrypt.hash(body.password, 10);
    }

    const updatedUser = await prisma.user.update({
      where: { id, tenantId },
      data,
      select: tenantUserSelect,
    });

    return NextResponse.json(serializeTenantUser(updatedUser), { status: 200 });
  } catch (error) {
    const denied = tenantErrorResponse(error);
    if (denied) return denied;
    console.error('UPDATE_USER_ERROR:', error);
    return NextResponse.json({ error: 'ບໍ່ສາມາດແກ້ໄຂຜູ້ໃຊ້ໄດ້' }, { status: 500 });
  }
}

// DELETE: ລົບຜູ້ໃຊ້ຂອງຮ້ານ (ຫ້າມລົບບັນຊີຕົນເອງ)
export async function DELETE(_req: Request, { params }: UserRouteParams) {
  try {
    const { tenantId, userId } = await requirePermission(PERMISSIONS.MANAGE_USERS);

    const resolvedParams = 'then' in params ? await params : params;
    const id = resolvedParams.id;
    if (!id) {
      return NextResponse.json({ error: 'ບໍ່ພົບ ID ຂອງຜູ້ໃຊ້' }, { status: 400 });
    }
    if (id === userId) {
      return NextResponse.json({ error: 'ບໍ່ສາມາດລຶບບັນຊີຂອງຕົນເອງໄດ້' }, { status: 400 });
    }

    const existingUser = await prisma.user.findFirst({
      where: { id, tenantId },
      select: { id: true, isSuperAdmin: true },
    });
    if (!existingUser) {
      return NextResponse.json({ error: 'ບໍ່ພົບຜູ້ໃຊ້ໃນຮ້ານນີ້' }, { status: 404 });
    }
    if (existingUser.isSuperAdmin) {
      return forbiddenResponse();
    }

    await prisma.user.delete({ where: { id, tenantId } });

    return NextResponse.json({ message: 'ລົບຜູ້ໃຊ້ສຳເລັດ' }, { status: 200 });
  } catch (error) {
    const denied = tenantErrorResponse(error);
    if (denied) return denied;
    console.error('DELETE_USER_ERROR:', error);
    return NextResponse.json({ error: 'ບໍ່ສາມາດລົບຜູ້ໃຊ້ໄດ້' }, { status: 500 });
  }
}
