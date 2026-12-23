import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireTenantId, requirePermission, PERMISSIONS, categoryBelongsToTenant, tenantErrorResponse } from '@/lib/tenant';
import { serializeProduct } from '@/lib/products';
import { parsePositiveMoney } from '@/lib/money';

export async function GET() {
  try {
    const { tenantId } = await requireTenantId();

    const products = await prisma.product.findMany({
      where: { tenantId },
      include: { category: true },
      orderBy: {
        createdAt: 'desc',
      },
    });

    return NextResponse.json(products.map(serializeProduct), { status: 200 });
  } catch (error) {
    const denied = tenantErrorResponse(error);
    if (denied) return denied;
    console.error('GET_PRODUCTS_ERROR:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

// 2. POST: ເພີ່ມສິນຄ້າໃໝ່
export async function POST(req: Request) {
  try {
    const { tenantId } = await requirePermission(PERMISSIONS.CREATE_PRODUCT);

    const body = await req.json();
    const { name, price, categoryId, description, image } = body;
    const parsedPrice = parsePositiveMoney(price);

    if (!name || !categoryId || parsedPrice === null) {
      return NextResponse.json({ error: 'ກະລຸນາປ້ອນຂໍ້ມູນໃຫ້ຄົບຖ້ວນ' }, { status: 400 });
    }

    // ຫ້າມອ້າງ category ຂອງຮ້ານອື່ນ (cross-tenant FK injection)
    if (!(await categoryBelongsToTenant(tenantId, categoryId))) {
      return NextResponse.json({ error: 'ໝວດສິນຄ້າບໍ່ຖືກຕ້ອງ' }, { status: 400 });
    }

    const newProduct = await prisma.product.create({
      data: {
        name,
        price: parsedPrice,
        categoryId,
        description,
        image: image || '/images/default-coffee.png',
        tenantId
      },
    });

    return NextResponse.json(serializeProduct(newProduct), { status: 201 });
  } catch (error) {
    const denied = tenantErrorResponse(error);
    if (denied) return denied;
    console.error('CREATE_PRODUCT_ERROR:', error);
    return NextResponse.json({ error: 'ບໍ່ສາມາດເພີ່ມສິນຄ້າໄດ້' }, { status: 500 });
  }
}