# Laporan QA & Pengujian Keamanan — UMKM Growth AI

Laporan ini mencatat hasil verifikasi aktual dari build, static analysis, unit/integration tests (Vitest), serta end-to-end browser tests (Playwright) terhadap kriteria penerimaan dan standar OWASP Top 10.

---

## 1. Ringkasan Eksekusi Pengujian

| Pemeriksaan | Perintah | Hasil |
| :--- | :--- | :--- |
| TypeScript Strict Check | `npm run typecheck` (`tsc --noEmit`) | **LULUS** (0 error) |
| Linter | `npm run lint` (`eslint .`) | **LULUS** (0 error, 0 warning) |
| Unit & Integration Tests | `npm test` (`vitest run`) | **LULUS** (2 file, 9/9 test lulus) |
| Production Build | `npm run build` (`next build`) | **LULUS** (32/32 halaman statis & route API terkompilasi) |
| End-to-End Browser Tests | `npm run test:e2e` (`playwright test`) | **LULUS** (2/2 skenario E2E lulus pada Chrome mobile/desktop) |

---

## 2. Daftar Periksa Kriteria Penerimaan (Acceptance Criteria)

| No | Kriteria Penerimaan | Status | Bukti Verifikasi |
| :--- | :--- | :--- | :--- |
| 1 | Pengguna baru dapat daftar, buat usaha, muat data contoh, dan melihat dashboard terisi < 2 menit | **PASS** | Diverifikasi E2E (`tests/e2e/smoke.spec.ts` selesai dalam 6,8 detik: registrasi → onboarding 3 langkah → dashboard terisi). |
| 2 | Semua aksi utama terjangkau satu jempol di layar 360px tanpa horizontal scroll | **PASS** | Diverifikasi E2E (`scrollWidth <= clientWidth`) pada lebar `360px`, `390px`, `430px`, `768px`, `1024px`, `1440px`; target sentuh tombol/navigasi minimal `44px`. |
| 3 | Setiap rekomendasi menampilkan alasan dengan angka nyata, estimasi dampak, & aksi terapkan/simulasikan/nanti | **PASS** | Diverifikasi di `src/lib/analytics/engine.ts`, `tests/unit/analytics.test.ts`, dan UI `/rekomendasi` serta `/ringkasan`. |
| 4 | Paket Free tidak bisa mengakses fitur Premium/Premium+ (ditegakkan di server, bukan hanya UI) | **PASS** | Diverifikasi di `tests/integration/security-rls-plan.test.ts` dan E2E (`POST /api/recommendations/simulate` mengembalikan `403` untuk akun Free). |
| 5 | User A tidak pernah bisa membaca atau mengubah data User B | **PASS** | Diverifikasi melalui `supabase/migrations/202612050002_rls_and_views.sql` (RLS aktif di 13 tabel) dan `tests/integration/security-rls-plan.test.ts` (`getUserBusinessRole` mengembalikan `null`). |
| 6 | Impor CSV rusak atau berbahaya gagal dengan aman dan pesan jelas | **PASS** | Diverifikasi di `tests/integration/security-rls-plan.test.ts` dan E2E Playwright (`=CMD("calc")` ditolak dengan pesan Bahasa Indonesia `"formula berbahaya"`). |
| 7 | Seluruh teks Bahasa Indonesia alami, tanpa lorem ipsum, fitur belum jadi dilabeli `"Segera hadir"` | **PASS** | Seluruh layar menggunakan kamus & teks Bahasa Indonesia; Google/OTP Auth dan Majoo/BukuWarung dilabeli `"Segera hadir"`. |
| 8 | Desain cocok dengan prototipe referensi (palet hijau zamrud, hero card gradien, kartu AI, bottom nav 4 tab) | **PASS** | Terimplementasi pada `src/app/globals.css`, `src/components/layout/app-shell.tsx`, dan `src/app/ringkasan/page.tsx`. |

---

## 3. Pemetaan Keamanan OWASP Top 10

