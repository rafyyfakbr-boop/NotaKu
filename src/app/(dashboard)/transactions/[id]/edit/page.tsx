import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Ban } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { EmptyState } from "@/components/layout/EmptyState";
import { Button } from "@/components/ui/button";
import { EditTransactionClient } from "@/components/transaction/EditTransactionClient";
import { getTransactionById } from "@/services/transaction.service";
import { getStoreSettings } from "@/services/settings.service";

export const dynamic = "force-dynamic";

interface EditTransactionPageProps {
  params: Promise<{ id: string }>;
}

export default async function EditTransactionPage({
  params,
}: EditTransactionPageProps) {
  const { id } = await params;

  const [transaction, storeSettings] = await Promise.all([
    getTransactionById(id),
    getStoreSettings(),
  ]);

  if (!transaction) {
    notFound();
  }

  return (
    <div>
      <div className="mb-2">
        <Button asChild variant="ghost" size="sm" className="-ml-2 text-muted-foreground">
          <Link href={`/transactions/${transaction.id}`}>
            <ArrowLeft className="h-4 w-4" />
            Kembali ke Detail Nota
          </Link>
        </Button>
      </div>

      <PageHeader
        title={`Edit Nota ${transaction.invoiceNumber}`}
        description="Perubahan akan memperbarui rincian transaksi tanpa menghapus nomor nota dan riwayat."
      />

      {transaction.status === "CANCELLED" ? (
        <EmptyState
          icon={Ban}
          title="Transaksi Dibatalkan Tidak Dapat Diedit"
          description="Nota ini sudah berstatus dibatalkan sehingga rinciannya dikunci untuk menjaga keutuhan riwayat."
          action={
            <Button asChild variant="outline">
              <Link href={`/transactions/${transaction.id}`}>Lihat Detail Nota</Link>
            </Button>
          }
        />
      ) : (
        <EditTransactionClient
          transaction={transaction}
          storeSettings={storeSettings}
        />
      )}
    </div>
  );
}

