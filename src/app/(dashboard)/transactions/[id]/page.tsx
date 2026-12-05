import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Pencil, Printer } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { CancelTransactionButton } from "@/components/transaction/CancelTransactionButton";
import { DeleteTransactionButton } from "@/components/transaction/DeleteTransactionButton";
import { getTransactionById } from "@/services/transaction.service";
import { formatDateTimeID } from "@/lib/date";
import { formatQuantity, formatRupiah } from "@/lib/money";
import {
  PAYMENT_METHOD_LABELS,
  TRANSACTION_STATUS_LABELS,
} from "@/types";

export const dynamic = "force-dynamic";

interface TransactionDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function TransactionDetailPage({
  params,
}: TransactionDetailPageProps) {
  const { id } = await params;
  const transaction = await getTransactionById(id);

  if (!transaction) {
    notFound();
  }

  const isCancelled = transaction.status === "CANCELLED";

  return (
    <div className="space-y-6">
      <div className="mb-2">
        <Button asChild variant="ghost" size="sm" className="-ml-2 text-muted-foreground">
          <Link href="/transactions">
            <ArrowLeft className="h-4 w-4" />
            Kembali ke Riwayat Transaksi
          </Link>
        </Button>
      </div>

      <PageHeader
        title={`Nota ${transaction.invoiceNumber}`}
        description={`Dicatat pada ${formatDateTimeID(transaction.transactionDate)}`}
        action={
          <div className="flex flex-wrap items-center gap-2">
            <Button asChild>
              <Link href={`/receipt/${transaction.id}`}>
                <Printer className="h-4 w-4" />
                Cetak Ulang Struk
              </Link>
            </Button>

            {!isCancelled && (
              <>
                <Button asChild variant="outline">
                  <Link href={`/transactions/${transaction.id}/edit`}>
                    <Pencil className="h-4 w-4" />
                    Edit
                  </Link>
                </Button>

                <CancelTransactionButton
                  transactionId={transaction.id}
                  invoiceNumber={transaction.invoiceNumber}
                />
              </>
            )}

            <DeleteTransactionButton
              transactionId={transaction.id}
              invoiceNumber={transaction.invoiceNumber}
              redirectAfterDelete="/transactions"
            />
          </div>
        }
      />

      {isCancelled && (
        <div
          role="status"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          Transaksi ini berstatus <strong>Dibatalkan</strong>. Nominal transaksi ini tidak
          dihitung dalam pemasukan Dashboard maupun Laporan.
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Daftar Barang */}
        <Card className="lg:col-span-8">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle>Rincian Barang / Jasa</CardTitle>
              <Badge variant={isCancelled ? "destructive" : "default"}>
                {TRANSACTION_STATUS_LABELS[transaction.status]}
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nama Barang</TableHead>
                  <TableHead className="text-right">Qty</TableHead>
                  <TableHead className="text-right">Harga Satuan</TableHead>
                  <TableHead className="text-right">Subtotal</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {transaction.items.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell className="font-medium text-dark">
                      {item.itemName}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-right tabular-nums">
                      {formatQuantity(item.quantity)} {item.unit}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-right tabular-nums">
                      {formatRupiah(item.unitPrice)}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-right font-semibold tabular-nums text-dark">
                      {formatRupiah(item.subtotal)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Informasi Pelanggan & Ringkasan */}
        <div className="space-y-6 lg:col-span-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle>Informasi Nota</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div>
                <p className="text-xs text-muted-foreground">Pelanggan</p>
                <p className="font-medium text-dark">
                  {transaction.customerName || "Pelanggan Umum"}
                </p>
              </div>
              {transaction.customerAddress && (
                <div>
                  <p className="text-xs text-muted-foreground">Alamat</p>
                  <p className="text-foreground whitespace-pre-line">
                    {transaction.customerAddress}
                  </p>
                </div>
              )}
              <div>
                <p className="text-xs text-muted-foreground">Metode Pembayaran</p>
                <p className="font-medium text-dark">
                  {PAYMENT_METHOD_LABELS[transaction.paymentMethod]}
                </p>
              </div>
              {transaction.notes && (
                <div>
                  <p className="text-xs text-muted-foreground">Catatan</p>
                  <p className="text-foreground whitespace-pre-line">
                    {transaction.notes}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle>Ringkasan Pembayaran</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <div className="flex justify-between text-muted-foreground">
                <span>Total Quantity</span>
                <span className="font-medium text-dark tabular-nums">
                  {formatQuantity(transaction.totalQuantity)}
                </span>
              </div>
              <div className="flex justify-between text-muted-foreground">
                <span>Subtotal</span>
                <span className="font-medium text-dark tabular-nums">
                  {formatRupiah(transaction.subtotal)}
                </span>
              </div>
              {transaction.discount > 0 && (
                <div className="flex justify-between text-muted-foreground">
                  <span>Diskon</span>
                  <span className="font-medium text-destructive tabular-nums">
                    -{formatRupiah(transaction.discount)}
                  </span>
                </div>
              )}
              {transaction.tax > 0 && (
                <div className="flex justify-between text-muted-foreground">
                  <span>Pajak</span>
                  <span className="font-medium text-dark tabular-nums">
                    {formatRupiah(transaction.tax)}
                  </span>
                </div>
              )}
              <Separator className="my-2" />
              <div className="flex items-baseline justify-between">
                <span className="font-semibold text-dark">Total</span>
                <span className="text-lg font-bold text-dark tabular-nums">
                  {formatRupiah(transaction.total)}
                </span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

