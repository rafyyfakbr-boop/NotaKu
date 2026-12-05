import Link from "next/link";
import {
  Banknote,
  CalendarRange,
  FilePlus2,
  Receipt,
  TrendingUp,
} from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { RevenueChart } from "@/components/dashboard/RevenueChart";
import { RecentTransactionsCard } from "@/components/dashboard/RecentTransactionsCard";
import { getDashboardMetrics } from "@/services/dashboard.service";
import { formatRupiah } from "@/lib/money";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const metrics = await getDashboardMetrics();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard"
        description="Ringkasan pemasukan dan aktivitas transaksi toko Anda."
        action={
          <Button asChild>
            <Link href="/create-transaction">
              <FilePlus2 className="h-4 w-4" />
              Buat Nota Baru
            </Link>
          </Button>
        }
      />

      {/* 4 KPI Utama */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Pemasukan Hari Ini
              </span>
              <span className="flex h-8 w-8 items-center justify-center rounded-md bg-accent text-primary">
                <Banknote className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-3 text-2xl font-bold tracking-tight text-dark tabular-nums">
              {formatRupiah(metrics.todayRevenue)}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {metrics.todayCount} transaksi selesai hari ini
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Transaksi Hari Ini
              </span>
              <span className="flex h-8 w-8 items-center justify-center rounded-md bg-secondary text-dark">
                <Receipt className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-3 text-2xl font-bold tracking-tight text-dark tabular-nums">
              {metrics.todayCount}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Tidak termasuk transaksi dibatalkan
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Pemasukan Bulan Ini
              </span>
              <span className="flex h-8 w-8 items-center justify-center rounded-md bg-accent text-primary">
                <CalendarRange className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-3 text-2xl font-bold tracking-tight text-dark tabular-nums">
              {formatRupiah(metrics.monthRevenue)}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {metrics.monthCount} transaksi bulan berjalan
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Rata-Rata Transaksi
              </span>
              <span className="flex h-8 w-8 items-center justify-center rounded-md bg-secondary text-dark">
                <TrendingUp className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-3 text-2xl font-bold tracking-tight text-dark tabular-nums">
              {formatRupiah(metrics.averageTransaction)}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Dari {metrics.totalCompletedTransactions} total transaksi selesai
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Grafik & Transaksi Terbaru */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <RevenueChart
            title="Grafik Pemasukan (14 Hari Terakhir)"
            description="Total pemasukan harian dari transaksi berstatus selesai."
            data={metrics.dailyChart}
          />
        </div>
        <div className="lg:col-span-5">
          <RecentTransactionsCard transactions={metrics.recentTransactions} />
        </div>
      </div>
    </div>
  );
}
