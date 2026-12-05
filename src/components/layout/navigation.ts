import {
  LayoutDashboard,
  FilePlus2,
  History,
  BarChart3,
  Settings,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  matchPrefix?: string;
}

export const MAIN_NAV_ITEMS: NavItem[] = [
  {
    label: "Dashboard",
    href: "/dashboard",
    icon: LayoutDashboard,
    matchPrefix: "/dashboard",
  },
  {
    label: "Buat Nota",
    href: "/create-transaction",
    icon: FilePlus2,
    matchPrefix: "/create-transaction",
  },
  {
    label: "Riwayat Transaksi",
    href: "/transactions",
    icon: History,
    matchPrefix: "/transactions",
  },
  {
    label: "Laporan",
    href: "/reports",
    icon: BarChart3,
    matchPrefix: "/reports",
  },
  {
    label: "Pengaturan",
    href: "/settings",
    icon: Settings,
    matchPrefix: "/settings",
  },
];

export function isNavItemActive(pathname: string, item: NavItem): boolean {
  if (pathname === item.href) {
    return true;
  }
  if (item.matchPrefix && pathname.startsWith(`${item.matchPrefix}/`)) {
    return true;
  }
  return false;
}

