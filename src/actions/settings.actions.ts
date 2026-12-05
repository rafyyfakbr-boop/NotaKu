"use server";

import { revalidatePath } from "next/cache";
import {
  storeSettingsSchema,
  type StoreSettingsInput,
} from "@/schemas/settings.schema";
import { updateStoreSettings } from "@/services/settings.service";
import type { StoreSettingsDTO } from "@/types";
import type { ActionResult } from "@/actions/transaction.actions";

export async function updateStoreSettingsAction(
  rawInput: StoreSettingsInput
): Promise<ActionResult<StoreSettingsDTO>> {
  const parsed = storeSettingsSchema.safeParse(rawInput);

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
      error: parsed.error.issues[0]?.message ?? "Periksa kembali pengaturan toko Anda.",
      fieldErrors,
    };
  }

  try {
    const saved = await updateStoreSettings(parsed.data);

    revalidatePath("/", "layout");
    revalidatePath("/settings");
    revalidatePath("/create-transaction");

    return {
      success: true,
      data: saved,
    };
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Terjadi kesalahan saat menyimpan pengaturan toko.";
    return {
      success: false,
      error: message,
    };
  }
}

