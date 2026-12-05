import * as React from "react";
import { AppShell } from "@/components/layout/AppShell";
import { getStoreSettings } from "@/services/settings.service";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const settings = await getStoreSettings();

  return <AppShell storeName={settings.storeName}>{children}</AppShell>;
}

