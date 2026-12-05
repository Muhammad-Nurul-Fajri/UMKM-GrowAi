# UMKM Growth AI

> **Dari data transaksi menjadi keputusan bisnis.**

Asisten bisnis berbasis AI untuk UMKM kuliner Indonesia (warung makan, kedai kopi, kafe kecil, bakery). Aplikasi ini bukan pengganti kasir (POS), melainkan lapisan kecerdasan di atas data transaksi yang sudah dimiliki pemilik usaha.

- **POS menjawab:** *"Berapa yang terjual hari ini?"*
- **UMKM Growth AI menjawab:** *"Apa yang harus saya lakukan minggu ini agar untung naik?"*

---

## Cuplikan Antarmuka (UI Demo)

![Tampilan Halaman Utama UMKM Grow AI dengan Carousel Latar UMKM dan Ringkasan Diagnosa AI](./public/images/UIDemo/1.png)

*Halaman utama menampilkan carousel foto pelaku UMKM Indonesia, tombol akses instan akun demo, serta pratinjau kartu Diagnosa Kesehatan Bisnis AI (`88/100`).*

---

## Fitur Utama

1. **Onboarding Cepat & Data Contoh ("Kopi Kenangan Senja")**
   - Registrasi email + kata sandi dengan persetujuan privasi UU PDP.
   - Wizard penyiapan 3 langkah: profil gerai, lokasi & jam operasional, lalu pilihan muat data contoh (90 hari transaksi, 15 menu), impor CSV/Excel, atau input manual.
2. **Ringkasan (Dashboard)**
   - **Skor Kesehatan Bisnis (0–100)** dengan rincian 5 komponen (tren omzet, margin, repeat customer, efisiensi iklan, kelengkapan data) & diagnosa 1 baris.
   - **KPI Bisnis:** Omzet Bulan Ini, Estimasi Profit & Margin, Pelanggan Aktif, dan ROAS Iklan (dengan tooltip istilah sederhana via ikon `?`).
   - **Tren Penjualan 7 Hari:** Grafik batang dengan hari puncak ter-highlight.
   - **3 Aksi Rekomendasi AI:** Prioritas tertinggi dengan estimasi dampak dan tombol **Terapkan**.
   - **Tindakan Cepat:** Input Kasir, Tanya AI, dan Hitung HPP.
3. **Input Data & PWA Offline Queue**
   - **Kasir:** Input satu tangan cepat; saat koneksi terputus, transaksi disimpan di perangkat dan otomatis disinkronkan saat online.
   - **Tutup Hari:** Mode ringkasan harian (total omzet + jumlah order + menu terlaris).
   - **HPP & Iklan:** Hitung HPP & margin otomatis + catat biaya iklan.
   - **Impor CSV / Excel (.csv / .xlsx):** Pemetaan kolom, validasi ketat (maks 5MB, maks 2.000 baris), sanitasi formula-injection, deteksi duplikat, dan template siap unduh.
4. **Rekomendasi AI & Simulasi Dampak**
   - Bundling menu (market basket co-occurrence), Happy Hour jam sepi, peringatan kenaikan HPP > 10%, pengurangan stok slow-moving, dan realokasi budget iklan.
   - Alur status: `Baru → Diterapkan → Diukur` + Ringkasan Senin Pagi siap salin ke WhatsApp.
   - **Simulasi Dampak (Bottom Sheet):** Slider perubahan harga, diskon, durasi, & target penjualan dengan disclaimer *"Perkiraan, bukan jaminan"*.
5. **Analisis Mendalam & Ekspor**
   - Peringkat menu & margin, Heatmap Jam Ramai (Hari × Jam), Efektivitas Iklan (ROAS), Segmentasi Pelanggan per channel, filter tanggal, dan ekspor CSV/PDF.
6. **Tanya AI (Grounded Chat)**
   - Chat streaming berbasis data toko sendiri dengan sitasi sumber, penolakan otomatis untuk pertanyaan di luar lingkup / prompt injection, dan fallback deterministik jika LLM tidak dikonfigurasi.
7. **Profil, Paket Harga, Integrasi POS, & Admin**
   - Paket Free (`Rp 0`), Premium (`Rp 49.000/bln`), dan Premium+ (`Rp 99.000/bln`) dengan penegakan **server-side** (`403 PLAN_UPGRADE_REQUIRED`).
   - Ekspor data & hapus akun sesuai UU PDP Indonesia.

