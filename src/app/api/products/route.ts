import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireTenantId, requirePermission, PERMISSIONS, categoryBelongsToTenant, forbiddenResponse } from '@/lib/tenant';
import { serializeProduct } from '@/lib/products';
import { roundMoney } from '@/lib/money';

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
  } catch (error: any) {
    if (error.message === 'UNAUTHORIZED' || error.message === 'NO_TENANT') {
      return NextResponse.json({ error: 'ບໍ່ມີສິດເຂົ້າເຖິງ' }, { status: 401 });
    }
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
    const parsedPrice = typeof price === 'number' ? price : parseFloat(price);

    if (!name || !categoryId || !Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      return NextResponse.json({ error: 'ກະລຸນາປ້ອນຂໍ້ມູນໃຫ້ຄົບຖ້ວນ' }, { status: 400 });
    }

    // ຫ້າມອ້າງ category ຂອງຮ້ານອື່ນ (cross-tenant FK injection)
    if (!(await categoryBelongsToTenant(tenantId, categoryId))) {
      return NextResponse.json({ error: 'ໝວດສິນຄ້າບໍ່ຖືກຕ້ອງ' }, { status: 400 });
    }

    const newProduct = await prisma.product.create({
      data: {
        name,
        price: roundMoney(parsedPrice),
        categoryId,
        description,
        image: image || '/images/default-coffee.png',
        tenantId
      },
    });

    return NextResponse.json(serializeProduct(newProduct), { status: 201 });
  } catch (error: any) {
    if (error.message === 'UNAUTHORIZED' || error.message === 'NO_TENANT') {
      return NextResponse.json({ error: 'ບໍ່ມີສິດເຂົ້າເຖິງ' }, { status: 401 });
    }
    if (error.message === 'FORBIDDEN') {
      return forbiddenResponse();
    }
    console.error('CREATE_PRODUCT_ERROR:', error);
    return NextResponse.json({ error: 'ບໍ່ສາມາດເພີ່ມສິນຄ້າໄດ້' }, { status: 500 });
  }
}