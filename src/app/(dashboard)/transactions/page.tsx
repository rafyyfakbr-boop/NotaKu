import { History } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { EmptyState } from "@/components/layout/EmptyState";

export default function TransactionsPage() {
  return (
    <div>
      <PageHeader
        title="Riwayat Transaksi"
        description="Cari, lihat detail, edit, batalkan, atau cetak ulang nota transaksi."
      />

      <EmptyState
        icon={History}
        title="Riwayat Transaksi"
        description="Modul daftar riwayat transaksi akan diimplementasikan pada Phase 6."
      />
    </div>
  );
}

