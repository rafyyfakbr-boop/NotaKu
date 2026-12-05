import { Settings } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { EmptyState } from "@/components/layout/EmptyState";

export default function SettingsPage() {
  return (
    <div>
      <PageHeader
        title="Pengaturan Toko"
        description="Atur identitas toko, rekening pembayaran, footer nota, dan ukuran kertas default."
      />

      <EmptyState
        icon={Settings}
        title="Pengaturan Identitas Toko"
        description="Form pengaturan toko akan diimplementasikan pada Phase 7."
      />
    </div>
  );
}

