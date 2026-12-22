import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import {
  requireTenantId,
  requirePermission,
  PERMISSIONS,
  tenantErrorResponse,
} from '@/lib/tenant';

/** GET /api/settings — ດຶງຂໍ້ມູນຕັ້ງຄ່າຮ້ານຂອງ tenant ປັດຈຸບັນ */
export async function GET() {
  try {
    const { tenantId } = await requireTenantId();

    const tenant = await prisma.tenant.findUnique({
      where: { id: tenantId },
      select: {
        id: true,
        name: true,
        slug: true,
        plan: true,
        phone: true,
        address: true,
        receiptFooter: true,
      },
    });

    if (!tenant) {
      return NextResponse.json({ error: 'ບໍ່ພົບຂໍ້ມູນຮ້ານ' }, { status: 404 });
    }

    return NextResponse.json(tenant, { status: 200 });
  } catch (error) {
    const denied = tenantErrorResponse(error);
    if (denied) return denied;
    console.error('GET_SETTINGS_ERROR:', error);
    return NextResponse.json({ error: 'ບໍ່ສາມາດໂຫຼດການຕັ້ງຄ່າຮ້ານໄດ້' }, { status: 500 });
  }
}

/** PATCH /api/settings — ອັບເດດຂໍ້ມູນຕັ້ງຄ່າຮ້ານ */
export async function PATCH(req: Request) {
  try {
    const { tenantId } = await requirePermission(PERMISSIONS.MANAGE_SETTINGS);

    const body = await req.json();
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    if (!name) {
      return NextResponse.json({ error: 'ກະລຸນາປ້ອນຊື່ຮ້ານ' }, { status: 400 });
    }

    const phone = typeof body.phone === 'string' && body.phone.trim() ? body.phone.trim().slice(0, 40) : null;
    const address = typeof body.address === 'string' && body.address.trim() ? body.address.trim().slice(0, 300) : null;
    const receiptFooter =
      typeof body.receiptFooter === 'string' && body.receiptFooter.trim()
        ? body.receiptFooter.trim().slice(0, 300)
        : null;

    const updated = await prisma.tenant.update({
      where: { id: tenantId },
      data: {
        name: name.slice(0, 120),
        phone,
        address,
        receiptFooter,
      },
      select: {
        id: true,
        name: true,
        slug: true,
        plan: true,
        phone: true,
        address: true,
        receiptFooter: true,
      },
    });

    return NextResponse.json(updated, { status: 200 });
  } catch (error) {
    const denied = tenantErrorResponse(error);
    if (denied) return denied;
    console.error('UPDATE_SETTINGS_ERROR:', error);
    return NextResponse.json({ error: 'ບໍ່ສາມາດບັນທຶກການຕັ້ງຄ່າຮ້ານໄດ້' }, { status: 500 });
  }
}
