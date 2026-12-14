import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requirePermission, PERMISSIONS, categoryBelongsToTenant, forbiddenResponse } from '@/lib/tenant';
import { serializeProduct } from '@/lib/products';
import { roundMoney } from '@/lib/money';

// 1. PUT: ແກ້ໄຂຂໍ້ມູນສິນຄ້າ
export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> | { id: string } }) {
  try {
    const { tenantId } = await requirePermission(PERMISSIONS.EDIT_PRODUCT);

    const resolvedParams = 'then' in params ? await params : params;
    const id = resolvedParams.id;

    if (!id) {
      return NextResponse.json({ error: 'ບໍ່ພົບ ID ຂອງສິນຄ້າ' }, { status: 400 });
    }

    const body = await req.json();
    const { name, price, categoryId, description, image } = body;
    const parsedPrice = typeof price === 'number' ? price : parseFloat(price);
    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      return NextResponse.json({ error: 'ລາຄາສິນຄ້າບໍ່ຖືກຕ້ອງ' }, { status: 400 });
    }

    // ຖ້າມີການປ່ຽນ category ຕ້ອງຢັ້ງຢືນວ່າເປັນໝວດຂອງຮ້ານນີ້ເທົ່ານັ້ນ
    // (ສະເພາະແຖວສິນຄ້າຢ່າງດຽວບໍ່ພຽງພໍ ດຽວຈະແນບໄປຫາ category ຮ້ານອື່ນໄດ້)
    if (categoryId !== undefined && !(await categoryBelongsToTenant(tenantId, categoryId))) {
      return NextResponse.json({ error: 'ໝວດສິນຄ້າບໍ່ຖືກຕ້ອງ' }, { status: 400 });
    }

    const updatedProduct = await prisma.product.update({
      where: { id, tenantId }, // ບັງຄັບ tenantId ເພື່ອປ້ອງກັນການແກ້ໄຂຂອງຮ້ານອື່ນ
      data: {
        name,
        price: roundMoney(parsedPrice),
        categoryId,
        description,
        image,
      },
    });

    return NextResponse.json(serializeProduct(updatedProduct), { status: 200 });
  } catch (error: any) {
    if (error.message === 'UNAUTHORIZED' || error.message === 'NO_TENANT') {
      return NextResponse.json({ error: 'ບໍ່ມີສິດເຂົ້າເຖິງ' }, { status: 401 });
    }
    if (error.message === 'FORBIDDEN') {
      return forbiddenResponse();
    }
    console.error('❌ UPDATE_PRODUCT_ERROR:', error);
    return NextResponse.json({ error: 'ບໍ່ສາມາດແກ້ໄຂຂໍ້ມູນສິນຄ້າໄດ້' }, { status: 500 });
  }
}

// 2. DELETE: ລົບສິນຄ້າ
export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> | { id: string } }) {
  try {
    const { tenantId } = await requirePermission(PERMISSIONS.DELETE_PRODUCT);

    const resolvedParams = 'then' in params ? await params : params;
    const id = resolvedParams.id;

    if (!id) {
      return NextResponse.json({ error: 'ບໍ່ພົບ ID ຂອງສິນຄ້າ' }, { status: 400 });
    }

    await prisma.$transaction(async (tx) => {
      const product = await tx.product.findFirst({
        where: { id, tenantId }, // ບັງຄັບ tenantId ເພື່ອປ້ອງກັນການລົບຂອງຮ້ານອື່ນ
        select: { name: true },
      });
      if (!product) {
        throw new Error('PRODUCT_NOT_FOUND');
      }

      // ບິນທີ່ສ້າງລະຫວ່າງ rollout ອາດມີ snapshot ຫວ່າງ — ເຕີມຊື່ກ່ອນລຶບ
      await tx.orderItem.updateMany({
        where: { productId: id, productName: '' },
        data: { productName: product.name },
      });

      await tx.product.delete({ where: { id } });
    });

    return NextResponse.json({ message: 'ລົບສິນຄ້າສຳເລັດ' }, { status: 200 });
  } catch (error: any) {
    if (error.message === 'UNAUTHORIZED' || error.message === 'NO_TENANT') {
      return NextResponse.json({ error: 'ບໍ່ມີສິດເຂົ້າເຖິງ' }, { status: 401 });
    }
    if (error.message === 'FORBIDDEN') {
      return forbiddenResponse();
    }
    if (error.message === 'PRODUCT_NOT_FOUND') {
      return NextResponse.json({ error: 'ບໍ່ພົບສິນຄ້າ' }, { status: 404 });
    }
    console.error('❌ DELETE_PRODUCT_ERROR:', error);
    return NextResponse.json({ error: 'ບໍ່ສາມາດລົບສິນຄ້າໄດ້' }, { status: 500 });
  }
}