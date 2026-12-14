import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requirePermission, PERMISSIONS, forbiddenResponse } from '@/lib/tenant';
import {
  addDays,
  endOfLaoYearExclusive,
  laoDateKey,
  laoDayOfMonth,
  laoMonthKey,
  laoMonthRange,
  laoWeekday,
  startOfLaoDateKey,
  startOfLaoDay,
  startOfLaoMonth,
  startOfLaoMonthOffset,
  startOfLaoWeek,
  startOfLaoYear,
} from '@/lib/dates';
import { resolveOrderItemName } from '@/lib/orderDisplay';
import { PAYMENT_METHODS } from '@/lib/orders';
import { roundMoney, toMoneyNumber, toNullableMoneyNumber } from '@/lib/money';

const laoDays = ['ອາທິດ', 'ຈັນ', 'ອັງຄານ', 'ພຸດ', 'ພະຫັດ', 'ສຸກ', 'ເສົາ'];
const laoMonths = [
  'ມັງກອນ', 'ກຸມພາ', 'ມີນາ', 'ເມສາ', 'ພຶດສະພາ', 'ມິຖຸນາ',
  'ກໍລະກົດ', 'ສິງຫາ', 'ກັນຍາ', 'ຕຸລາ', 'ພະຈິກ', 'ທັນວາ',
];

