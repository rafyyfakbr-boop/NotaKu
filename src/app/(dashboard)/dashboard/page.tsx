import Link from "next/link";
import { FilePlus2, LayoutDashboard } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { EmptyState } from "@/components/layout/EmptyState";
import { Button } from "@/components/ui/button";

export default function DashboardPage() {
  return (
    <div>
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

      <EmptyState
        icon={LayoutDashboard}
        title="Belum ada transaksi tercatat"
        description="Mulai catat transaksi pertama Anda untuk melihat ringkasan pemasukan dan grafik di sini."
        action={
          <Button asChild>
            <Link href="/create-transaction">
              <FilePlus2 className="h-4 w-4" />
              Buat Nota Pertama
            </Link>
          </Button>
        }
      />
    </div>
  );
}

