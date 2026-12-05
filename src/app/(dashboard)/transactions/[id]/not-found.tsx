import Link from "next/link";
import { History } from "lucide-react";
import { EmptyState } from "@/components/layout/EmptyState";
import { Button } from "@/components/ui/button";

export default function TransactionNotFound() {
  return (
    <EmptyState
      icon={History}
      title="Transaksi tidak ditemukan"
      description="Nota yang Anda cari tidak tersedia atau tautan tidak valid."
      action={
        <Button asChild variant="outline">
          <Link href="/transactions">Kembali ke Riwayat Transaksi</Link>
        </Button>
      }
    />
  );
}

