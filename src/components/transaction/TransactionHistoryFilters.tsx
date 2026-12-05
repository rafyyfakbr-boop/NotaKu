"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Search, RotateCcw, Filter } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  PAYMENT_METHODS,
  PAYMENT_METHOD_LABELS,
  TRANSACTION_STATUSES,
  TRANSACTION_STATUS_LABELS,
} from "@/types";

interface TransactionHistoryFiltersProps {
  initialSearch: string;
  initialDateFrom: string;
  initialDateTo: string;
  initialPaymentMethod: string;
  initialStatus: string;
}

export function TransactionHistoryFilters({
  initialSearch,
  initialDateFrom,
  initialDateTo,
  initialPaymentMethod,
  initialStatus,
}: TransactionHistoryFiltersProps) {
  const router = useRouter();
  const [search, setSearch] = React.useState(initialSearch);
  const [dateFrom, setDateFrom] = React.useState(initialDateFrom);
  const [dateTo, setDateTo] = React.useState(initialDateTo);
  const [paymentMethod, setPaymentMethod] = React.useState(
    initialPaymentMethod || "ALL"
  );
  const [status, setStatus] = React.useState(initialStatus || "ALL");

  React.useEffect(() => {
    setSearch(initialSearch);
    setDateFrom(initialDateFrom);
    setDateTo(initialDateTo);
    setPaymentMethod(initialPaymentMethod || "ALL");
    setStatus(initialStatus || "ALL");
  }, [
    initialSearch,
    initialDateFrom,
    initialDateTo,
    initialPaymentMethod,
    initialStatus,
  ]);

  const hasActiveFilter = Boolean(
    search.trim() ||
      dateFrom ||
      dateTo ||
      (paymentMethod && paymentMethod !== "ALL") ||
      (status && status !== "ALL")
  );

  const applyFilters = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const params = new URLSearchParams();
    if (search.trim()) params.set("search", search.trim());
    if (dateFrom) params.set("dateFrom", dateFrom);
    if (dateTo) params.set("dateTo", dateTo);
    if (paymentMethod && paymentMethod !== "ALL") {
      params.set("paymentMethod", paymentMethod);
    }
    if (status && status !== "ALL") {
      params.set("status", status);
    }

    const queryString = params.toString();
    router.push(queryString ? `/transactions?${queryString}` : "/transactions");
  };

  const handleReset = () => {
    setSearch("");
    setDateFrom("");
    setDateTo("");
    setPaymentMethod("ALL");
    setStatus("ALL");
    router.push("/transactions");
  };

  return (
    <form
      onSubmit={applyFilters}
      className="rounded-lg border border-border bg-surface p-4"
    >
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12">
        {/* Cari Nomor Nota / Pelanggan */}
        <div className="space-y-1 lg:col-span-4">
          <Label htmlFor="history-search" className="text-xs text-muted-foreground">
            Cari No. Nota / Pelanggan
          </Label>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="history-search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="NK-2026... atau nama pelanggan"
              className="pl-9"
            />
          </div>
        </div>

        {/* Tanggal Dari */}
        <div className="space-y-1 lg:col-span-2">
          <Label htmlFor="history-date-from" className="text-xs text-muted-foreground">
            Dari Tanggal
          </Label>
          <Input
            id="history-date-from"
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
          />
        </div>

        {/* Tanggal Sampai */}
        <div className="space-y-1 lg:col-span-2">
          <Label htmlFor="history-date-to" className="text-xs text-muted-foreground">
            Sampai Tanggal
          </Label>
          <Input
            id="history-date-to"
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
          />
        </div>

        {/* Metode Pembayaran */}
        <div className="space-y-1 lg:col-span-2">
          <Label className="text-xs text-muted-foreground">Pembayaran</Label>
          <Select value={paymentMethod} onValueChange={setPaymentMethod}>
            <SelectTrigger aria-label="Filter metode pembayaran">
              <SelectValue placeholder="Semua" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Semua Metode</SelectItem>
              {PAYMENT_METHODS.map((method) => (
                <SelectItem key={method} value={method}>
                  {PAYMENT_METHOD_LABELS[method]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Status */}
        <div className="space-y-1 lg:col-span-2">
          <Label className="text-xs text-muted-foreground">Status</Label>
          <Select value={status} onValueChange={setStatus}>
            <SelectTrigger aria-label="Filter status transaksi">
              <SelectValue placeholder="Semua" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Semua Status</SelectItem>
              {TRANSACTION_STATUSES.map((st) => (
                <SelectItem key={st} value={st}>
                  {TRANSACTION_STATUS_LABELS[st]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-end gap-2">
        {hasActiveFilter && (
          <Button type="button" variant="ghost" size="sm" onClick={handleReset}>
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Filter
          </Button>
        )}
        <Button type="submit" size="sm">
          <Filter className="h-3.5 w-3.5" />
          Terapkan Filter
        </Button>
      </div>
    </form>
  );
}
