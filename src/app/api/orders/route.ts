import { NextResponse } from 'next/server';
import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { requirePermission, PERMISSIONS, forbiddenResponse } from '@/lib/tenant';
import { parseRangeBoundary } from '@/lib/dates';
import {
  MAX_ITEM_QUANTITY,
  ORDER_NUMBER_ATTEMPTS,
  generateOrderNumber,
  isPaymentMethod,
  isUniqueOrderNumberError,
  serializeOrderAmounts,
  serializeOrderListItem,
} from '@/lib/orders';
import { MAX_MONEY_AMOUNT, roundMoney, toMoneyNumber } from '@/lib/money';

const ORDER_STATUSES = ['PENDING', 'COMPLETED', 'CANCELLED'] as const;
type OrderStatusParam = (typeof ORDER_STATUSES)[number];

function isOrderStatus(value: string): value is OrderStatusParam {
  return (ORDER_STATUSES as readonly string[]).includes(value);
}

const orderListSelect = {
  id: true,
  orderNumber: true,
  status: true,
  paymentMethod: true,
  totalAmount: true,
  discount: true,
  finalAmount: true,
  cashReceived: true,
  changeAmount: true,
  createdAt: true,
  voidedAt: true,
  voidReason: true,
  user: { select: { id: true, name: true } },
  voidedBy: { select: { id: true, name: true } },
  items: {
    orderBy: { createdAt: 'asc' as const },
    select: {
      id: true,
      quantity: true,
      price: true,
      productName: true,
      product: { select: { id: true, name: true } },
    },
  },
} satisfies Prisma.OrderSelect;

