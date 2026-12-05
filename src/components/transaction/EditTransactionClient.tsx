"use client";

import { useRouter } from "next/navigation";
import { TransactionForm } from "@/components/transaction/TransactionForm";
import { updateTransactionAction } from "@/actions/transaction.actions";
import { formatDateInputValue } from "@/lib/date";
import type { StoreSettingsDTO, TransactionDTO } from "@/types";
import type { TransactionFormInput } from "@/schemas/transaction.schema";

interface EditTransactionClientProps {
  transaction: TransactionDTO;
  storeSettings: StoreSettingsDTO;
}

export function EditTransactionClient({
  transaction,
  storeSettings,
}: EditTransactionClientProps) {
  const router = useRouter();

  const initialValues: TransactionFormInput = {
    transactionDate: formatDateInputValue(transaction.transactionDate),
    customerName: transaction.customerName ?? "",
    customerAddress: transaction.customerAddress ?? "",
    notes: transaction.notes ?? "",
    discount: transaction.discount,
    tax: transaction.tax,
    paymentMethod: transaction.paymentMethod,
    items: transaction.items.map((item) => ({
      itemName: item.itemName,
      quantity: item.quantity,
      unit: item.unit,
      unitPrice: item.unitPrice,
    })),
  };

  return (
    <TransactionForm
      mode="edit"
      initialInvoicePreview={transaction.invoiceNumber}
      storeSettings={storeSettings}
      initialValues={initialValues}
      onSubmitOverride={(data) => updateTransactionAction(transaction.id, data)}
      onSuccessRedirect={(updated) => {
        router.push(`/transactions/${updated.id}`);
        router.refresh();
      }}
    />
  );
}

