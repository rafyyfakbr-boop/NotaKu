import Link from "next/link";
import { ReceiptText } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function ReceiptNotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background p-6">
      <div className="w-full max-w-md rounded-lg border border-border bg-surface p-8 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-secondary text-muted-foreground">
          <ReceiptText className="h-6 w-6" />
        </div>
        <h1 className="mt-4 text-lg font-semibold text-dark">Nota Tidak Ditemukan</h1>
        <p className="mt-1.5 text-sm text-muted-foreground">
          Transaksi yang Anda cari tidak tersedia atau tautan sudah tidak valid.
        </p>
        <div className="mt-6 flex justify-center gap-2">
          <Button asChild variant="outline">
            <Link href="/transactions">Ke Riwayat</Link>
          </Button>
          <Button asChild>
            <Link href="/create-transaction">Buat Nota Baru</Link>
          </Button>
        </div>
      </div>
    </main>
  );
}

