import { BarChart3 } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { EmptyState } from "@/components/layout/EmptyState";

export default function ReportsPage() {
  return (
    <div>
      <PageHeader
        title="Laporan Pemasukan"
        description="Pantau pemasukan harian, mingguan, bulanan, dan ekspor data ke CSV."
      />

      <EmptyState
        icon={BarChart3}
        title="Laporan Pemasukan"
        description="Modul laporan analitik dan export CSV akan diimplementasikan pada Phase 7."
      />
    </div>
  );
}

