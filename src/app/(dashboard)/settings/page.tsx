import Link from "next/link";
import { Bluetooth } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/button";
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
        action={
          <Button asChild variant="outline">
            <Link href="/settings/printer">
              <Bluetooth className="h-4 w-4" />
              Printer Bluetooth
            </Link>
          </Button>
        }
      />

      <StoreSettingsForm initialSettings={settings} />
    </div>
  );
}
