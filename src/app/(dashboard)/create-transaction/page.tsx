import { PageHeader } from "@/components/layout/PageHeader";
import { TransactionForm } from "@/components/transaction/TransactionForm";
import { previewNextInvoiceNumber } from "@/services/invoice-number.service";
import { getStoreSettings } from "@/services/settings.service";

export const dynamic = "force-dynamic";

export default async function CreateTransactionPage() {
  const [initialInvoicePreview, storeSettings] = await Promise.all([
    previewNextInvoiceNumber(new Date()),
    getStoreSettings(),
  ]);

  return (
    <div>
      <PageHeader
        title="Buat Nota"
        description="Input transaksi manual satu atau banyak barang dengan perhitungan total otomatis."
      />

      <TransactionForm
        initialInvoicePreview={initialInvoicePreview}
        storeSettings={storeSettings}
      />
    </div>
  );
}
