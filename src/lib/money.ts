import Decimal from "decimal.js";

export interface CalculableItem {
  quantity: number | string | Decimal;
  unitPrice: number | string | Decimal;
}

export interface CalculatedItemResult {
  quantity: Decimal;
  unitPrice: Decimal;
  subtotal: Decimal;
}

export interface TransactionCalculationResult {
  items: CalculatedItemResult[];
  totalQuantity: Decimal;
  subtotal: Decimal;
  discount: Decimal;
  tax: Decimal;
  total: Decimal;
}

export function toDecimal(value: number | string | Decimal | null | undefined): Decimal {
  if (value === null || value === undefined || value === "") {
    return new Decimal(0);
  }
  return new Decimal(value);
}

export function parseNumericInput(value: unknown): number {
  if (value === "" || value === null || value === undefined) {
    return 0;
  }
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : 0;
  }
  const normalized = String(value).trim().replace(",", ".");
  if (normalized === "") {
    return 0;
  }
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function calculateItemSubtotal(
  quantity: number | string | Decimal,
  unitPrice: number | string | Decimal
): Decimal {
  const qty = toDecimal(quantity);
  const price = toDecimal(unitPrice);
  return qty.times(price).toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
}

export function calculateTransactionTotals(
  items: CalculableItem[],
  discountInput: number | string | Decimal = 0,
  taxInput: number | string | Decimal = 0
): TransactionCalculationResult {
  let subtotal = new Decimal(0);
  let totalQuantity = new Decimal(0);

  const calculatedItems: CalculatedItemResult[] = items.map((item) => {
    const qty = toDecimal(item.quantity);
    const price = toDecimal(item.unitPrice);
    const itemSubtotal = calculateItemSubtotal(qty, price);

    subtotal = subtotal.plus(itemSubtotal);
    totalQuantity = totalQuantity.plus(qty);

    return {
      quantity: qty,
      unitPrice: price,
      subtotal: itemSubtotal,
    };
  });

  const discount = toDecimal(discountInput).toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
  const tax = toDecimal(taxInput).toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
  const total = subtotal.minus(discount).plus(tax).toDecimalPlaces(2, Decimal.ROUND_HALF_UP);

  return {
    items: calculatedItems,
    totalQuantity: totalQuantity.toDecimalPlaces(3, Decimal.ROUND_HALF_UP),
    subtotal: subtotal.toDecimalPlaces(2, Decimal.ROUND_HALF_UP),
    discount,
    tax,
    total,
  };
}

export function formatNumberID(value: number | string | Decimal): string {
  const num = toDecimal(value).toNumber();
  const isInteger = Number.isInteger(num);

  return new Intl.NumberFormat("id-ID", {
    minimumFractionDigits: 0,
    maximumFractionDigits: isInteger ? 0 : 2,
  }).format(num);
}

export function formatRupiah(value: number | string | Decimal): string {
  const dec = toDecimal(value);
  const isNegative = dec.isNegative();
  const formatted = formatNumberID(dec.abs());
  return isNegative ? `-Rp${formatted}` : `Rp${formatted}`;
}

export function formatReceiptAmount(value: number | string | Decimal): string {
  return formatNumberID(value);
}

export function formatQuantity(value: number | string | Decimal): string {
  const num = toDecimal(value).toNumber();
  return new Intl.NumberFormat("id-ID", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 3,
  }).format(num);
}

