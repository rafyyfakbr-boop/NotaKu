import Link from "next/link";
import { ArrowRight, FilePlus2, Printer, ReceiptText } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDateTimeID } from "@/lib/date";
import { formatRupiah } from "@/lib/money";
import { cn } from "@/lib/utils";
import {
  PAYMENT_METHOD_LABELS,
  TRANSACTION_STATUS_LABELS,
  type TransactionDTO,
} from "@/types";

interface RecentTransactionsCardProps {
  transactions: TransactionDTO[];
}

export function RecentTransactionsCard({
  transactions,
}: RecentTransactionsCardProps) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
        <CardTitle>Transaksi Terbaru</CardTitle>
        <Button asChild variant="ghost" size="sm" className="text-primary">
          <Link href="/transactions">
            Lihat Semua
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </Button>
      </CardHeader>

      <CardContent>
        {transactions.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-md border border-dashed border-border py-10 text-center">
            <ReceiptText className="h-8 w-8 text-muted-foreground/60" />
            <p className="mt-2 text-sm font-medium text-dark">
              Belum ada transaksi
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Catat nota pertama Anda sekarang.
            </p>
            <Button asChild size="sm" className="mt-4">
              <Link href="/create-transaction">
                <FilePlus2 className="h-4 w-4" />
                Buat Nota
              </Link>
            </Button>
          </div>
        ) : (
          <div className="divide-y divide-border">
            {transactions.map((tx) => {
              const isCancelled = tx.status === "CANCELLED";
              return (
                <div
                  key={tx.id}
                  className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/transactions/${tx.id}`}
                        className="font-mono text-xs font-semibold text-dark hover:text-primary hover:underline"
                      >
                        {tx.invoiceNumber}
                      </Link>
                      {isCancelled && (
                        <Badge variant="destructive" className="text-[10px]">
                          {TRANSACTION_STATUS_LABELS[tx.status]}
                        </Badge>
                      )}
                    </div>
                    <p className="mt-0.5 truncate text-xs text-muted-foreground">
                      {tx.customerName || "Pelanggan Umum"} ·{" "}
                      {PAYMENT_METHOD_LABELS[tx.paymentMethod]} ·{" "}
                      {formatDateTimeID(tx.transactionDate)}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <span
                      className={cn(
                        "text-sm font-semibold tabular-nums",
                        isCancelled
                          ? "text-muted-foreground line-through"
                          : "text-dark"
                      )}
                    >
                      {formatRupiah(tx.total)}
                    </span>

                    <Button
                      asChild
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      title="Cetak Struk"
                    >
                      <Link
                        href={`/receipt/${tx.id}`}
                        aria-label={`Cetak struk ${tx.invoiceNumber}`}
                      >
                        <Printer className="h-4 w-4" />
                      </Link>
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

