"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { deleteTransactionAction } from "@/actions/transaction.actions";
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

interface DeleteTransactionButtonProps {
  transactionId: string;
  invoiceNumber: string;
  variant?: "icon" | "button";
  redirectAfterDelete?: string;
}

export function DeleteTransactionButton({
  transactionId,
  invoiceNumber,
  variant = "button",
  redirectAfterDelete,
}: DeleteTransactionButtonProps) {
  const router = useRouter();
  const [isDeleting, setIsDeleting] = React.useState(false);

  const handleConfirmDelete = async () => {
    setIsDeleting(true);
    try {
      const result = await deleteTransactionAction(transactionId);
      if (!result.success) {
        toast.error(result.error ?? "Gagal menghapus transaksi");
        return;
      }

      toast.success(`Transaksi ${invoiceNumber} berhasil dihapus permanen`);
      if (redirectAfterDelete) {
        router.push(redirectAfterDelete);
      }
      router.refresh();
    } catch {
      toast.error("Terjadi kesalahan saat menghapus transaksi");
    } finally {
      setIsDeleting(false);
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
            title="Hapus Transaksi"
            aria-label={`Hapus transaksi ${invoiceNumber}`}
            className="h-8 w-8 text-muted-foreground hover:bg-red-50 hover:text-destructive"
            disabled={isDeleting}
          >
            {isDeleting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Trash2 className="h-4 w-4" />
            )}
          </Button>
        ) : (
          <Button
            type="button"
            variant="destructive"
            disabled={isDeleting}
          >
            {isDeleting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Trash2 className="h-4 w-4" />
            )}
            Hapus
          </Button>
        )}
      </AlertDialogTrigger>

      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Hapus permanen nota {invoiceNumber}?</AlertDialogTitle>
          <AlertDialogDescription>
            Transaksi ini beserta seluruh rincian barang di dalamnya akan{" "}
            <strong>dihapus permanen</strong> dari database dan tidak dapat dikembalikan.
            Jika hanya ingin mengecualikan dari pemasukan sambil menyimpan arsip, gunakan
            opsi <strong>Batalkan</strong>.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Batal</AlertDialogCancel>
          <AlertDialogAction
            onClick={() => void handleConfirmDelete()}
            className="bg-destructive text-destructive-foreground hover:bg-[#b91c1c]"
          >
            Ya, Hapus Permanen
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

