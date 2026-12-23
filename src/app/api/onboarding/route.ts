import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { auth } from '@/auth';
import { slugifyStoreName } from '@/lib/tenant';

/**
 * POST /api/onboarding
 * ສ້າງ Tenant + Owner Role ໃຫ້ຜູ້ໃຊ້ Google ທີ່ຍັງບໍ່ມີຮ້ານ (ຫຼັງ adapter ສ້າງ User ແລ້ວ)
 * ຮັບສະເພາະ storeName — tenantId/userId ເອົາຈາກ session+DB ເທົ່ານັ້ນ (ບໍ່ເຊື່ອ client)
 */
export async function POST(req: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id || session.user.isSuperAdmin) {
      return NextResponse.json({ error: 'ບໍ່ມີສິດເຂົ້າເຖິງ' }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    const storeName = typeof body?.storeName === 'string' ? body.storeName.trim() : '';
    if (!storeName) {
      return NextResponse.json({ error: 'ກະລຸນາປ້ອນຊື່ຮ້ານ' }, { status: 400 });
    }

    const slug = slugifyStoreName(storeName);
    if (!slug) {
      return NextResponse.json(
        { error: 'ຊື່ຮ້ານຕ້ອງມີຕົວອັກສອນພາສາອັງກິດ ຫຼື ຕົວເລກ (a-z, 0-9)' },
        { status: 400 },
      );
    }

    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { id: true, tenantId: true },
    });
    if (!user) {
      return NextResponse.json({ error: 'ບໍ່ພົບຜູ້ໃຊ້ນີ້' }, { status: 401 });
    }
    if (user.tenantId) {
      return NextResponse.json({ error: 'ບັນຊີນີ້ມີຮ້ານແລ້ວ' }, { status: 400 });
    }

    const existingSlug = await prisma.tenant.findUnique({ where: { slug } });
    if (existingSlug) {
      return NextResponse.json({ error: 'ຊື່ຮ້ານນີ້ຖືກໃຊ້ແລ້ວ ກະລຸນາເລືອກຊື່ໃໝ່' }, { status: 400 });
    }

    const tenant = await prisma.$transaction(async (tx) => {
      const created = await tx.tenant.create({
        data: { name: storeName, slug, plan: 'FREE' },
      });

      const allPermissions = await tx.permission.findMany();
      const ownerRole = await tx.role.create({
        data: {
          name: 'Owner',
          description: 'ເຈົ້າຂອງຮ້ານ',
          isDefault: true,
          tenantId: created.id,
          permissions: {
            create: allPermissions.map((p) => ({ permission: { connect: { id: p.id } } })),
          },
        },
      });

      // bind ພຽງຕອນ User ຍັງບໍ່ມີ tenant (ກັນ submit ຊ້ອນ/race ສ້າງຮ້ານຊ້ຳ)
      const claimed = await tx.user.updateMany({
        where: { id: user.id, tenantId: null },
        data: { tenantId: created.id, roleId: ownerRole.id },
      });
      if (claimed.count !== 1) {
        throw new Error('ALREADY_ONBOARDED');
      }

      return created;
    });

    return NextResponse.json(
      { success: true, message: 'ສ້າງຮ້ານສຳເລັດ', tenantId: tenant.id, slug: tenant.slug },
      { status: 201 },
    );
  } catch (error) {
    const prismaError = error as { message?: string; code?: string };
    if (prismaError?.message === 'ALREADY_ONBOARDED') {
      return NextResponse.json({ error: 'ບັນຊີນີ້ມີຮ້ານແລ້ວ' }, { status: 400 });
    }
    if (prismaError?.code === 'P2002') {
      return NextResponse.json({ error: 'ຊື່ຮ້ານນີ້ຖືກໃຊ້ແລ້ວ ກະລຸນາເລືອກຊື່ໃໝ່' }, { status: 400 });
    }
    console.error('ONBOARDING_ERROR:', error);
    return NextResponse.json({ error: 'ບໍ່ສາມາດສ້າງຮ້ານໄດ້' }, { status: 500 });
  }
}
