import { format, isValid, parseISO } from "date-fns";
import { id as idLocale } from "date-fns/locale";

function normalizeDate(value: Date | string): Date {
  if (value instanceof Date) {
    return value;
  }
  const parsed = parseISO(value);
  return isValid(parsed) ? parsed : new Date(value);
}

export function formatDateID(value: Date | string): string {
  return format(normalizeDate(value), "dd MMM yyyy", { locale: idLocale });
}

export function formatDateTimeID(value: Date | string): string {
  return format(normalizeDate(value), "dd MMM yyyy, HH:mm", { locale: idLocale });
}

export function formatReceiptDate(value: Date | string): string {
  return format(normalizeDate(value), "dd/MM/yyyy HH:mm", { locale: idLocale });
}

export function formatDateInputValue(value: Date | string = new Date()): string {
  return format(normalizeDate(value), "yyyy-MM-dd");
}

