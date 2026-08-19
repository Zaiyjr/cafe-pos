import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireTenantId } from '@/lib/tenant';

export async function POST(req: Request) {
  try {
    const { tenantId } = await requireTenantId();

    const body = await req.json();
    const { items, totalAmount } = body;

    if (!items || items.length === 0) {
      return NextResponse.json({ error: 'ຕະກ້າສິນຄ້າຫວ່າງເປົ່າ' }, { status: 400 });
    }

    // 1. ສ້າງເລກທີໃບບິນແບບອັດຕະໂນມັດ ໂດຍມີ tenantId suffix ຫຼື prefix ເພື່ອຄວາມ unique ໃນ tenant
    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const randomNum = Math.floor(1000 + Math.random() * 9000);
    const orderNumber = `CAF-${dateStr}-${randomNum}`; // Unique constraint @@unique([orderNumber, tenantId]) handles it

    // 2. ໃຊ້ $transaction ຂອງ Prisma ເພື່ອບັນທຶກ Order ແລະ OrderItem ພ້ອມກັນ
    const newOrder = await prisma.$transaction(async (tx) => {
      const order = await tx.order.create({
        data: {
          orderNumber,
          totalAmount: totalAmount,
          finalAmount: totalAmount,
          paymentMethod: 'CASH',
          status: 'COMPLETED',
          tenantId
        },
      });

      const orderItemsData = items.map((item: any) => ({
        orderId: order.id,
        productId: item.productId,
        quantity: item.quantity,
        price: item.price,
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
    console.error('CREATE_ORDER_ERROR:', error);
    return NextResponse.json({ error: 'ບໍ່ສາມາດບັນທຶກອໍເດີ້ໄດ້' }, { status: 500 });
  }
}