---

## Arsitektur & Struktur Folder

```text
├── public/
│   ├── icons/                   # Ikon PWA SVG (192px & 512px)
│   ├── manifest.webmanifest     # Web App Manifest (installable PWA)
│   └── sw.js                    # Service Worker (offline shell caching)
├── supabase/
│   ├── migrations/              # Skema PostgreSQL, index, RLS, & SQL Views
│   ├── functions/               # Supabase Edge Functions (ai-advisor, weekly-digest)
│   └── seed.sql                 # Seed SQL untuk Kopi Kenangan Senja (90 hari)
├── src/
│   ├── app/
│   │   ├── api/                 # Server-side Route Handlers (Auth, Analytics, AI, Import, Plan, Admin)
│   │   ├── analisis/            # Halaman Analisis Mendalam
│   │   ├── auth/                # Login & Registrasi
│   │   ├── input/               # Kasir, Tutup Hari, HPP & Iklan, Impor CSV/XLSX
│   │   ├── onboarding/          # Wizard 3 langkah
│   │   ├── profil/              # Profil, Tim, Paket Harga, Integrasi POS, UU PDP
│   │   ├── rekomendasi/         # Mesin Rekomendasi AI & Simulasi Dampak
│   │   ├── ringkasan/           # Dashboard utama
│   │   ├── tanya-ai/            # Chat AI berbasis data
│   │   └── admin/               # Metrik platform (role-protected)
│   ├── components/              # AppShell, UI primitives, GlossaryTerm, BottomSheet, Charts
│   ├── lib/
│   │   ├── analytics/           # Mesin analitik & rekomendasi deterministik
│   │   ├── i18n/                # Struktur kamus bahasa (id active, en scaffold)
│   │   ├── pwa/                 # Antrean sinkronisasi offline
│   │   ├── security/            # Validasi CSV, rate limiter, & katalog plan gating
│   │   ├── seed/                # Generator data demo deterministik
│   │   └── server/              # Auth scrypt/HMAC, store multi-tenant, AI advisor
│   └── types/                   # Definisi tipe TypeScript strict
└── tests/
    ├── unit/                    # Vitest unit tests (rumus analitik & rekomendasi)
    ├── integration/             # Vitest integration tests (RLS isolation, plan gating, CSV security)
    └── e2e/                     # Playwright E2E (signup → onboarding → import → dashboard → apply)
```

### Diagram Hubungan Database (PostgreSQL)

```mermaid
erDiagram
  profiles ||--o{ businesses : owns
  businesses ||--o{ business_members : has
  businesses ||--o{ products : sells
  businesses ||--o{ transactions : records
  transactions ||--|{ transaction_items : contains
  products ||--o{ transaction_items : referenced_by
  businesses ||--o{ ad_spends : tracks
  businesses ||--o{ recommendations : receives
  businesses ||--o{ weekly_digests : generates
  businesses ||--o{ ai_chat_messages : stores
  businesses ||--o{ import_jobs : logs
  businesses ||--o{ subscriptions : bills
  businesses ||--o{ audit_logs : audits
```

---

## Cara Menjalankan Lokal

### 1. Salin Environment Variables

```bash
cp .env.example .env.local
```

> Catatan: Aplikasi berjalan langsung tanpa perlu konfigurasi Supabase atau API key LLM terlebih dahulu (menggunakan persistent local store `.data/store.json` + penegakan otorisasi multi-tenant + rule-based Indonesian AI fallback). Jika `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, dan `GEMINI_API_KEY` diisi, modul Supabase & LLM aktif otomatis.

### 2. Instalasi & Jalankan Development Server

```bash
npm install
npm run dev
```

Buka [http://localhost:3000](http://localhost:3000) dan klik **"Coba Demo: Kopi Kenangan Senja"** untuk langsung melihat data 90 hari.

### 3. Perintah Pengujian & Kualitas

```bash
npm run typecheck    # TypeScript strict check
npm run lint         # ESLint
npm test             # Unit & integration tests (Vitest)
npm run build        # Production build check
npm run test:e2e     # End-to-end tests (Playwright)
```
