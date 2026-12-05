"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { BarChart3 } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatRupiah } from "@/lib/money";
import type { DailyRevenuePoint } from "@/services/dashboard.service";

interface RevenueChartProps {
  title: string;
  description?: string;
  data: DailyRevenuePoint[];
}

function formatAxisCurrency(value: number): string {
  if (value >= 1_000_000) {
    return `${(value / 1_000_000).toFixed(value % 1_000_000 === 0 ? 0 : 1)}jt`;
  }
  if (value >= 1_000) {
    return `${Math.round(value / 1_000)}rb`;
  }
  return String(value);
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{
    payload: DailyRevenuePoint;
  }>;
}

function RevenueTooltip({ active, payload }: CustomTooltipProps) {
  const item = payload?.[0]?.payload;
  if (!active || !item) {
    return null;
  }

  return (
    <div className="rounded-md border border-border bg-surface px-3 py-2 text-xs shadow-sm">
      <p className="font-semibold text-dark">{item.label}</p>
      <p className="mt-1 font-bold text-primary tabular-nums">
        {formatRupiah(item.revenue)}
      </p>
      <p className="text-muted-foreground">{item.count} transaksi selesai</p>
    </div>
  );
}

export function RevenueChart({ title, description, data }: RevenueChartProps) {
  const hasAnyRevenue = data.some((point) => point.revenue > 0);

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle>{title}</CardTitle>
        {description && <CardDescription>{description}</CardDescription>}
      </CardHeader>
      <CardContent>
        {!hasAnyRevenue ? (
          <div className="flex h-64 flex-col items-center justify-center rounded-md border border-dashed border-border bg-background/60 px-4 text-center">
            <BarChart3 className="h-8 w-8 text-muted-foreground/60" />
            <p className="mt-2 text-sm font-medium text-dark">
              Belum ada pemasukan pada periode ini
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Grafik pemasukan akan tampil otomatis setelah ada transaksi selesai.
            </p>
          </div>
        ) : (
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={data}
                margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 11, fill: "#6B7280" }}
                  tickLine={false}
                  axisLine={{ stroke: "#E5E7EB" }}
                  minTickGap={16}
                />
                <YAxis
                  tickFormatter={formatAxisCurrency}
                  tick={{ fontSize: 11, fill: "#6B7280" }}
                  tickLine={false}
                  axisLine={false}
                  width={48}
                />
                <Tooltip
                  cursor={{ fill: "#F0FDF4" }}
                  content={<RevenueTooltip />}
                />
                <Bar
                  dataKey="revenue"
                  fill="#16A34A"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={36}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

