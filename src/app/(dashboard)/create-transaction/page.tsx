import { FilePlus2 } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { EmptyState } from "@/components/layout/EmptyState";

export default function CreateTransactionPage() {
  return (
    <div>
      <PageHeader
        title="Buat Nota"
        description="Catat transaksi secara manual dengan satu atau banyak item barang."
      />

      <EmptyState
        icon={FilePlus2}
        title="Form Transaksi Manual"
        description="Modul input transaksi manual multi-item akan diimplementasikan pada Phase 4."
      />
    </div>
  );
}

