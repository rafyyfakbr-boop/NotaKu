import {
  eachDayOfInterval,
  endOfDay,
  endOfMonth,
  format,
  startOfDay,
  startOfMonth,
  subDays,
} from "date-fns";
import { id as idLocale } from "date-fns/locale";
import Decimal from "decimal.js";
import { prisma } from "@/lib/prisma";
import {
  PAYMENT_METHODS,
  type PaymentMethod,
  type TransactionDTO,
} from "@/types";
import { serializeTransaction } from "@/services/transaction.service";
import type { DailyRevenuePoint } from "@/services/dashboard.service";

export interface PaymentMethodSummary {
  method: PaymentMethod;
  count: number;
  total: number;
  percentage: number;
}

export interface IncomeReportData {
  dateFrom: string;
  dateTo: string;
  dailyIncome: number;
  weeklyIncome: number;
  monthlyIncome: number;
  periodRevenue: number;
  periodTransactionCount: number;
  periodCancelledCount: number;
  periodAverageTransaction: number;
  chartSeries: DailyRevenuePoint[];
  paymentBreakdown: PaymentMethodSummary[];
}

function parseDateBoundary(
  value: string | undefined,
  fallback: Date,
  mode: "start" | "end"
): Date {
  if (value && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [y, m, d] = value.split("-").map(Number);
    if (y && m && d) {
      const target = new Date(y, m - 1, d);
      return mode === "start" ? startOfDay(target) : endOfDay(target);
    }
  }
  return mode === "start" ? startOfDay(fallback) : endOfDay(fallback);
}

function sumTotals(rows: Array<{ total: { toString(): string } }>): Decimal {
  let sum = new Decimal(0);
  for (const row of rows) {
    sum = sum.plus(row.total.toString());
  }
  return sum;
}

export async function getIncomeReport(
  params: { dateFrom?: string; dateTo?: string } = {},
  referenceDate: Date = new Date()
): Promise<IncomeReportData> {
  const defaultStart = startOfMonth(referenceDate);
  const defaultEnd = referenceDate;

  let rangeStart = parseDateBoundary(params.dateFrom, defaultStart, "start");
  let rangeEnd = parseDateBoundary(params.dateTo, defaultEnd, "end");

  if (rangeStart > rangeEnd) {
    const tmp = rangeStart;
    rangeStart = startOfDay(rangeEnd);
    rangeEnd = endOfDay(tmp);
  }

  const todayStart = startOfDay(referenceDate);
  const todayEnd = endOfDay(referenceDate);
  const weekStart = startOfDay(subDays(referenceDate, 6));
  const monthStart = startOfMonth(referenceDate);
  const monthEnd = endOfMonth(referenceDate);

  const [dailyRows, weeklyRows, monthlyRows, periodCompletedRows, periodCancelledCount] =
    await Promise.all([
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
          transactionDate: { gte: weekStart, lte: todayEnd },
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
          transactionDate: { gte: rangeStart, lte: rangeEnd },
        },
        select: {
          total: true,
          paymentMethod: true,
          transactionDate: true,
        },
      }),
      prisma.transaction.count({
        where: {
          status: "CANCELLED",
          transactionDate: { gte: rangeStart, lte: rangeEnd },
        },
      }),
    ]);

  const dailyIncome = sumTotals(dailyRows).toNumber();
  const weeklyIncome = sumTotals(weeklyRows).toNumber();
  const monthlyIncome = sumTotals(monthlyRows).toNumber();

  const periodRevenueDec = sumTotals(periodCompletedRows);
  const periodTransactionCount = periodCompletedRows.length;
  const periodAverageDec =
    periodTransactionCount > 0
      ? periodRevenueDec
          .dividedBy(periodTransactionCount)
          .toDecimalPlaces(0, Decimal.ROUND_HALF_UP)
      : new Decimal(0);

  // Grafik pemasukan per hari dalam rentang filter
  const dayBuckets = new Map<string, { revenue: Decimal; count: number }>();
  const paymentBuckets = new Map<PaymentMethod, { total: Decimal; count: number }>();

  for (const method of PAYMENT_METHODS) {
    paymentBuckets.set(method, { total: new Decimal(0), count: 0 });
  }

  for (const row of periodCompletedRows) {
    const key = format(row.transactionDate, "yyyy-MM-dd");
    const dayEntry = dayBuckets.get(key) ?? { revenue: new Decimal(0), count: 0 };
    dayEntry.revenue = dayEntry.revenue.plus(row.total.toString());
    dayEntry.count += 1;
    dayBuckets.set(key, dayEntry);

    const method = (PAYMENT_METHODS as readonly string[]).includes(row.paymentMethod)
      ? (row.paymentMethod as PaymentMethod)
      : "OTHER";
    const payEntry = paymentBuckets.get(method);
    if (payEntry) {
      payEntry.total = payEntry.total.plus(row.total.toString());
      payEntry.count += 1;
    }
  }

  const days = eachDayOfInterval({
    start: startOfDay(rangeStart),
    end: startOfDay(rangeEnd),
  });

  // Batasi jumlah titik label agar grafik tetap terbaca jika rentang sangat panjang (> 90 hari)
  const chartSeries: DailyRevenuePoint[] = days.map((day) => {
    const key = format(day, "yyyy-MM-dd");
    const bucket = dayBuckets.get(key);
    return {
      dateKey: key,
      label: format(day, "dd MMM", { locale: idLocale }),
      revenue: bucket ? bucket.revenue.toNumber() : 0,
      count: bucket ? bucket.count : 0,
    };
  });

  const paymentBreakdown: PaymentMethodSummary[] = PAYMENT_METHODS.map((method) => {
    const entry = paymentBuckets.get(method) ?? { total: new Decimal(0), count: 0 };
    const percentage = periodRevenueDec.greaterThan(0)
      ? entry.total
          .dividedBy(periodRevenueDec)
          .times(100)
          .toDecimalPlaces(1, Decimal.ROUND_HALF_UP)
          .toNumber()
      : 0;

    return {
      method,
      count: entry.count,
      total: entry.total.toNumber(),
      percentage,
    };
  });

  return {
    dateFrom: format(rangeStart, "yyyy-MM-dd"),
    dateTo: format(rangeEnd, "yyyy-MM-dd"),
    dailyIncome,
    weeklyIncome,
    monthlyIncome,
    periodRevenue: periodRevenueDec.toNumber(),
    periodTransactionCount,
    periodCancelledCount,
    periodAverageTransaction: periodAverageDec.toNumber(),
    chartSeries,
    paymentBreakdown,
  };
}

export async function getTransactionsForCsvExport(params: {
  dateFrom?: string;
  dateTo?: string;
}): Promise<TransactionDTO[]> {
  const referenceDate = new Date();
  let rangeStart = parseDateBoundary(
    params.dateFrom,
    startOfMonth(referenceDate),
    "start"
  );
  let rangeEnd = parseDateBoundary(params.dateTo, referenceDate, "end");

  if (rangeStart > rangeEnd) {
    const tmp = rangeStart;
    rangeStart = startOfDay(rangeEnd);
    rangeEnd = endOfDay(tmp);
  }

  const rows = await prisma.transaction.findMany({
    where: {
      transactionDate: { gte: rangeStart, lte: rangeEnd },
    },
    include: {
      items: {
        orderBy: { createdAt: "asc" },
      },
    },
    orderBy: [{ transactionDate: "asc" }, { createdAt: "asc" }],
  });

  return rows.map(serializeTransaction);
}

