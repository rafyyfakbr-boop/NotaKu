export const PAYMENT_METHODS = ["CASH", "TRANSFER", "QRIS", "OTHER"] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  CASH: "Cash",
  TRANSFER: "Transfer",
  QRIS: "QRIS",
  OTHER: "Lainnya",
};

export const TRANSACTION_STATUSES = ["COMPLETED", "CANCELLED"] as const;
export type TransactionStatus = (typeof TRANSACTION_STATUSES)[number];

export const TRANSACTION_STATUS_LABELS: Record<TransactionStatus, string> = {
  COMPLETED: "Selesai",
  CANCELLED: "Dibatalkan",
};

export const PAPER_SIZES = ["58mm", "80mm", "A4"] as const;
export type PaperSize = (typeof PAPER_SIZES)[number];

export const DEFAULT_UNITS = [
  "Pcs",
  "Kg",
  "Gram",
  "Pak",
  "Box",
  "Unit",
  "Lusin",
  "Meter",
  "Liter",
  "Set",
] as const;

export interface StoreSettingsDTO {
  id: string;
  storeName: string;
  address: string | null;
  phone: string | null;
  logo: string | null;
  bankName: string | null;
  bankAccountNumber: string | null;
  bankAccountHolder: string | null;
  digitalPaymentName: string | null;
  digitalPaymentNumber: string | null;
  digitalPaymentHolder: string | null;
  receiptFooter: string | null;
  paperSize: PaperSize;
}

export interface TransactionItemDTO {
  id: string;
  itemName: string;
  quantity: number;
  unit: string;
  unitPrice: number;
  subtotal: number;
}

export interface TransactionDTO {
  id: string;
  invoiceNumber: string;
  customerName: string | null;
  customerAddress: string | null;
  transactionDate: string;
  subtotal: number;
  discount: number;
  tax: number;
  total: number;
  totalQuantity: number;
  paymentMethod: PaymentMethod;
  notes: string | null;
  status: TransactionStatus;
  items: TransactionItemDTO[];
  createdAt: string;
  updatedAt: string;
}

