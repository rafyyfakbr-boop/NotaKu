"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { format, startOfMonth, startOfYear, subDays } from "date-fns";
import { Download, Filter } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";

interface ReportFiltersProps {
  initialDateFrom: string;
  initialDateTo: string;
}

export function ReportFilters({
  initialDateFrom,
  initialDateTo,
}: ReportFiltersProps) {
  const router = useRouter();
  const [dateFrom, setDateFrom] = React.useState(initialDateFrom);
  const [dateTo, setDateTo] = React.useState(initialDateTo);

  React.useEffect(() => {
    setDateFrom(initialDateFrom);
    setDateTo(initialDateTo);
  }, [initialDateFrom, initialDateTo]);

  const navigateWithRange = (from: string, to: string) => {
    const params = new URLSearchParams();
    if (from) params.set("dateFrom", from);
    if (to) params.set("dateTo", to);
    router.push(`/reports?${params.toString()}`);
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    navigateWithRange(dateFrom, dateTo);
  };

  const applyPreset = (preset: "today" | "7days" | "month" | "year") => {
    const today = new Date();
    const to = format(today, "yyyy-MM-dd");
    let from = to;

    if (preset === "7days") {
      from = format(subDays(today, 6), "yyyy-MM-dd");
    } else if (preset === "month") {
      from = format(startOfMonth(today), "yyyy-MM-dd");
    } else if (preset === "year") {
      from = format(startOfYear(today), "yyyy-MM-dd");
    }

    setDateFrom(from);
    setDateTo(to);
    navigateWithRange(from, to);
  };

  const exportHref = `/api/reports/export?dateFrom=${encodeURIComponent(
    dateFrom
  )}&dateTo=${encodeURIComponent(dateTo)}`;

  return (
    <div className="rounded-lg border border-border bg-surface p-4 space-y-3">
      <form
        onSubmit={handleSubmit}
        className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between"
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:max-w-md flex-1">
          <div className="space-y-1">
            <Label htmlFor="report-date-from" className="text-xs text-muted-foreground">
              Dari Tanggal
            </Label>
            <Input
              id="report-date-from"
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
            />
          </div>

          <div className="space-y-1">
            <Label htmlFor="report-date-to" className="text-xs text-muted-foreground">
              Sampai Tanggal
            </Label>
            <Input
              id="report-date-to"
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button type="submit" size="sm">
            <Filter className="h-3.5 w-3.5" />
            Terapkan
          </Button>
          <Button asChild variant="outline" size="sm">
            <a href={exportHref}>
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </a>
          </Button>
        </div>
      </form>

      <div className="flex flex-wrap items-center gap-1.5 border-t border-border pt-3">
        <span className="mr-1 text-xs text-muted-foreground">Periode cepat:</span>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={() => applyPreset("today")}
        >
          Hari Ini
        </Button>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={() => applyPreset("7days")}
        >
          7 Hari Terakhir
        </Button>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={() => applyPreset("month")}
        >
          Bulan Ini
        </Button>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={() => applyPreset("year")}
        >
          Tahun Ini
        </Button>
      </div>
    </div>
  );
}

