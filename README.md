# NotaKu

**NotaKu** adalah aplikasi web pencatatan transaksi manual dan pencetakan nota thermal untuk pemilik toko dan usaha kecil. Aplikasi ini dirancang praktis tanpa kewajiban database produk, mendukung input banyak barang dalam satu nota, kalkulasi presisi otomatis, preview dan cetak struk thermal (**58 mm**, **80 mm**, dan **A4**), riwayat transaksi lengkap, laporan pemasukan + Export CSV, serta pengaturan identitas toko dinamis.

---

## Fitur Utama

1. **Dashboard Analitik (Data Asli Database)**
   - Ringkasan pemasukan hari ini, total transaksi hari ini, pemasukan bulan ini, dan rata-rata nilai transaksi.
   - Grafik pemasukan 14 hari terakhir (Recharts) dan daftar transaksi terbaru.
2. **Buat Nota Manual Multi-Item (`/create-transaction`)**
   - Nomor nota otomatis unik (`NK-YYYYMMDD-XXXX`).
   - Input bebas nama barang/jasa, quantity (mendukung angka desimal seperti `1.5 Kg`), satuan (saran cepat `Pcs`, `Kg`, `Pak`, `Box`, `Unit`, dll. atau ketik bebas), dan harga satuan.
   - Perhitungan otomatis subtotal item, total quantity, subtotal nota, diskon, pajak, dan grand total berbasis `decimal.js` (bebas floating-point error) serta validasi ulang di server.
   - Pilihan metode pembayaran: **Cash**, **Transfer**, **QRIS**, dan **Lainnya**.
   - Live **Preview Struk** sebelum transaksi disimpan.
3. **Preview & Cetak Struk Thermal (`/receipt/[id]`)**
   - Layout struk thermal tradisional monospaced dengan format 2 baris per item, garis pemisah dashed, wrapping nama barang panjang tanpa overlapping, dan informasi rekening (BCA / DANA) opsional.
   - Mendukung 3 ukuran kertas: **58 mm**, **80 mm (default)**, dan **A4**.
   - Menggunakan CSS `@media print` dan `@page` dinamis via browser print dialog (`react-to-print`), otomatis menyembunyikan seluruh elemen dashboard dan menyesuaikan tinggi struk dengan jumlah item.
4. **Riwayat Transaksi (`/transactions`)**
   - Pencarian nomor nota dan nama pelanggan.
   - Filter rentang tanggal, metode pembayaran, dan status.
   - Halaman detail transaksi, edit transaksi secara atomic (nomor nota dan riwayat tetap terjaga), cetak ulang struk, dan pembatalan transaksi (`CANCELLED`) yang otomatis dikecualikan dari laporan pemasukan.
5. **Laporan Pemasukan & Export CSV (`/reports`)**
   - Pemasukan harian, mingguan (7 hari), dan bulanan.
   - Filter periode custom dan preset cepat (Hari Ini, 7 Hari Terakhir, Bulan Ini, Tahun Ini).
   - Grafik pemasukan periode, ringkasan metode pembayaran, serta **Export CSV** (UTF-8 BOM, siap dibuka di Microsoft Excel).
6. **Pengaturan Identitas Toko (`/settings`)**
   - Atur nama toko, logo opsional (maks 500 KB), alamat, nomor telepon, rekening bank (BCA), dompet digital (DANA), footer nota, dan ukuran kertas default lengkap dengan **Live Preview Struk**.

---

## Tech Stack

- **Frontend:** Next.js 15 (App Router), React 19, TypeScript (strict), Tailwind CSS v4, shadcn/ui (Radix UI), Lucide React, Recharts
- **Form & Validation:** React Hook Form, Zod, `decimal.js`
- **Backend:** Next.js Server Actions, Route Handlers, Service Layer modular
- **Database:** Prisma ORM (v6) + SQLite (lokal, siap migrasi ke PostgreSQL)
- **Printing:** `react-to-print` + CSS `@media print` & `@page`
- **Testing:** Vitest (Unit & Integration Tests)

---

## Persyaratan Sistem

- Node.js `>= 20` (teruji pada Node.js `v24.15.0`)
- npm `>= 10`
- Git

---

## Instalasi & Setup Lokal

Jalankan perintah berikut secara berurutan pada terminal (Windows PowerShell):

```powershell
# 1. Masuk ke folder proyek
cd C:\laragon\www\NotaKu

# 2. Salin konfigurasi environment
Copy-Item .env.example .env

# 3. Install dependencies
npm install

# 4. Validasi schema, generate Prisma Client, dan jalankan migrasi awal SQLite
npx prisma validate
npx prisma generate
npx prisma migrate dev --name init

# 5. Isi data awal (StoreSettings default & akun admin)
npm run db:seed

# 6. Jalankan aplikasi di mode development
npm run dev
```

Buka browser dan akses `http://localhost:3000` (otomatis diarahkan ke `/dashboard`).

---

## Tips Pencetakan Printer Thermal

Pencetakan pada versi awal menggunakan **dialog cetak browser** (`window.print()` / `react-to-print`):

1. Buka halaman preview struk (`/receipt/[id]`) lalu pilih ukuran kertas **58 mm**, **80 mm**, atau **A4**.
2. Klik **Cetak Struk**.
3. Pada dialog print browser:
   - Pilih printer thermal Anda.
   - Atur **Margins** ke **None** (Tanpa Margin).
   - Nonaktifkan opsi **Headers and footers** agar URL dan nomor halaman browser tidak ikut tercetak.
   - Atur **Scale** ke **Default (100%)**.

---

## Daftar Perintah Penting

| Perintah | Keterangan |
| :--- | :--- |
| `npm run dev` | Menjalankan development server (`http://localhost:3000`) |
| `npm run build` | Build production Next.js untuk verifikasi penuh |
| `npm run start` | Menjalankan hasil production build |
| `npm run typecheck` | Pengecekan TypeScript strict mode (`tsc --noEmit`) |
| `npm run lint` | Pengecekan ESLint |
| `npm test` | Menjalankan seluruh unit & integration test (Vitest) |
| `npm run db:seed` | Menjalankan seed database (idempotent) |
| `npm run db:studio` | Membuka Prisma Studio untuk melihat isi database |

---

## Setup Database Supabase (PostgreSQL)

1. Buka proyek di Supabase Dashboard → klik **Connect** → tab **ORMs → Prisma**.
2. Salin **Transaction Pooler (port 6543)** ke `DATABASE_URL` (dengan `?pgbouncer=true`) dan **Session Pooler / Direct Connection (port 5432)** ke `DIRECT_URL` di file `.env` (lihat format pada `.env.example`).
   - Jika password mengandung karakter khusus (`@`, `#`, `/`, `?`, `%`), pastikan sudah di-URL-encode (misal `@` → `%40`).
3. Jalankan migrasi & seed:
   ```powershell
   npx prisma validate
   npx prisma generate
   npx prisma migrate dev --name init_supabase
   npm run db:seed
   ```