| Kategori OWASP Top 10 | Kontrol yang Diimplementasikan | Lokasi Kode |
| :--- | :--- | :--- |
| **A01 Broken Access Control** | Supabase RLS pada semua 13 tabel (`is_business_member`, `has_business_role`), pengecekan keanggotaan & peran (`owner`/`admin`/`kasir`) di `requireBusinessContext`, serta penegakan server-side plan gating (`403 PLAN_UPGRADE_REQUIRED`). | [202612050002_rls_and_views.sql](file:///d:/Fajri/START-UP/UMKM-GrowAI/supabase/migrations/202612050002_rls_and_views.sql), [api-helpers.ts](file:///d:/Fajri/START-UP/UMKM-GrowAI/src/lib/server/api-helpers.ts) |
| **A02 Cryptographic Failures** | Password di-hash menggunakan `crypto.scryptSync` + salt acak 16-byte (`timingSafeEqual`), cookie sesi ditandatangani HMAC-SHA256 (`HttpOnly`, `SameSite=Lax`), serta HSTS & tidak ada secret di kode klien. | [auth.ts](file:///d:/Fajri/START-UP/UMKM-GrowAI/src/lib/server/auth.ts), [next.config.ts](file:///d:/Fajri/START-UP/UMKM-GrowAI/next.config.ts) |
| **A03 Injection (SQL, XSS, CSV, Prompt)** | Query terparameterisasi, tidak memakai `dangerouslySetInnerHTML`, sanitasi tag HTML & formula CSV (`=`, `+`, `-`, `@`) saat impor & ekspor, validasi Zod di seluruh input API, dan pertahanan prompt-injection pada asisten AI. | [csv.ts](file:///d:/Fajri/START-UP/UMKM-GrowAI/src/lib/security/csv.ts), [schemas.ts](file:///d:/Fajri/START-UP/UMKM-GrowAI/src/lib/validation/schemas.ts), [ai-advisor.ts](file:///d:/Fajri/START-UP/UMKM-GrowAI/src/lib/server/ai-advisor.ts) |
| **A04 Insecure Design** | Pemisahan tegas antara kalkulasi analitik deterministik dengan lapisan bahasa LLM; fallback berbasis aturan deterministik; penolakan otomatis jika data < 10 transaksi; disclaimer *"Perkiraan, bukan jaminan"*. | [engine.ts](file:///d:/Fajri/START-UP/UMKM-GrowAI/src/lib/analytics/engine.ts), [ai-advisor.ts](file:///d:/Fajri/START-UP/UMKM-GrowAI/supabase/functions/ai-advisor/index.ts) |
| **A05 Security Misconfiguration** | Security headers (`Content-Security-Policy`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`), `poweredByHeader: false`, dan CORS allow-list di middleware. | [next.config.ts](file:///d:/Fajri/START-UP/UMKM-GrowAI/next.config.ts), [middleware.ts](file:///d:/Fajri/START-UP/UMKM-GrowAI/src/middleware.ts) |
| **A06 Vulnerable & Outdated Components** | Menggunakan `exceljs` + `papaparse` untuk parsing Excel/CSV dan meniadakan paket `xlsx` lama yang rentan. | [package.json](file:///d:/Fajri/START-UP/UMKM-GrowAI/package.json) |
| **A07 Identification & Auth Failures** | Kebijakan kata sandi minimal 8 karakter (huruf + angka), rate limiting pada registrasi/login/AI chat/impor, dan penguncian sementara setelah 5 kali gagal masuk. | [rate-limit.ts](file:///d:/Fajri/START-UP/UMKM-GrowAI/src/lib/security/rate-limit.ts), [login/route.ts](file:///d:/Fajri/START-UP/UMKM-GrowAI/src/app/api/auth/login/route.ts) |
| **A08 Software & Data Integrity Failures** | Validasi skema output JSON LLM (Zod), batasan ukuran berkas unggahan (`<= 5MB`, maks 2.000 baris), serta deteksi duplikat transaksi saat impor. | [csv.ts](file:///d:/Fajri/START-UP/UMKM-GrowAI/src/lib/security/csv.ts), [ai-advisor.ts](file:///d:/Fajri/START-UP/UMKM-GrowAI/src/lib/server/ai-advisor.ts) |
| **A09 Security Logging & Monitoring** | Pencatatan `audit_logs` untuk registrasi, login, perubahan paket, perubahan status rekomendasi, impor CSV, ekspor & penghapusan data (UU PDP). | [store.ts](file:///d:/Fajri/START-UP/UMKM-GrowAI/src/lib/server/store.ts), [admin/page.tsx](file:///d:/Fajri/START-UP/UMKM-GrowAI/src/app/admin/page.tsx) |
| **A10 Server-Side Request Forgery (SSRF)** | Tidak ada URL eksternal dinamis dari input pengguna yang dipanggil oleh server; panggilan LLM hanya menuju endpoint tetap Google Gemini API menggunakan env var server. | [ai-advisor.ts](file:///d:/Fajri/START-UP/UMKM-GrowAI/src/lib/server/ai-advisor.ts) |
