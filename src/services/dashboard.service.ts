import { eachDayOfInterval, endOfDay, endOfMonth, format, startOfDay, startOfMonth, subDays } from "date-fns";
import { id as idLocale } from "date-fns/locale";
import Decimal from "decimal.js";
import { prisma } from "@/lib/prisma";
import { serializeTransaction } from "@/services/transaction.service";
import type { TransactionDTO } from "@/types";

export interface DailyRevenuePoint {
  dateKey: string;
  label: string;
  revenue: number;
  count: number;
}

export interface DashboardMetrics {
  todayRevenue: number;
  todayCount: number;
  monthRevenue: number;
  monthCount: number;
  averageTransaction: number;
  totalCompletedTransactions: number;
  dailyChart: DailyRevenuePoint[];
  recentTransactions: TransactionDTO[];
}

export async function getDashboardMetrics(referenceDate: Date = new Date()): Promise<DashboardMetrics> {
  const todayStart = startOfDay(referenceDate);
  const todayEnd = endOfDay(referenceDate);
  const monthStart = startOfMonth(referenceDate);
  const monthEnd = endOfMonth(referenceDate);
  const chartStart = startOfDay(subDays(referenceDate, 13));

  const [todayRows, monthRows, chartRows, allCompletedRows, recentRows] = await Promise.all([
    prisma.transaction.findMany({
      where: {
        status: "COMPLETED",
        transactionDate: { gte: todayStart, lte: todayEnd },
      },
      select: { total: true },
    }),
    prisma.transaction.findMany({
      where: {
        status: "COMPLETED",
        transactionDate: { gte: monthStart, lte: monthEnd },
      },
      select: { total: true },
    }),
    prisma.transaction.findMany({
      where: {
        status: "COMPLETED",
        transactionDate: { gte: chartStart, lte: todayEnd },
      },
      select: { total: true, transactionDate: true },
    }),
    prisma.transaction.findMany({
      where: { status: "COMPLETED" },
      select: { total: true },
    }),
    prisma.transaction.findMany({
      include: {
        items: {
          orderBy: { createdAt: "asc" },
        },
      },
      orderBy: [{ transactionDate: "desc" }, { createdAt: "desc" }],
      take: 6,
    }),
  ]);

  let todayRevenueDec = new Decimal(0);
  for (const row of todayRows) {
    todayRevenueDec = todayRevenueDec.plus(row.total.toString());
  }

  let monthRevenueDec = new Decimal(0);
  for (const row of monthRows) {
    monthRevenueDec = monthRevenueDec.plus(row.total.toString());
  }

  let allRevenueDec = new Decimal(0);
  for (const row of allCompletedRows) {
    allRevenueDec = allRevenueDec.plus(row.total.toString());
  }

  const averageDec =
    allCompletedRows.length > 0
      ? allRevenueDec.dividedBy(allCompletedRows.length).toDecimalPlaces(0, Decimal.ROUND_HALF_UP)
      : new Decimal(0);

  // Bangun seri grafik 14 hari terakhir (termasuk hari dengan 0 pemasukan)
  const dayBuckets = new Map<string, { revenue: Decimal; count: number }>();
  for (const row of chartRows) {
    const key = format(row.transactionDate, "yyyy-MM-dd");
    const existing = dayBuckets.get(key) ?? { revenue: new Decimal(0), count: 0 };
    existing.revenue = existing.revenue.plus(row.total.toString());
    existing.count += 1;
    dayBuckets.set(key, existing);
  }

  const intervalDays = eachDayOfInterval({ start: chartStart, end: todayStart });
  const dailyChart: DailyRevenuePoint[] = intervalDays.map((day) => {
    const key = format(day, "yyyy-MM-dd");
    const bucket = dayBuckets.get(key);
    return {
      dateKey: key,
      label: format(day, "dd MMM", { locale: idLocale }),
      revenue: bucket ? bucket.revenue.toNumber() : 0,
      count: bucket ? bucket.count : 0,
    };
  });

  return {
    todayRevenue: todayRevenueDec.toNumber(),
    todayCount: todayRows.length,
    monthRevenue: monthRevenueDec.toNumber(),
    monthCount: monthRows.length,
    averageTransaction: averageDec.toNumber(),
    totalCompletedTransactions: allCompletedRows.length,
    dailyChart,
    recentTransactions: recentRows.map(serializeTransaction),
  };
}

