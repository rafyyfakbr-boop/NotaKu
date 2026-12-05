import { PageHeader } from "@/components/layout/PageHeader";
import { TransactionForm } from "@/components/transaction/TransactionForm";
import { previewNextInvoiceNumber } from "@/services/invoice-number.service";

export const dynamic = "force-dynamic";

export default async function CreateTransactionPage() {
  const initialInvoicePreview = await previewNextInvoiceNumber(new Date());

  return (
    <div>
      <PageHeader
        title="Buat Nota"
        description="Input transaksi manual satu atau banyak barang dengan perhitungan total otomatis."
      />

      <TransactionForm initialInvoicePreview={initialInvoicePreview} />
    </div>
  );
}
