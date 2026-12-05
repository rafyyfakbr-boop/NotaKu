import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardContent } from "@/components/ui/card";
import { RevenueChart } from "@/components/dashboard/RevenueChart";
import { ReportFilters } from "@/components/reports/ReportFilters";
import { PaymentBreakdownCard } from "@/components/reports/PaymentBreakdownCard";
import { getIncomeReport } from "@/services/report.service";
import { formatDateID } from "@/lib/date";
import { formatRupiah } from "@/lib/money";

export const dynamic = "force-dynamic";

interface ReportsPageProps {
  searchParams: Promise<{
    dateFrom?: string;
    dateTo?: string;
  }>;
}

export default async function ReportsPage({ searchParams }: ReportsPageProps) {
  const params = await searchParams;
  const report = await getIncomeReport({
    dateFrom: params.dateFrom,
    dateTo: params.dateTo,
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Laporan Pemasukan"
        description="Analisis pemasukan harian, mingguan, bulanan, ringkasan metode pembayaran, dan ekspor CSV."
      />

      {/* Ringkasan Pemasukan Harian / Mingguan / Bulanan */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Pemasukan Harian (Hari Ini)
            </p>
            <p className="mt-2 text-2xl font-bold text-dark tabular-nums">
              {formatRupiah(report.dailyIncome)}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Pemasukan Mingguan (7 Hari)
            </p>
            <p className="mt-2 text-2xl font-bold text-dark tabular-nums">
              {formatRupiah(report.weeklyIncome)}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Pemasukan Bulanan (Bulan Ini)
            </p>
            <p className="mt-2 text-2xl font-bold text-dark tabular-nums">
              {formatRupiah(report.monthlyIncome)}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Filter Periode & Export CSV */}
      <ReportFilters
        initialDateFrom={report.dateFrom}
        initialDateTo={report.dateTo}
      />

      {/* Ringkasan Periode Terpilih */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Total Pemasukan Periode
            </p>
            <p className="mt-2 text-2xl font-bold text-primary tabular-nums">
              {formatRupiah(report.periodRevenue)}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {formatDateID(report.dateFrom)} – {formatDateID(report.dateTo)}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Total Transaksi Periode
            </p>
            <p className="mt-2 text-2xl font-bold text-dark tabular-nums">
              {report.periodTransactionCount}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {report.periodCancelledCount > 0
                ? `${report.periodCancelledCount} transaksi batal dikecualikan`
                : "Semua transaksi pada periode ini aktif"}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Rata-Rata Transaksi
            </p>
            <p className="mt-2 text-2xl font-bold text-dark tabular-nums">
              {formatRupiah(report.periodAverageTransaction)}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Nilai rata-rata per nota selesai
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Grafik Pemasukan & Breakdown Metode Pembayaran */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <RevenueChart
            title="Grafik Pemasukan Periode"
            description={`Periode ${formatDateID(report.dateFrom)} sampai ${formatDateID(report.dateTo)}`}
            data={report.chartSeries}
          />
        </div>
        <div className="lg:col-span-5">
          <PaymentBreakdownCard breakdown={report.paymentBreakdown} />
        </div>
      </div>
    </div>
  );
}
