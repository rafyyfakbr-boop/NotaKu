import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { Toaster } from "sonner";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "NotaKu — Pencatatan Transaksi & Cetak Nota Thermal",
  description:
    "Aplikasi pencatatan transaksi manual dan cetak struk thermal untuk toko dan usaha kecil.",
  applicationName: "NotaKu",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "NotaKu",
  },
};

export const viewport: Viewport = {
  themeColor: "#16A34A",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className={inter.variable}>
      <body className="min-h-screen bg-background text-foreground antialiased">
        {children}
        <Toaster position="top-right" richColors closeButton />
      </body>
    </html>
  );
}

