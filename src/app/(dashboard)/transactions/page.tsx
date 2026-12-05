import Link from "next/link";
import { FilePlus2 } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/button";
import { TransactionHistoryFilters } from "@/components/transaction/TransactionHistoryFilters";
import { TransactionHistoryTable } from "@/components/transaction/TransactionHistoryTable";
import { listTransactions } from "@/services/transaction.service";

export const dynamic = "force-dynamic";

interface TransactionsPageProps {
  searchParams: Promise<{
    search?: string;
    dateFrom?: string;
    dateTo?: string;
    paymentMethod?: string;
    status?: string;
    page?: string;
  }>;
}

export default async function TransactionsPage({
  searchParams,
}: TransactionsPageProps) {
  const params = await searchParams;
  const search = params.search?.trim() ?? "";
  const dateFrom = params.dateFrom ?? "";
  const dateTo = params.dateTo ?? "";
  const paymentMethod = params.paymentMethod ?? "";
  const status = params.status ?? "";
  const page = Math.max(1, Number.parseInt(params.page ?? "1", 10) || 1);

  const hasFilter = Boolean(
    search || dateFrom || dateTo || paymentMethod || status
  );

  const result = await listTransactions({
    search: search || undefined,
    dateFrom: dateFrom || undefined,
    dateTo: dateTo || undefined,
    paymentMethod: paymentMethod || undefined,
    status: status || undefined,
    page,
    pageSize: 15,
  });

  return (
    <div className="space-y-5">
      <PageHeader
        title="Riwayat Transaksi"
        description="Cari nomor nota atau pelanggan, filter transaksi, lihat detail, edit, batalkan, atau cetak ulang struk."
        action={
          <Button asChild>
            <Link href="/create-transaction">
              <FilePlus2 className="h-4 w-4" />
              Buat Nota Baru
            </Link>
          </Button>
        }
      />

      <TransactionHistoryFilters
        initialSearch={search}
        initialDateFrom={dateFrom}
        initialDateTo={dateTo}
        initialPaymentMethod={paymentMethod}
        initialStatus={status}
      />

      <TransactionHistoryTable
        transactions={result.items}
        totalCount={result.totalCount}
        page={result.page}
        totalPages={result.totalPages}
        currentQuery={{
          search: search || undefined,
          dateFrom: dateFrom || undefined,
          dateTo: dateTo || undefined,
          paymentMethod: paymentMethod || undefined,
          status: status || undefined,
        }}
        hasFilter={hasFilter}
      />
    </div>
  );
}