export async function GET(request: Request) {
  try {
    const { tenantId } = await requirePermission(PERMISSIONS.VIEW_SALES);

    const { searchParams } = new URL(request.url);
    const period = searchParams.get('period') || 'weekly';
    const historyPeriod = searchParams.get('historyPeriod') || 'daily';
    const selectedDate = searchParams.get('selectedDate');
    const selectedMonth = searchParams.get('selectedMonth');

    const now = new Date();
    const completedOnly = { tenantId, status: 'COMPLETED' as const };

    // [1]. Summary cards — ນັບສະເພາະບິນ COMPLETED ດ້ວຍຍອດສຸດທ້າຍ (finalAmount)
    const [daily, weekly, monthly, yearly] = await Promise.all([
      prisma.order.aggregate({
        _sum: { finalAmount: true },
        where: { ...completedOnly, createdAt: { gte: startOfLaoDay(now) } },
      }),
      prisma.order.aggregate({
        _sum: { finalAmount: true },
        where: { ...completedOnly, createdAt: { gte: startOfLaoWeek(now) } },
      }),
      prisma.order.aggregate({
        _sum: { finalAmount: true },
        where: { ...completedOnly, createdAt: { gte: startOfLaoMonth(now) } },
      }),
      prisma.order.aggregate({
        _sum: { finalAmount: true },
        where: { ...completedOnly, createdAt: { gte: startOfLaoYear(now) } },
      }),
    ]);

    // [2]. ໄລຍະຂອງກາຟຕາມ period — ໃຊ້ຮ່ວມກັບ orderCount/averageTicket/paymentBreakdown
    let rangeStart: Date;
    let rangeEnd: Date;
    if (period === 'yearly') {
      rangeStart = startOfLaoYear(now);
      rangeEnd = endOfLaoYearExclusive(now);
    } else if (period === 'monthly') {
      rangeStart = startOfLaoMonth(now);
      rangeEnd = startOfLaoMonthOffset(now, 1);
    } else {
      rangeStart = startOfLaoWeek(now);
      rangeEnd = addDays(rangeStart, 7);
    }

    const completedInRange = {
      ...completedOnly,
      createdAt: { gte: rangeStart, lt: rangeEnd },
    };

    const [periodAgg, paymentGroups, ordersInRange] = await Promise.all([
      prisma.order.aggregate({
        _sum: { finalAmount: true },
        _count: { _all: true },
        where: completedInRange,
      }),
      prisma.order.groupBy({
        by: ['paymentMethod'],
        _sum: { finalAmount: true },
        _count: { _all: true },
        where: completedInRange,
      }),
      prisma.order.findMany({
        where: completedInRange,
        select: { createdAt: true, finalAmount: true },
      }),
    ]);

    const paymentMethodSet = new Set<string>(PAYMENT_METHODS);
    paymentGroups.forEach((group) => paymentMethodSet.add(group.paymentMethod));
    const paymentBreakdown = Array.from(paymentMethodSet).map((method) => {
      const row = paymentGroups.find((group) => group.paymentMethod === method);
      return {
        method,
        amount: roundMoney(toMoneyNumber(row?._sum.finalAmount)),
        count: row?._count._all ?? 0,
      };
    });

    const salesByDay = new Map<string, number>();
    const salesByMonth = new Map<string, number>();
    for (const order of ordersInRange) {
      const amount = toMoneyNumber(order.finalAmount);
      const dayKey = laoDateKey(order.createdAt);
      salesByDay.set(dayKey, (salesByDay.get(dayKey) ?? 0) + amount);
      const monthKey = laoMonthKey(order.createdAt);
      salesByMonth.set(monthKey, (salesByMonth.get(monthKey) ?? 0) + amount);
    }

    let history: { date: string; sales: number }[];
    if (period === 'yearly') {
      history = Array.from({ length: 12 }, (_, index) => {
        const monthStart = startOfLaoMonthOffset(rangeStart, index);
        return {
          date: laoMonths[index],
          sales: roundMoney(salesByMonth.get(laoMonthKey(monthStart)) ?? 0),
        };
      });
    } else {
      const days: Date[] = [];
      for (let cursor = rangeStart; cursor < rangeEnd; cursor = addDays(cursor, 1)) {
        days.push(cursor);
      }
      const isMonthlyView = period === 'monthly';
      history = days.map((day) => ({
        date: isMonthlyView ? String(laoDayOfMonth(day)) : laoDays[laoWeekday(day)],
        sales: roundMoney(salesByDay.get(laoDateKey(day)) ?? 0),
      }));
    }

    // [3]. ສິນຄ້າຂາຍດີ — ສະເພາະບິນ COMPLETED ໃນຊ່ວງທີ່ເລືອກ
    const orderItems = await prisma.orderItem.findMany({
      where: { order: completedInRange },
      select: {
        quantity: true,
        price: true,
        productId: true,
        productName: true,
        product: {
          select: {
            name: true,
            category: { select: { name: true } },
          },
        },
      },
    });

    const productMap = new Map<
      string,
      { key: string; name: string; category: string; quantity: number; revenue: number }
    >();
    for (const item of orderItems) {
      // ຈັດກຸ່ມຕາມ productId ເພື່ອບໍ່ໃຫ້ການປ່ຽນຊື່ແຕກຍອດ; ສິນຄ້າທີ່ຖືກລຶບໃຊ້ snapshot ເປັນ key
      const name = item.product?.name || item.productName || 'ເມນູທົ່ວໄປ';
      const category = item.product?.category?.name ?? 'ທົ່ວໄປ';
      const key = item.productId ?? `deleted:${item.productName || name}-${category}`;
      const existing = productMap.get(key) ?? { key, name, category, quantity: 0, revenue: 0 };
      if (item.product?.name) existing.name = item.product.name;
      existing.quantity += item.quantity;
      existing.revenue += toMoneyNumber(item.price) * item.quantity;
      productMap.set(key, existing);
    }

    const topProducts = Array.from(productMap.values())
      .map((product) => ({ ...product, revenue: roundMoney(product.revenue) }))
      .sort((a, b) => b.quantity - a.quantity)
      .slice(0, 5);

    // [4]. ປະຫວັດບິນຍ້ອນຫຼັງ — ສະແດງທຸກສະຖານະ (ຍົກເລີກກໍ່ເຫັນ) ແຕ່ບໍ່ຖືກນັບໃນຍອດ
    let historyStart = startOfLaoDay(now);
    let historyEnd = addDays(historyStart, 1);

    if (historyPeriod === 'weekly') {
      historyStart = startOfLaoWeek(now);
      historyEnd = addDays(historyStart, 7);
    } else if (historyPeriod === 'monthly') {
      historyStart = startOfLaoMonth(now);
      historyEnd = startOfLaoMonthOffset(now, 1);
    } else if (historyPeriod === 'custom_date' && selectedDate) {
      const start = startOfLaoDateKey(selectedDate);
      if (start) {
        historyStart = start;
        historyEnd = addDays(start, 1);
      }
    } else if (historyPeriod === 'custom_month' && selectedMonth) {
      const range = laoMonthRange(selectedMonth);
      if (range) {
        historyStart = range.start;
        historyEnd = range.end;
      }
    }

    const recentOrders = await prisma.order.findMany({
      where: { tenantId, createdAt: { gte: historyStart, lt: historyEnd } },
      orderBy: { createdAt: 'desc' },
      take: 100,
      select: {
        id: true,
        orderNumber: true,
        status: true,
        paymentMethod: true,
        finalAmount: true,
        cashReceived: true,
        changeAmount: true,
        createdAt: true,
        voidReason: true,
        user: { select: { name: true } },
        items: {
          select: {
            quantity: true,
            price: true,
            productName: true,
            product: {
              select: {
                name: true,
                category: { select: { name: true } },
              },
            },
          },
        },
      },
    });

    const formattedRecentOrders = recentOrders.map((order) => {
      const categories = new Set(
        order.items.map((item) => item.product?.category?.name ?? 'ທົ່ວໄປ'),
      );
      return {
        id: order.id,
        orderNumber: order.orderNumber,
        status: order.status,
        paymentMethod: order.paymentMethod,
        finalAmount: roundMoney(toMoneyNumber(order.finalAmount)),
        cashReceived: toNullableMoneyNumber(order.cashReceived),
        changeAmount: toNullableMoneyNumber(order.changeAmount),
        createdAt: order.createdAt,
        voidReason: order.voidReason,
        cashierName: order.user?.name ?? null,
        category: Array.from(categories).join(', '),
        items: order.items.map((item) => ({
          productName: resolveOrderItemName(item, 'ບໍ່ມີຊື່ເມນູ'),
          quantity: item.quantity,
          price: toMoneyNumber(item.price),
        })),
      };
    });

    const orderCount = periodAgg._count._all;
    const totalInRange = toMoneyNumber(periodAgg._sum.finalAmount);

    return NextResponse.json({
      summary: {
        daily: roundMoney(toMoneyNumber(daily._sum.finalAmount)),
        weekly: roundMoney(toMoneyNumber(weekly._sum.finalAmount)),
        monthly: roundMoney(toMoneyNumber(monthly._sum.finalAmount)),
        yearly: roundMoney(toMoneyNumber(yearly._sum.finalAmount)),
        orderCount,
        averageTicket: orderCount > 0 ? roundMoney(totalInRange / orderCount) : 0,
      },
      paymentBreakdown,
      history,
      topProducts,
      recentOrders: formattedRecentOrders,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : '';
    if (message === 'UNAUTHORIZED' || message === 'NO_TENANT') {
      return NextResponse.json({ error: 'ບໍ່ມີສິດເຂົ້າເຖິງ' }, { status: 401 });
    }
    if (message === 'FORBIDDEN') {
      return forbiddenResponse();
    }
    console.error('STATS_ERROR:', error);
    return NextResponse.json({ error: 'ບໍ່ສາມາດດຶງສະຖິຕິໄດ້' }, { status: 500 });
  }
}
