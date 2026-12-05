import { notFound } from "next/navigation";
import { getTransactionById } from "@/services/transaction.service";
import { getStoreSettings } from "@/services/settings.service";
import { ReceiptPreviewClient } from "@/components/receipt/ReceiptPreviewClient";

export const dynamic = "force-dynamic";

interface ReceiptPageProps {
  params: Promise<{ id: string }>;
}

export default async function ReceiptPage({ params }: ReceiptPageProps) {
  const { id } = await params;

  const [transaction, storeSettings] = await Promise.all([
    getTransactionById(id),
    getStoreSettings(),
  ]);

  if (!transaction) {
    notFound();
  }

  return (
    <ReceiptPreviewClient transaction={transaction} storeSettings={storeSettings} />
  );
}

