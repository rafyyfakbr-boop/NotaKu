import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatRupiah } from "@/lib/money";
import { PAYMENT_METHOD_LABELS } from "@/types";
import type { PaymentMethodSummary } from "@/services/report.service";

interface PaymentBreakdownCardProps {
  breakdown: PaymentMethodSummary[];
}

export function PaymentBreakdownCard({ breakdown }: PaymentBreakdownCardProps) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle>Ringkasan Metode Pembayaran</CardTitle>
        <CardDescription>
          Distribusi pemasukan berdasarkan metode bayar pada periode terpilih.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {breakdown.map((item) => (
          <div key={item.method} className="space-y-1.5">
            <div className="flex items-baseline justify-between gap-2 text-sm">
              <div>
                <span className="font-medium text-dark">
                  {PAYMENT_METHOD_LABELS[item.method]}
                </span>
                <span className="ml-2 text-xs text-muted-foreground">
                  ({item.count} transaksi)
                </span>
              </div>
              <div className="text-right tabular-nums">
                <span className="font-semibold text-dark">
                  {formatRupiah(item.total)}
                </span>
                <span className="ml-2 text-xs text-muted-foreground">
                  {item.percentage}%
                </span>
              </div>
            </div>

            <div className="h-2 w-full overflow-hidden rounded-full bg-secondary">
              <div
                className="h-full rounded-full bg-primary transition-all"
                style={{ width: `${Math.min(100, Math.max(0, item.percentage))}%` }}
              />
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

