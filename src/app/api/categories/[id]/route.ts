import { NextResponse } from 'next/server';
import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { requirePermission, PERMISSIONS, tenantErrorResponse } from '@/lib/tenant';

type CategoryRouteParams = { params: Promise<{ id: string }> | { id: string } };

async function resolveCategoryId(params: CategoryRouteParams['params']): Promise<string | null> {
  const resolved = 'then' in params ? await params : params;
  return resolved.id || null;
}

// PUT: ແກ້ໄຂຊື່ປະເພດສິນຄ້າ (ຕ້ອງມີ MANAGE_CATEGORIES)
export async function PUT(req: Request, { params }: CategoryRouteParams) {
  try {
    const { tenantId } = await requirePermission(PERMISSIONS.MANAGE_CATEGORIES);

    const id = await resolveCategoryId(params);
    if (!id) {
      return NextResponse.json({ error: 'ບໍ່ພົບ ID ຂອງປະເພດສິນຄ້າ' }, { status: 400 });
    }

    const existingCategory = await prisma.category.findFirst({
      where: { id, tenantId },
      select: { id: true },
    });
    if (!existingCategory) {
      return NextResponse.json({ error: 'ບໍ່ພົບປະເພດສິນຄ້າໃນຮ້ານນີ້' }, { status: 404 });
    }

    const body = await req.json();
    const name = typeof body?.name === 'string' ? body.name.trim() : '';
    if (!name) {
      return NextResponse.json({ error: 'ກະລຸນາປ້ອນຊື່ປະເພດ' }, { status: 400 });
    }

    const duplicate = await prisma.category.findFirst({
      where: { tenantId, id: { not: id }, name: { equals: name, mode: 'insensitive' } },
      select: { id: true },
    });
    if (duplicate) {
      return NextResponse.json({ error: 'ຊື່ປະເພດນີ້ມີໃນຮ້ານແລ້ວ' }, { status: 400 });
    }

    const updatedCategory = await prisma.category.update({
      where: { id, tenantId },
      data: { name },
    });

    return NextResponse.json(updatedCategory, { status: 200 });
  } catch (error) {
    const denied = tenantErrorResponse(error);
    if (denied) return denied;
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      return NextResponse.json({ error: 'ຊື່ປະເພດນີ້ມີໃນຮ້ານແລ້ວ' }, { status: 400 });
    }
    console.error('UPDATE_CATEGORY_ERROR:', error);
    return NextResponse.json({ error: 'ບໍ່ສາມາດແກ້ໄຂປະເພດສິນຄ້າໄດ້' }, { status: 500 });
  }
}

// DELETE: ລຶບປະເພດສິນຄ້າ (atomic guard ຫ້າມລຶບຖ້າຍັງມີສິນຄ້າໃຊ້ໝວດນີ້ຢູ່ — ກັນ cascade ລຶບສິນຄ້າ)
export async function DELETE(_req: Request, { params }: CategoryRouteParams) {
  try {
    const { tenantId } = await requirePermission(PERMISSIONS.MANAGE_CATEGORIES);

    const id = await resolveCategoryId(params);
    if (!id) {
      return NextResponse.json({ error: 'ບໍ່ພົບ ID ຂອງປະເພດສິນຄ້າ' }, { status: 400 });
    }

    const deleted = await prisma.category.deleteMany({
      where: { id, tenantId, products: { none: {} } },
    });

    if (deleted.count === 0) {
      const existingCategory = await prisma.category.findFirst({
        where: { id, tenantId },
        select: { id: true },
      });
      if (!existingCategory) {
        return NextResponse.json({ error: 'ບໍ່ພົບປະເພດສິນຄ້າໃນຮ້ານນີ້' }, { status: 404 });
      }
      return NextResponse.json(
        { error: 'ຍັງບໍ່ສາມາດລຶບໝວດນີ້ໄດ້ ເພາະມີສິນຄ້າຍັງໃຊ້ໝວດນີ້ຢູ່' },
        { status: 400 },
      );
    }

    return NextResponse.json({ message: 'ລົບປະເພດສິນຄ້າສຳເລັດ' }, { status: 200 });
  } catch (error) {
    const denied = tenantErrorResponse(error);
    if (denied) return denied;
    console.error('DELETE_CATEGORY_ERROR:', error);
    return NextResponse.json({ error: 'ບໍ່ສາມາດລຶບປະເພດສິນຄ້າໄດ້' }, { status: 500 });
  }
}
