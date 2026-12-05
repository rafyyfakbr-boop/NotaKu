"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ReceiptText, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { MAIN_NAV_ITEMS, isNavItemActive } from "./navigation";

interface SidebarProps {
  storeName: string;
  onNavigate?: () => void;
  onCloseMobile?: () => void;
  isMobile?: boolean;
}

export function Sidebar({
  storeName,
  onNavigate,
  onCloseMobile,
  isMobile = false,
}: SidebarProps) {
  const pathname = usePathname();

  return (
    <div className="flex h-full flex-col bg-surface">
      {/* Brand */}
      <div className="flex h-16 items-center justify-between border-b border-border px-5">
        <Link
          href="/dashboard"
          onClick={onNavigate}
          className="flex items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-md"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <ReceiptText className="h-5 w-5" />
          </span>
          <div className="flex flex-col">
            <span className="text-base font-bold leading-tight tracking-tight text-dark">
              NotaKu
            </span>
            <span className="text-[11px] font-medium text-muted-foreground">
              Nota Manual & Thermal
            </span>
          </div>
        </Link>

        {isMobile && onCloseMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Tutup menu navigasi"
            className="flex h-10 w-10 items-center justify-center rounded-md text-muted-foreground hover:bg-secondary hover:text-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      {/* Navigation */}
      <nav aria-label="Navigasi utama" className="flex-1 space-y-1 px-3 py-4">
        {MAIN_NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = isNavItemActive(pathname, item);

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex items-center gap-3 rounded-md px-3 py-2.5 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                active
                  ? "bg-accent font-semibold text-accent-foreground"
                  : "font-medium text-foreground hover:bg-secondary hover:text-dark"
              )}
            >
              <Icon
                className={cn(
                  "h-4 w-4 shrink-0",
                  active ? "text-primary" : "text-muted-foreground"
                )}
              />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Store indicator */}
      <div className="border-t border-border px-4 py-3.5">
        <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
          Toko Aktif
        </p>
        <p className="mt-0.5 truncate text-sm font-semibold text-dark" title={storeName}>
          {storeName}
        </p>
      </div>
    </div>
  );
}

