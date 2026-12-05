"use server";

import { revalidatePath } from "next/cache";
import {
  transactionFormSchema,
  type TransactionFormInput,
} from "@/schemas/transaction.schema";
import {
  cancelTransaction,
  createTransaction,
  deleteTransaction,
  TransactionServiceError,
  updateTransaction,
} from "@/services/transaction.service";
import { previewNextInvoiceNumber } from "@/services/invoice-number.service";
import type { TransactionDTO } from "@/types";

export interface ActionResult<T> {
  success: boolean;
  data?: T;
  error?: string;
  fieldErrors?: Record<string, string[]>;
}

export async function createTransactionAction(
  rawInput: TransactionFormInput
): Promise<ActionResult<TransactionDTO>> {
  const parsed = transactionFormSchema.safeParse(rawInput);

  if (!parsed.success) {
    const fieldErrors: Record<string, string[]> = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path.join(".") || "_form";
      const list = fieldErrors[key] ?? [];
      list.push(issue.message);
      fieldErrors[key] = list;
    }

    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? "Periksa kembali data transaksi Anda.",
      fieldErrors,
    };
  }

  try {
    const created = await createTransaction(parsed.data);

    revalidatePath("/dashboard");
    revalidatePath("/transactions");
    revalidatePath("/reports");

    return {
      success: true,
      data: created,
    };
  } catch (error) {
    if (error instanceof TransactionServiceError) {
      return {
        success: false,
        error: error.message,
      };
    }

    return {
      success: false,
      error: "Terjadi kesalahan saat menyimpan transaksi.",
    };
  }
}

export async function getNextInvoicePreviewAction(dateStr?: string): Promise<string> {
  const parsedDate =
    dateStr && !Number.isNaN(Date.parse(dateStr)) ? new Date(dateStr) : new Date();
  return previewNextInvoiceNumber(parsedDate);
}

export async function updateTransactionAction(
  id: string,
  rawInput: TransactionFormInput
): Promise<ActionResult<TransactionDTO>> {
  const parsed = transactionFormSchema.safeParse(rawInput);

  if (!parsed.success) {
    const fieldErrors: Record<string, string[]> = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path.join(".") || "_form";
      const list = fieldErrors[key] ?? [];
      list.push(issue.message);
      fieldErrors[key] = list;
    }

    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? "Periksa kembali data transaksi Anda.",
      fieldErrors,
    };
  }

  try {
    const updated = await updateTransaction(id, parsed.data);

    revalidatePath("/dashboard");
    revalidatePath("/transactions");
    revalidatePath(`/transactions/${id}`);
    revalidatePath(`/receipt/${id}`);
    revalidatePath("/reports");

    return {
      success: true,
      data: updated,
    };
  } catch (error) {
    if (error instanceof TransactionServiceError) {
      return {
        success: false,
        error: error.message,
      };
    }

    return {
      success: false,
      error: "Terjadi kesalahan saat memperbarui transaksi.",
    };
  }
}

export async function cancelTransactionAction(
  id: string
): Promise<ActionResult<TransactionDTO>> {
  try {
    const cancelled = await cancelTransaction(id);

    revalidatePath("/dashboard");
    revalidatePath("/transactions");
    revalidatePath(`/transactions/${id}`);
    revalidatePath(`/receipt/${id}`);
    revalidatePath("/reports");

    return {
      success: true,
      data: cancelled,
    };
  } catch (error) {
    if (error instanceof TransactionServiceError) {
      return {
        success: false,
        error: error.message,
      };
    }

    return {
      success: false,
      error: "Terjadi kesalahan saat membatalkan transaksi.",
    };
  }
}

export async function deleteTransactionAction(
  id: string
): Promise<ActionResult<{ id: string; invoiceNumber: string }>> {
  try {
    const deleted = await deleteTransaction(id);

    revalidatePath("/dashboard");
    revalidatePath("/transactions");
    revalidatePath("/reports");

    return {
      success: true,
      data: deleted,
    };
  } catch (error) {
    if (error instanceof TransactionServiceError) {
      return {
        success: false,
        error: error.message,
      };
    }

    return {
      success: false,
      error: "Terjadi kesalahan saat menghapus transaksi.",
    };
  }
}
