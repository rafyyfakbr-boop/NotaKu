"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Ban, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { cancelTransactionAction } from "@/actions/transaction.actions";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

interface CancelTransactionButtonProps {
  transactionId: string;
  invoiceNumber: string;
  variant?: "icon" | "button";
}

export function CancelTransactionButton({
  transactionId,
  invoiceNumber,
  variant = "button",
}: CancelTransactionButtonProps) {
  const router = useRouter();
  const [isCancelling, setIsCancelling] = React.useState(false);

  const handleConfirmCancel = async () => {
    setIsCancelling(true);
    try {
      const result = await cancelTransactionAction(transactionId);
      if (!result.success) {
        toast.error(result.error ?? "Gagal membatalkan transaksi");
        return;
      }

      toast.success(`Transaksi ${invoiceNumber} telah dibatalkan`);
      router.refresh();
    } catch {
      toast.error("Terjadi kesalahan saat membatalkan transaksi");
    } finally {
      setIsCancelling(false);
    }
  };

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        {variant === "icon" ? (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            title="Batalkan Transaksi"
            aria-label={`Batalkan transaksi ${invoiceNumber}`}
            className="h-8 w-8 text-muted-foreground hover:bg-red-50 hover:text-destructive"
            disabled={isCancelling}
          >
            {isCancelling ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Ban className="h-4 w-4" />
            )}
          </Button>
        ) : (
          <Button
            type="button"
            variant="outline"
            className="border-red-200 text-destructive hover:bg-red-50 hover:text-destructive"
            disabled={isCancelling}
          >
            {isCancelling ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Ban className="h-4 w-4" />
            )}
            Batalkan Transaksi
          </Button>
        )}
      </AlertDialogTrigger>

      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Batalkan transaksi {invoiceNumber}?</AlertDialogTitle>
          <AlertDialogDescription>
            Status transaksi akan diubah menjadi <strong>Dibatalkan</strong>. Riwayat nota
            tetap tersimpan untuk arsip, tetapi nominalnya tidak akan dihitung sebagai
            pemasukan pada Dashboard dan Laporan.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Tidak</AlertDialogCancel>
          <AlertDialogAction
            onClick={() => void handleConfirmCancel()}
            className="bg-destructive text-destructive-foreground hover:bg-[#b91c1c]"
          >
            Ya, Batalkan
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

