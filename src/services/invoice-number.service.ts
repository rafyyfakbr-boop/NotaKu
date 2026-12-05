import { format } from "date-fns";
import type { Prisma, PrismaClient } from "@prisma/client";
import { prisma } from "@/lib/prisma";

type PrismaLike = PrismaClient | Prisma.TransactionClient;

const INVOICE_PREFIX = "NK";

export function buildInvoicePrefix(date: Date): string {
  return `${INVOICE_PREFIX}-${format(date, "yyyyMMdd")}-`;
}

export async function generateNextInvoiceNumber(
  client: PrismaLike,
  date: Date,
  offset = 0
): Promise<string> {
  const prefix = buildInvoicePrefix(date);

  const latest = await client.transaction.findFirst({
    where: {
      invoiceNumber: {
        startsWith: prefix,
      },
    },
    orderBy: {
      invoiceNumber: "desc",
    },
    select: {
      invoiceNumber: true,
    },
  });

  let nextSequence = 1;

  if (latest) {
    const suffix = latest.invoiceNumber.slice(prefix.length);
    const parsed = Number.parseInt(suffix, 10);
    if (!Number.isNaN(parsed) && parsed >= 1) {
      nextSequence = parsed + 1;
    }
  }

  const finalSequence = nextSequence + offset;
  return `${prefix}${String(finalSequence).padStart(4, "0")}`;
}

export async function previewNextInvoiceNumber(date: Date = new Date()): Promise<string> {
  return generateNextInvoiceNumber(prisma, date, 0);
}

