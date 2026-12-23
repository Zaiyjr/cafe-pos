import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requirePermission, PERMISSIONS, tenantErrorResponse } from '@/lib/tenant';
import {
  addDays,
  laoDate,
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
  startOfLaoYearOffset,
  zonedParts,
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
    const selectedFrom = searchParams.get('selectedFrom');
    const selectedTo = searchParams.get('selectedTo');
    const historyPageParam = Number.parseInt(searchParams.get('historyPage') ?? '1', 10);
    const historyPage = Number.isFinite(historyPageParam) && historyPageParam > 0 ? historyPageParam : 1;
    const selectedYearParam = searchParams.get('selectedYear');
    const selectedYear =
      selectedYearParam && /^\d{4}$/.test(selectedYearParam) && Number(selectedYearParam) >= 2000 && Number(selectedYearParam) <= 2100
        ? Number(selectedYearParam)
        : null;
    const historyYearParam = searchParams.get('historyYear');
    const historyYear =
      historyYearParam && /^\d{4}$/.test(historyYearParam) && Number(historyYearParam) >= 2000 && Number(historyYearParam) <= 2100
        ? Number(historyYearParam)
        : null;

    const now = new Date();
    const completedOnly = { tenantId, status: 'COMPLETED' as const };

    // [1]. Summary cards — ນັບສະເພາະບິນ COMPLETED ດ້ວຍຍອດສຸດທ້າຍ (finalAmount)
    // ພ້ອມຍອດຊ່ວງກ່ອນທີ່ສອດຄ້ອງກັນ (ມື້ວານ/ອາທິດກ່ອນ/ເດືອນກ່ອນ/ປີກ່ອນ) ສຳລັບ % ປຽບທຽບ
    const dayStart = startOfLaoDay(now);
    const weekStart = startOfLaoWeek(now);
    const monthStart = startOfLaoMonth(now);
    const yearStart = startOfLaoYear(now);
    const yearlySummaryStart =
      period === 'yearly' && selectedYear !== null ? laoDate(selectedYear, 0, 1) : yearStart;
    const previousYearlySummaryStart =
      period === 'yearly' && selectedYear !== null ? laoDate(selectedYear - 1, 0, 1) : startOfLaoYearOffset(now, -1);
    const [daily, weekly, monthly, yearly, previousDaily, previousWeekly, previousMonthly, previousYearly] =
      await Promise.all([
        prisma.order.aggregate({
          _sum: { finalAmount: true },
          where: { ...completedOnly, createdAt: { gte: dayStart } },
        }),
        prisma.order.aggregate({
          _sum: { finalAmount: true },
          where: { ...completedOnly, createdAt: { gte: weekStart } },
        }),
        prisma.order.aggregate({
          _sum: { finalAmount: true },
          where: { ...completedOnly, createdAt: { gte: monthStart } },
        }),
        prisma.order.aggregate({
          _sum: { finalAmount: true },
          where: {
            ...completedOnly,
            createdAt:
              period === 'yearly' && selectedYear !== null
                ? { gte: yearlySummaryStart, lt: laoDate(selectedYear + 1, 0, 1) }
                : { gte: yearlySummaryStart },
          },
        }),
        prisma.order.aggregate({
          _sum: { finalAmount: true },
          where: { ...completedOnly, createdAt: { gte: addDays(dayStart, -1), lt: dayStart } },
        }),
        prisma.order.aggregate({
          _sum: { finalAmount: true },
          where: { ...completedOnly, createdAt: { gte: addDays(weekStart, -7), lt: weekStart } },
        }),
        prisma.order.aggregate({
          _sum: { finalAmount: true },
          where: { ...completedOnly, createdAt: { gte: startOfLaoMonthOffset(now, -1), lt: monthStart } },
        }),
        prisma.order.aggregate({
          _sum: { finalAmount: true },
          where: { ...completedOnly, createdAt: { gte: previousYearlySummaryStart, lt: yearlySummaryStart } },
        }),
      ]);

    // [2]. ໄລຍະຂອງກາຟຕາມ period — ໃຊ້ຮ່ວມກັບ orderCount/averageTicket/paymentBreakdown
    // ພ້ອມໄລຍະກ່ອນໜ້າທີ່ສອດຄ້ອງກັນ ສຳລັບປຽບທຽບຈຳນວນບິນ/ຍອດສະເລ່ຍ
    let rangeStart: Date;
    let rangeEnd: Date;
    let previousRangeStart: Date;
    let previousRangeEnd: Date;
    if (period === 'daily') {
      rangeStart = dayStart;
      rangeEnd = addDays(dayStart, 1);
      previousRangeStart = addDays(dayStart, -1);
      previousRangeEnd = dayStart;
    } else if (period === 'yearly') {
      if (selectedYear !== null) {
        rangeStart = laoDate(selectedYear, 0, 1);
        rangeEnd = laoDate(selectedYear + 1, 0, 1);
        previousRangeStart = laoDate(selectedYear - 1, 0, 1);
        previousRangeEnd = rangeStart;
      } else {
        rangeStart = startOfLaoYear(now);
        rangeEnd = endOfLaoYearExclusive(now);
        previousRangeStart = startOfLaoYearOffset(now, -1);
        previousRangeEnd = rangeStart;
      }
    } else if (period === 'monthly') {
      rangeStart = startOfLaoMonth(now);
      rangeEnd = startOfLaoMonthOffset(now, 1);
      previousRangeStart = startOfLaoMonthOffset(now, -1);
      previousRangeEnd = rangeStart;
    } else {
      rangeStart = startOfLaoWeek(now);
      rangeEnd = addDays(rangeStart, 7);
      previousRangeStart = addDays(rangeStart, -7);
      previousRangeEnd = rangeStart;
    }

    const completedInRange = {
      ...completedOnly,
      createdAt: { gte: rangeStart, lt: rangeEnd },
    };

    const [periodAgg, previousPeriodAgg, cancelledCount, previousCancelledCount, paymentGroups, ordersInRange] = await Promise.all([
      prisma.order.aggregate({
        _sum: { finalAmount: true },
        _count: { _all: true },
        where: completedInRange,
      }),
      prisma.order.aggregate({
        _sum: { finalAmount: true },
        _count: { _all: true },
        where: {
          ...completedOnly,
          createdAt: { gte: previousRangeStart, lt: previousRangeEnd },
        },
      }),
      prisma.order.count({
        where: {
          tenantId,
          status: 'CANCELLED',
          createdAt: { gte: rangeStart, lt: rangeEnd },
        },
      }),
      prisma.order.count({
        where: {
          tenantId,
          status: 'CANCELLED',
          createdAt: { gte: previousRangeStart, lt: previousRangeEnd },
        },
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

    const salesByDay = new Map<string, { sales: number; orders: number }>();
    const salesByMonth = new Map<string, { sales: number; orders: number }>();
    const salesByHour = new Map<number, { sales: number; orders: number }>();
    for (const order of ordersInRange) {
      const amount = toMoneyNumber(order.finalAmount);
      const dayKey = laoDateKey(order.createdAt);
      const dayRow = salesByDay.get(dayKey) ?? { sales: 0, orders: 0 };
      dayRow.sales += amount;
      dayRow.orders += 1;
      salesByDay.set(dayKey, dayRow);
      const monthKey = laoMonthKey(order.createdAt);
      const monthRow = salesByMonth.get(monthKey) ?? { sales: 0, orders: 0 };
      monthRow.sales += amount;
      monthRow.orders += 1;
      salesByMonth.set(monthKey, monthRow);
      const hour = zonedParts(order.createdAt).hour;
      const hourRow = salesByHour.get(hour) ?? { sales: 0, orders: 0 };
      hourRow.sales += amount;
      hourRow.orders += 1;
      salesByHour.set(hour, hourRow);
    }

    let history: { date: string; sales: number; orders: number }[];
    if (period === 'daily') {
      history = Array.from({ length: 24 }, (_, hour) => {
        const row = salesByHour.get(hour);
        return {
          date: `${String(hour).padStart(2, '0')}:00`,
          sales: roundMoney(row?.sales ?? 0),
          orders: row?.orders ?? 0,
        };
      });
    } else if (period === 'yearly') {
      history = Array.from({ length: 12 }, (_, index) => {
        const monthStart = startOfLaoMonthOffset(rangeStart, index);
        const row = salesByMonth.get(laoMonthKey(monthStart));
        return {
          date: laoMonths[index],
          sales: roundMoney(row?.sales ?? 0),
          orders: row?.orders ?? 0,
        };
      });
    } else {
      const days: Date[] = [];
      for (let cursor = rangeStart; cursor < rangeEnd; cursor = addDays(cursor, 1)) {
        days.push(cursor);
      }
      const isMonthlyView = period === 'monthly';
      history = days.map((day) => {
        const row = salesByDay.get(laoDateKey(day));
        return {
          date: isMonthlyView ? String(laoDayOfMonth(day)) : laoDays[laoWeekday(day)],
          sales: roundMoney(row?.sales ?? 0),
          orders: row?.orders ?? 0,
        };
      });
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
    // ຮອງຮັບ preset ອະດີດ (ມື້ວານ/ອາທິດກ່ອນ/ເດືອນກ່ອນ) ແລະ ຊ່ວງ custom_range (selectedFrom..selectedTo)
    const HISTORY_PAGE_SIZE = 20;
    let historyStart = dayStart;
    let historyEnd = addDays(dayStart, 1);

    if (historyPeriod === 'weekly') {
      historyStart = weekStart;
      historyEnd = addDays(weekStart, 7);
    } else if (historyPeriod === 'monthly') {
      historyStart = monthStart;
      historyEnd = startOfLaoMonthOffset(now, 1);
    } else if (historyPeriod === 'yesterday') {
      historyStart = addDays(dayStart, -1);
      historyEnd = dayStart;
    } else if (historyPeriod === 'last_week') {
      historyStart = addDays(weekStart, -7);
      historyEnd = weekStart;
    } else if (historyPeriod === 'last_month') {
      historyStart = startOfLaoMonthOffset(now, -1);
      historyEnd = monthStart;
    } else if (historyPeriod === 'last_12_months') {
      historyStart = startOfLaoMonthOffset(now, -11);
      historyEnd = startOfLaoMonthOffset(now, 1);
    } else if (historyPeriod === 'year') {
      if (historyYear !== null) {
        historyStart = laoDate(historyYear, 0, 1);
        historyEnd = laoDate(historyYear + 1, 0, 1);
      } else {
        historyStart = yearStart;
        historyEnd = startOfLaoYearOffset(now, 1);
      }
    } else if (historyPeriod === 'last_year') {
      historyStart = startOfLaoYearOffset(now, -1);
      historyEnd = yearStart;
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
    } else if (historyPeriod === 'custom_range') {
      const fromStart = selectedFrom ? startOfLaoDateKey(selectedFrom) : null;
      const toStart = selectedTo ? startOfLaoDateKey(selectedTo) : null;
      if (fromStart && toStart && fromStart <= toStart) {
        historyStart = fromStart;
        historyEnd = addDays(toStart, 1);
        // ຈຳກັດຊ່ວງສູງສຸດ 366 ວັນ — ກັນການສະແກນປະຫວັດທີ່ໃຫຍ່ເກີນ
        const maxEnd = addDays(fromStart, 366);
        if (historyEnd > maxEnd) {
          historyEnd = maxEnd;
        }
      }
    }

    const historyWhere = { tenantId, createdAt: { gte: historyStart, lt: historyEnd } };
    const [recentOrders, historyTotal] = await Promise.all([
      prisma.order.findMany({
        where: historyWhere,
        orderBy: { createdAt: 'desc' },
        skip: (historyPage - 1) * HISTORY_PAGE_SIZE,
        take: HISTORY_PAGE_SIZE,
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
      }),
      prisma.order.count({ where: historyWhere }),
    ]);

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
    const [periodExpenseAgg, dailyExpenseAgg] = await Promise.all([
      prisma.expense.aggregate({
        _sum: { amount: true },
        where: { tenantId, expenseDate: { gte: rangeStart, lt: rangeEnd } },
      }),
      prisma.expense.aggregate({
        _sum: { amount: true },
        where: { tenantId, expenseDate: { gte: dayStart, lt: addDays(dayStart, 1) } },
      }),
    ]);

    const totalInRange = toMoneyNumber(periodAgg._sum.finalAmount);
    const periodExpenses = roundMoney(toMoneyNumber(periodExpenseAgg._sum.amount));
    const periodNetProfit = roundMoney(totalInRange - periodExpenses);
    const dailyRevenue = roundMoney(toMoneyNumber(daily._sum.finalAmount));
    const dailyExpenses = roundMoney(toMoneyNumber(dailyExpenseAgg._sum.amount));
    const dailyNetProfit = roundMoney(dailyRevenue - dailyExpenses);

    const previousOrderCount = previousPeriodAgg._count._all;
    const previousTotalInRange = toMoneyNumber(previousPeriodAgg._sum.finalAmount);

    // ແປງໄລຍະ [start, end) ເປັນວັນທີ YYYY-MM-DD (ລາວ) — ລິ້ງໄປໜ້າບິນໃຊ້ from/to ໄດ້ເລີຍ
    const toDateRange = (start: Date, endExclusive: Date) => ({
      from: laoDateKey(start),
      to: laoDateKey(addDays(endExclusive, -1)),
    });

    return NextResponse.json({
      summary: {
        daily: dailyRevenue,
        weekly: roundMoney(toMoneyNumber(weekly._sum.finalAmount)),
        monthly: roundMoney(toMoneyNumber(monthly._sum.finalAmount)),
        yearly: roundMoney(toMoneyNumber(yearly._sum.finalAmount)),
        orderCount,
        averageTicket: orderCount > 0 ? roundMoney(totalInRange / orderCount) : 0,
        cancelledCount,
        periodExpenses,
        periodNetProfit,
        dailyExpenses,
        dailyNetProfit,
      },
      previous: {
        daily: roundMoney(toMoneyNumber(previousDaily._sum.finalAmount)),
        weekly: roundMoney(toMoneyNumber(previousWeekly._sum.finalAmount)),
        monthly: roundMoney(toMoneyNumber(previousMonthly._sum.finalAmount)),
        yearly: roundMoney(toMoneyNumber(previousYearly._sum.finalAmount)),
        orderCount: previousOrderCount,
        averageTicket:
          previousOrderCount > 0 ? roundMoney(previousTotalInRange / previousOrderCount) : 0,
        cancelledCount: previousCancelledCount,
      },
      ranges: {
        daily: toDateRange(dayStart, addDays(dayStart, 1)),
        weekly: toDateRange(weekStart, addDays(weekStart, 7)),
        monthly: toDateRange(monthStart, startOfLaoMonthOffset(now, 1)),
        yearly: toDateRange(
          period === 'yearly' ? rangeStart : yearStart,
          period === 'yearly' ? rangeEnd : endOfLaoYearExclusive(now),
        ),
      },
      range: toDateRange(rangeStart, rangeEnd),
      previousRange: toDateRange(previousRangeStart, previousRangeEnd),
      historyRange: toDateRange(historyStart, historyEnd),
      paymentBreakdown,
      history,
      topProducts,
      recentOrders: formattedRecentOrders,
      historyMeta: {
        page: historyPage,
        pageSize: HISTORY_PAGE_SIZE,
        total: historyTotal,
        totalPages: Math.max(1, Math.ceil(historyTotal / HISTORY_PAGE_SIZE)),
      },
    });
  } catch (error) {
    const denied = tenantErrorResponse(error);
    if (denied) return denied;
    console.error('STATS_ERROR:', error);
    return NextResponse.json({ error: 'ບໍ່ສາມາດດຶງສະຖິຕິໄດ້' }, { status: 500 });
  }
}
