import Link from "next/link";
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  FilePlus2,
  History,
  Pencil,
  Printer,
} from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/layout/EmptyState";
import { CancelTransactionButton } from "@/components/transaction/CancelTransactionButton";
import { DeleteTransactionButton } from "@/components/transaction/DeleteTransactionButton";
import { formatDateTimeID } from "@/lib/date";
import { formatQuantity, formatRupiah } from "@/lib/money";
import { cn } from "@/lib/utils";
import {
  PAYMENT_METHOD_LABELS,
  TRANSACTION_STATUS_LABELS,
  type TransactionDTO,
} from "@/types";

interface TransactionHistoryTableProps {
  transactions: TransactionDTO[];
  totalCount: number;
  page: number;
  totalPages: number;
  currentQuery: Record<string, string | undefined>;
  hasFilter: boolean;
}

function buildPageHref(
  currentQuery: Record<string, string | undefined>,
  targetPage: number
): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(currentQuery)) {
    if (value && key !== "page") {
      params.set(key, value);
    }
  }
  if (targetPage > 1) {
    params.set("page", String(targetPage));
  }
  const qs = params.toString();
  return qs ? `/transactions?${qs}` : "/transactions";
}

export function TransactionHistoryTable({
  transactions,
  totalCount,
  page,
  totalPages,
  currentQuery,
  hasFilter,
}: TransactionHistoryTableProps) {
  if (transactions.length === 0) {
    return (
      <EmptyState
        icon={History}
        title={
          hasFilter
            ? "Tidak ada transaksi yang cocok"
            : "Belum ada riwayat transaksi"
        }
        description={
          hasFilter
            ? "Coba ubah kata kunci pencarian atau rentang tanggal filter Anda."
            : "Transaksi yang Anda simpan akan muncul di sini untuk dilihat detailnya, diedit, atau dicetak ulang."
        }
        action={
          hasFilter ? (
            <Button asChild variant="outline">
              <Link href="/transactions">Reset Filter</Link>
            </Button>
          ) : (
            <Button asChild>
              <Link href="/create-transaction">
                <FilePlus2 className="h-4 w-4" />
                Buat Nota Pertama
              </Link>
            </Button>
          )
        }
      />
    );
  }

  return (
    <div className="space-y-4">
      {/* Desktop Table */}
      <div className="hidden rounded-lg border border-border bg-surface md:block">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>No. Nota</TableHead>
              <TableHead>Tanggal</TableHead>
              <TableHead>Pelanggan</TableHead>
              <TableHead className="text-right">Qty</TableHead>
              <TableHead>Pembayaran</TableHead>
              <TableHead className="text-right">Total</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Aksi</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {transactions.map((tx) => {
              const isCancelled = tx.status === "CANCELLED";

              return (
                <TableRow key={tx.id} className={cn(isCancelled && "bg-slate-50/70")}>
                  <TableCell className="font-mono text-xs font-semibold text-dark">
                    <Link
                      href={`/transactions/${tx.id}`}
                      className="hover:text-primary hover:underline"
                    >
                      {tx.invoiceNumber}
                    </Link>
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                    {formatDateTimeID(tx.transactionDate)}
                  </TableCell>
                  <TableCell>
                    <div className="max-w-[180px] truncate font-medium text-dark">
                      {tx.customerName || (
                        <span className="font-normal text-muted-foreground">Umum</span>
                      )}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {tx.items.length} jenis barang
                    </div>
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {formatQuantity(tx.totalQuantity)}
                  </TableCell>
                  <TableCell>
                    <Badge variant="secondary">
                      {PAYMENT_METHOD_LABELS[tx.paymentMethod]}
                    </Badge>
                  </TableCell>
                  <TableCell
                    className={cn(
                      "text-right font-semibold tabular-nums",
                      isCancelled
                        ? "text-muted-foreground line-through"
                        : "text-dark"
                    )}
                  >
                    {formatRupiah(tx.total)}
                  </TableCell>
                  <TableCell>
                    <Badge variant={isCancelled ? "destructive" : "default"}>
                      {TRANSACTION_STATUS_LABELS[tx.status]}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center justify-end gap-1">
                      <Button
                        asChild
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        title="Lihat Detail"
                      >
                        <Link
                          href={`/transactions/${tx.id}`}
                          aria-label={`Detail ${tx.invoiceNumber}`}
                        >
                          <Eye className="h-4 w-4" />
                        </Link>
                      </Button>

                      <Button
                        asChild
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        title="Cetak Ulang Struk"
                      >
                        <Link
                          href={`/receipt/${tx.id}`}
                          aria-label={`Cetak ulang ${tx.invoiceNumber}`}
                        >
                          <Printer className="h-4 w-4" />
                        </Link>
                      </Button>

                      {!isCancelled && (
                        <>
                          <Button
                            asChild
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            title="Edit Transaksi"
                          >
                            <Link
                              href={`/transactions/${tx.id}/edit`}
                              aria-label={`Edit ${tx.invoiceNumber}`}
                            >
                              <Pencil className="h-4 w-4" />
                            </Link>
                          </Button>

                          <CancelTransactionButton
                            transactionId={tx.id}
                            invoiceNumber={tx.invoiceNumber}
                            variant="icon"
                          />
                        </>
                      )}

                      <DeleteTransactionButton
                        transactionId={tx.id}
                        invoiceNumber={tx.invoiceNumber}
                        variant="icon"
                      />
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      {/* Mobile Cards */}
      <div className="space-y-3 md:hidden">
        {transactions.map((tx) => {
          const isCancelled = tx.status === "CANCELLED";

          return (
            <div
              key={tx.id}
              className="rounded-lg border border-border bg-surface p-4 space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <Link
                    href={`/transactions/${tx.id}`}
                    className="font-mono text-sm font-semibold text-dark hover:text-primary"
                  >
                    {tx.invoiceNumber}
                  </Link>
                  <p className="text-xs text-muted-foreground">
                    {formatDateTimeID(tx.transactionDate)}
                  </p>
                </div>
                <Badge variant={isCancelled ? "destructive" : "default"}>
                  {TRANSACTION_STATUS_LABELS[tx.status]}
                </Badge>
              </div>

              <div className="flex items-center justify-between text-sm">
                <div className="min-w-0">
                  <p className="truncate font-medium text-dark">
                    {tx.customerName || "Pelanggan Umum"}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {tx.items.length} item · Qty {formatQuantity(tx.totalQuantity)} ·{" "}
                    {PAYMENT_METHOD_LABELS[tx.paymentMethod]}
                  </p>
                </div>
                <span
                  className={cn(
                    "shrink-0 text-base font-bold tabular-nums",
                    isCancelled
                      ? "text-muted-foreground line-through"
                      : "text-dark"
                  )}
                >
                  {formatRupiah(tx.total)}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2 border-t border-border pt-3">
                <Button asChild variant="outline" size="sm" className="flex-1">
                  <Link href={`/transactions/${tx.id}`}>
                    <Eye className="h-3.5 w-3.5" />
                    Detail
                  </Link>
                </Button>
                <Button asChild variant="outline" size="sm" className="flex-1">
                  <Link href={`/receipt/${tx.id}`}>
                    <Printer className="h-3.5 w-3.5" />
                    Cetak
                  </Link>
                </Button>
                {!isCancelled && (
                  <>
                    <Button asChild variant="ghost" size="icon" className="h-8 w-8">
                      <Link
                        href={`/transactions/${tx.id}/edit`}
                        aria-label={`Edit ${tx.invoiceNumber}`}
                      >
                        <Pencil className="h-4 w-4" />
                      </Link>
                    </Button>
                    <CancelTransactionButton
                      transactionId={tx.id}
                      invoiceNumber={tx.invoiceNumber}
                      variant="icon"
                    />
                  </>
                )}
                <DeleteTransactionButton
                  transactionId={tx.id}
                  invoiceNumber={tx.invoiceNumber}
                  variant="icon"
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Footer Pagination */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
        <span>
          Menampilkan <strong className="text-foreground">{transactions.length}</strong>{" "}
          dari <strong className="text-foreground">{totalCount}</strong> transaksi
          (Halaman {page} dari {totalPages})
        </span>

        {totalPages > 1 && (
          <div className="flex items-center gap-2">
            <Button
              asChild
              variant="outline"
              size="sm"
              className={cn(page <= 1 && "pointer-events-none opacity-50")}
            >
              <Link href={buildPageHref(currentQuery, Math.max(1, page - 1))}>
                <ChevronLeft className="h-4 w-4" />
                Sebelumnya
              </Link>
            </Button>

            <Button
              asChild
              variant="outline"
              size="sm"
              className={cn(page >= totalPages && "pointer-events-none opacity-50")}
            >
              <Link
                href={buildPageHref(currentQuery, Math.min(totalPages, page + 1))}
              >
                Berikutnya
                <ChevronRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}

