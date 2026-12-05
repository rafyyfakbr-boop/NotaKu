import { PageHeader } from "@/components/layout/PageHeader";
import { StoreSettingsForm } from "@/components/settings/StoreSettingsForm";
import { getStoreSettings } from "@/services/settings.service";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const settings = await getStoreSettings();

  return (
    <div>
      <PageHeader
        title="Pengaturan Toko"
        description="Atur identitas toko, rekening pembayaran, footer ucapan terima kasih, dan ukuran kertas default."
      />

      <StoreSettingsForm initialSettings={settings} />
    </div>
  );
}
