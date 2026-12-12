import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requirePermission, PERMISSIONS, forbiddenResponse } from '@/lib/tenant';

export async function POST(req: Request) {
  try {
    const { tenantId } = await requirePermission(PERMISSIONS.CREATE_ORDER);

    const body = await req.json();
    // ຫ້າມເຊື່ອ price/totalAmount ຈາກ client — server ຈະຄິດໄລ່ຈາກ DB ເອງ
    const { items } = body as { items?: { productId: string; quantity: number }[] };

    if (!Array.isArray(items) || items.length === 0) {
      return NextResponse.json({ error: 'ຕະກ້າສິນຄ້າຫວ່າງເປົ່າ' }, { status: 400 });
    }

    const hasInvalidItem = items.some(
      (item) =>
        typeof item?.productId !== 'string' ||
        item.productId.length === 0 ||
        !Number.isInteger(item?.quantity) ||
        item.quantity <= 0,
    );
    if (hasInvalidItem) {
      return NextResponse.json({ error: 'ຮູບແບບສິນຄ້າໃນຕະກ້າບໍ່ຖືກຕ້ອງ' }, { status: 400 });
    }

    // 1. ສ້າງເລກທີໃບບິນແບບອັດຕະໂນມັດ ໂດຍມີ tenantId suffix ຫຼື prefix ເພື່ອຄວາມ unique ໃນ tenant
    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const randomNum = Math.floor(1000 + Math.random() * 9000);
    const orderNumber = `CAF-${dateStr}-${randomNum}`; // Unique constraint @@unique([orderNumber, tenantId]) handles it

    // 2. ໃຊ້ $transaction ຂອງ Prisma ເພື່ອບັນທຶກ Order ແລະ OrderItem ພ້ອມກັນ
    const newOrder = await prisma.$transaction(async (tx) => {
      // ຢັ້ງຢືນສິນຄ້າທັງໝົດວ່າເປັນຂອງ tenant ນີ້ ແລະເອົາລາຄາຈາກ DB ເທົ່ານັ້ນ
      // (ກັນ cross-tenant productId ແລະ ການປອມລາຄາ/ຍອດລວມຈາກຝັ່ງ client)
      const productIds = [...new Set(items.map((item) => item.productId))];
      const products = await tx.product.findMany({
        where: { id: { in: productIds }, tenantId },
        select: { id: true, price: true },
      });
      if (products.length !== productIds.length) {
        throw new Error('INVALID_ORDER_ITEMS');
      }
      const priceByProductId = new Map(products.map((p) => [p.id, p.price]));
      const totalAmount =
        Math.round(
          items.reduce(
            (sum, item) => sum + priceByProductId.get(item.productId)! * item.quantity,
            0,
          ) * 100,
        ) / 100;

      const order = await tx.order.create({
        data: {
          orderNumber,
          totalAmount,
          finalAmount: totalAmount,
          paymentMethod: 'CASH',
          status: 'COMPLETED',
          tenantId
        },
      });

      const orderItemsData = items.map((item) => ({
        orderId: order.id,
        productId: item.productId,
        quantity: item.quantity,
        price: priceByProductId.get(item.productId)!,
      }));

      await tx.orderItem.createMany({
        data: orderItemsData,
      });

      return order;
    });

    return NextResponse.json({ success: true, order: newOrder }, { status: 201 });
  } catch (error: any) {
    if (error.message === 'UNAUTHORIZED' || error.message === 'NO_TENANT') {
      return NextResponse.json({ error: 'ບໍ່ມີສິດເຂົ້າເຖິງ' }, { status: 401 });
    }
    if (error.message === 'FORBIDDEN') {
      return forbiddenResponse();
    }
    if (error.message === 'INVALID_ORDER_ITEMS') {
      return NextResponse.json({ error: 'ມີສິນຄ້າທີ່ບໍ່ເປັນຂອງຮ້ານຫຼືບໍ່ມີຢູ່ໃນລະບົບ' }, { status: 400 });
    }
    console.error('CREATE_ORDER_ERROR:', error);
    return NextResponse.json({ error: 'ບໍ່ສາມາດບັນທຶກອໍເດີ້ໄດ້' }, { status: 500 });
  }
}