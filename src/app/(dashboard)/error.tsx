"use client";

import { ErrorState } from "@/components/layout/ErrorState";

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <ErrorState
      title="Gagal memuat halaman"
      description={error.message || "Terjadi kesalahan yang tidak terduga."}
      onRetry={reset}
    />
  );
}

