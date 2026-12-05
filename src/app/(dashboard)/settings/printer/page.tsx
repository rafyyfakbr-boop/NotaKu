import Link from "next/link";
import { ArrowLeft, Store } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/button";
import { PrinterSettingsClient } from "@/components/printer/PrinterSettingsClient";
import { getStoreSettings } from "@/services/settings.service";

export const dynamic = "force-dynamic";

export default async function PrinterSettingsPage() {
  const settings = await getStoreSettings();

  return (
    <div>
      <div className="mb-2">
        <Button asChild variant="ghost" size="sm" className="-ml-2 text-muted-foreground">
          <Link href="/settings">
            <ArrowLeft className="h-4 w-4" />
            Kembali ke Pengaturan Toko
          </Link>
        </Button>
      </div>

      <PageHeader
        title="Pengaturan Printer Bluetooth"
        description="Kelola koneksi Bluetooth Classic SPP, lebar kertas thermal 58 mm / 80 mm, kepadatan cetak, auto-cut, dan test print."
        action={
          <Button asChild variant="outline">
            <Link href="/settings">
              <Store className="h-4 w-4" />
              Identitas Toko
            </Link>
          </Button>
        }
      />

      <PrinterSettingsClient storeName={settings.storeName} />
    </div>
  );
}