/** GET /api/orders — ລາຍການບິນຕາມ tenant (paginated + filter) */
export async function GET(request: Request) {
  try {
    const { tenantId } = await requirePermission(PERMISSIONS.VIEW_SALES);

    const { searchParams } = new URL(request.url);
    const pageParam = Number.parseInt(searchParams.get('page') ?? '1', 10);
    const pageSizeParam = Number.parseInt(searchParams.get('pageSize') ?? '20', 10);
    const page = Number.isFinite(pageParam) && pageParam > 0 ? pageParam : 1;
    const pageSize = Number.isFinite(pageSizeParam) && pageSizeParam > 0
      ? Math.min(50, pageSizeParam)
      : 20;

    const statusParam = searchParams.get('status');
    if (statusParam && !isOrderStatus(statusParam)) {
      return NextResponse.json({ error: 'ສະຖານະບິນບໍ່ຖືກຕ້ອງ' }, { status: 400 });
    }

    const paymentParam = searchParams.get('paymentMethod');
    if (paymentParam && !isPaymentMethod(paymentParam)) {
      return NextResponse.json({ error: 'ຊ່ອງທາງຊຳລະເງິນບໍ່ຖືກຕ້ອງ' }, { status: 400 });
    }

    const where: Prisma.OrderWhereInput = { tenantId };
    if (statusParam) where.status = statusParam as OrderStatusParam;

    if (paymentParam) where.paymentMethod = paymentParam;

    const fromParam = searchParams.get('from');
    const toParam = searchParams.get('to');
    const createdAt: Prisma.DateTimeFilter = {};
    if (fromParam) {
      const from = parseRangeBoundary(fromParam, false);
      if (!from) return NextResponse.json({ error: 'ວັນທີເລີ່ມຕົ້ນບໍ່ຖືກຕ້ອງ' }, { status: 400 });
      createdAt.gte = from;
    }
    if (toParam) {
      const to = parseRangeBoundary(toParam, true);
      if (!to) return NextResponse.json({ error: 'ວັນທີສິ້ນສຸດບໍ່ຖືກຕ້ອງ' }, { status: 400 });
      createdAt.lt = to;
    }
    if (Object.keys(createdAt).length > 0) where.createdAt = createdAt;

    const q = searchParams.get('q')?.trim();
    if (q) {
      where.OR = [
        { orderNumber: { contains: q, mode: 'insensitive' } },
        { user: { name: { contains: q, mode: 'insensitive' } } },
      ];
    }

    const [orders, total] = await Promise.all([
      prisma.order.findMany({
        where,
        select: orderListSelect,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.order.count({ where }),
    ]);

    return NextResponse.json({
      data: orders.map(serializeOrderListItem),
      meta: {
        page,
        pageSize,
        total,
        totalPages: Math.ceil(total / pageSize),
      },
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : '';
    if (message === 'UNAUTHORIZED' || message === 'NO_TENANT') {
      return NextResponse.json({ error: 'ບໍ່ມີສິດເຂົ້າເຖິງ' }, { status: 401 });
    }
    if (message === 'FORBIDDEN') {
      return forbiddenResponse();
    }
    console.error('LIST_ORDERS_ERROR:', error);
    return NextResponse.json({ error: 'ບໍ່ສາມາດດຶງລາຍການບິນໄດ້' }, { status: 500 });
  }
}

interface CreateOrderItem {
  productId: string;
  quantity: number;
}

/** POST /api/orders — ສ້າງບິນ; server ຄິດໄລ່ລາຄາ ແລະ ກວດ cash/change ເອງ */
export async function POST(req: Request) {
  try {
    const ctx = await requirePermission(PERMISSIONS.CREATE_ORDER);

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: 'ຂໍ້ມູນທີ່ສົ່ງມາບໍ່ຖືກຕ້ອງ' }, { status: 400 });
    }

    const payload = (body ?? {}) as {
      items?: unknown;
      paymentMethod?: unknown;
      cashReceived?: unknown;
    };

    if (!Array.isArray(payload.items) || payload.items.length === 0) {
      return NextResponse.json({ error: 'ຕະກ້າສິນຄ້າຫວ່າງເປົ່າ' }, { status: 400 });
    }
    if (payload.items.length > 100) {
      return NextResponse.json({ error: 'ຈຳນວນລາຍການໃນຕະກ້າຫຼາຍເກີນໄປ' }, { status: 400 });
    }

    const items: CreateOrderItem[] = [];
    for (const rawItem of payload.items) {
      if (typeof rawItem !== 'object' || rawItem === null) {
        return NextResponse.json({ error: 'ຮູບແບບສິນຄ້າໃນຕະກ້າບໍ່ຖືກຕ້ອງ' }, { status: 400 });
      }
      const { productId, quantity } = rawItem as { productId?: unknown; quantity?: unknown };
      if (
        typeof productId !== 'string' ||
        productId.length === 0 ||
        typeof quantity !== 'number' ||
        !Number.isInteger(quantity) ||
        quantity <= 0
      ) {
        return NextResponse.json({ error: 'ຮູບແບບສິນຄ້າໃນຕະກ້າບໍ່ຖືກຕ້ອງ' }, { status: 400 });
      }
      if (quantity > MAX_ITEM_QUANTITY) {
        return NextResponse.json(
          { error: `ຈຳນວນສິນຄ້າຕໍ່ລາຍການຕ້ອງບໍ່ເກີນ ${MAX_ITEM_QUANTITY}` },
          { status: 400 },
        );
      }
      items.push({ productId, quantity });
    }

    const paymentMethod = payload.paymentMethod ?? 'CASH';
    if (!isPaymentMethod(paymentMethod)) {
      return NextResponse.json({ error: 'ຊ່ອງທາງຊຳລະເງິນບໍ່ຖືກຕ້ອງ' }, { status: 400 });
    }

    const cashRaw = payload.cashReceived;
    if (
      cashRaw !== undefined &&
      cashRaw !== null &&
      (typeof cashRaw !== 'number' || !Number.isFinite(cashRaw) || cashRaw < 0)
    ) {
      return NextResponse.json({ error: 'ຍອດເງິນສົດທີ່ຮັບມາບໍ່ຖືກຕ້ອງ' }, { status: 400 });
    }

    for (let attempt = 0; attempt < ORDER_NUMBER_ATTEMPTS; attempt += 1) {
      try {
        const newOrder = await prisma.$transaction(async (tx) => {
          const productIds = [...new Set(items.map((item) => item.productId))];
          const products = await tx.product.findMany({
            where: { id: { in: productIds }, tenantId: ctx.tenantId },
            select: { id: true, name: true, price: true },
          });
          if (products.length !== productIds.length) {
            throw new Error('INVALID_ORDER_ITEMS');
          }

          const productById = new Map(products.map((product) => [product.id, product]));
          const totalAmount = roundMoney(
            items.reduce(
              (sum, item) => sum + toMoneyNumber(productById.get(item.productId)!.price) * item.quantity,
              0,
            ),
          );

          if (!Number.isFinite(totalAmount) || totalAmount > MAX_MONEY_AMOUNT) {
            throw new Error('AMOUNT_OVERFLOW');
          }

          let cashReceived: number | null = null;
          let changeAmount: number | null = null;
          if (paymentMethod === 'CASH') {
            const received = typeof cashRaw === 'number' ? cashRaw : totalAmount;
            if (!Number.isFinite(received) || received > MAX_MONEY_AMOUNT) {
              throw new Error('AMOUNT_OVERFLOW');
            }
            if (received < totalAmount) {
              throw new Error('INSUFFICIENT_CASH');
            }
            cashReceived = roundMoney(received);
            changeAmount = roundMoney(received - totalAmount);
          }

          const order = await tx.order.create({
            data: {
              orderNumber: generateOrderNumber(),
              totalAmount,
              discount: 0,
              finalAmount: totalAmount,
              paymentMethod,
              cashReceived,
              changeAmount,
              status: 'COMPLETED',
              tenantId: ctx.tenantId,
              userId: ctx.userId,
            },
          });

          await tx.orderItem.createMany({
            data: items.map((item) => {
              const product = productById.get(item.productId)!;
              return {
                orderId: order.id,
                productId: item.productId,
                productName: product.name,
                quantity: item.quantity,
                price: toMoneyNumber(product.price),
              };
            }),
          });

          return order;
        });

        return NextResponse.json(
          { success: true, order: serializeOrderAmounts(newOrder) },
          { status: 201 },
        );
      } catch (error: unknown) {
        if (isUniqueOrderNumberError(error)) continue;
        throw error;
      }
    }

    console.error('CREATE_ORDER_ERROR: order number collision retries exhausted');
    return NextResponse.json({ error: 'ບໍ່ສາມາດສ້າງເລກບິນທີ່ບໍ່ຊ້ຳໄດ້' }, { status: 500 });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : '';
    if (message === 'UNAUTHORIZED' || message === 'NO_TENANT') {
      return NextResponse.json({ error: 'ບໍ່ມີສິດເຂົ້າເຖິງ' }, { status: 401 });
    }
    if (message === 'FORBIDDEN') {
      return forbiddenResponse();
    }
    if (message === 'INVALID_ORDER_ITEMS') {
      return NextResponse.json({ error: 'ມີສິນຄ້າທີ່ບໍ່ເປັນຂອງຮ້ານຫຼືບໍ່ມີຢູ່ໃນລະບົບ' }, { status: 400 });
    }
    if (message === 'INSUFFICIENT_CASH') {
      return NextResponse.json({ error: 'ເງິນສົດທີ່ຮັບມາບໍ່ພຽງພໍ' }, { status: 400 });
    }
    if (message === 'AMOUNT_OVERFLOW') {
      return NextResponse.json({ error: 'ຈຳນວນເງິນເກີນຂອບເຂດທີ່ລະບົບຮອງຮັບ' }, { status: 400 });
    }
    // ສິນຄ້າຖືກລຶບລະຫວ່າງ checkout — ໃຫ້ client ໂຫຼດຕະກ້າໃໝ່
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2003') {
      return NextResponse.json({ error: 'ສິນຄ້າໃນຕະກ້າຖືກລຶບ ກະລຸນາໂຫຼດໜ້າໃໝ່' }, { status: 409 });
    }
    console.error('CREATE_ORDER_ERROR:', error);
    return NextResponse.json({ error: 'ບໍ່ສາມາດບັນທຶກອໍເດີ້ໄດ້' }, { status: 500 });
  }
}
