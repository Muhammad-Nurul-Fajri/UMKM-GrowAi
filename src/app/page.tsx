'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Activity,
  ArrowRight,
  BarChart3,
  Calculator,
  Check,
  CheckCircle2,
  Clock,
  Coffee,
  Cpu,
  Database,
  FileSpreadsheet,
  HelpCircle,
  Layers,
  Lightbulb,
  Lock,
  MessageCircle,
  Moon,
  Plug,
  Server,
  ShieldCheck,
  Sliders,
  Sparkles,
  Store,
  Sun,
  TrendingUp,
  WifiOff,
  Zap,
} from 'lucide-react';
import { useApp } from '@/components/providers/app-provider';
import { Button } from '@/components/ui/button';
import { Badge, Card, CardContent } from '@/components/ui/primitives';
import { PLAN_CATALOG } from '@/lib/security/plans';
import { idDictionary } from '@/lib/i18n/id';
import type { PlanTier } from '@/types/domain';

interface SystemInfoPayload {
  appName: string;
  tagline: string;
  version: string;
  status: string;
  checkedAt: string;
  runtime: {
    storageBackend: string;
    aiAdvisorMode: string;
    pwaOfflineSync: boolean;
    supportedLocales: string[];
  };
  limits: {
    maxImportFileMb: number;
    maxImportRows: number;
    minTransactionsForAi: number;
    defaultLowMarginThresholdPct: number;
    hppAlertThresholdPct: number;
  };
  security: {
    rowLevelSecurityTables: number;
    passwordHashing: string;
    sessionCookies: string;
    csvSanitization: string;
    compliance: string;
  };
}

const VALUE_STEPS = [
  {
    step: '01',
    icon: Store,
    title: 'Hubungkan Data yang Sudah Ada',
    desc: 'Catat transaksi cepat dari HP dalam 10 detik, ringkas total tutup hari, atau impor CSV/Excel dari aplikasi kasir Anda. Offline tetap tersimpan otomatis.',
  },
  {
    step: '02',
    icon: Cpu,
    title: 'Analitik Deterministik + Diagnosa AI',
    desc: 'Sistem menghitung margin HPP, jam ramai/sepi, ROAS iklan, dan keranjang belanja terlebih dahulu. AI hanya menerjemahkan angka nyata—tidak pernah mengarang.',
  },
  {
    step: '03',
    icon: TrendingUp,
    title: 'Jalankan Aksi & Ukur Hasilnya',
    desc: 'Terapkan paket bundling, promo jam sepi, atau penyesuaian harga langsung ke toko, lalu pantau perubahan margin sebelum dan sesudah penerapan.',
  },
];

const CORE_MODULES = [
  {
    icon: Activity,
    title: 'Skor Kesehatan Bisnis (0–100)',
    badge: 'Ringkasan',
    desc: 'Nilai gabungan dari 5 faktor: tren omzet (25), margin kotor (25), pelanggan repeat (20), efisiensi iklan (15), dan kelengkapan data (15).',
  },
  {
    icon: FileSpreadsheet,
    title: 'Input Kasir, Tutup Hari & Impor CSV/XLSX',
    badge: 'Input Data',
    desc: 'Form satu tangan ramah HP kelas menengah, antrean sync offline, pemetaan kolom otomatis, deteksi duplikat, serta template siap unduh.',
  },
  {
    icon: Lightbulb,
    title: 'Mesin Aksi Rekomendasi Mingguan',
    badge: 'Rekomendasi',
    desc: 'Saran bundling berbasis co-occurrence, Happy Hour jam sepi, peringatan HPP naik >10%, pengurangan stok lambat, dan Ringkasan Senin WhatsApp.',
  },
  {
    icon: Sliders,
    title: 'Simulasi Dampak Sebelum Eksekusi',
    badge: 'Premium+',
    desc: 'Uji skenario ubah harga, diskon promo, dan durasi program untuk melihat proyeksi omzet, margin, dan titik impas (BEP) dengan disclaimer jelas.',
  },
  {
    icon: BarChart3,
    title: 'Analisis Menu, Heatmap & ROAS',
    badge: 'Analisis',
    desc: 'Peringkat produk unggulan vs margin rendah, heatmap Hari × Jam (07:00–21:00), efektivitas iklan tiap platform, dan ekspor CSV/PDF.',
  },
  {
    icon: MessageCircle,
    title: 'Tanya AI Berbasis Data Toko',
    badge: 'Premium',
    desc: 'Chat streaming dengan sitasi sumber data nyata Anda, penolakan otomatis di luar lingkup usaha, serta pertahanan prompt-injection.',
  },
];

type SpecTab = 'arsitektur' | 'rumus' | 'keamanan';

export default function PublicLandingPage() {
  const router = useRouter();
  const { user, businesses, isLoadingSession, refreshSession, darkMode, toggleDarkMode, showToast } =
    useApp();

  const [demoLoading, setDemoLoading] = React.useState(false);
  const [activeSpecTab, setActiveSpecTab] = React.useState<SpecTab>('arsitektur');
  const [sysInfo, setSysInfo] = React.useState<SystemInfoPayload | null>(null);

  React.useEffect(() => {
    if (!isLoadingSession && user && businesses.length > 0) {
      router.replace('/ringkasan');
    }
  }, [isLoadingSession, user, businesses.length, router]);

  React.useEffect(() => {
    let cancelled = false;
    fetch('/api/system-info')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: SystemInfoPayload | null) => {
        if (!cancelled && data) setSysInfo(data);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleDemoLogin() {
    setDemoLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ demo: true }),
      });
      if (!res.ok) throw new Error('Gagal membuka akun demo');
      await refreshSession();
      showToast('Selamat datang di demo Kopi Kenangan Senja!', 'success');
      router.push('/ringkasan');
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setDemoLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Sticky Public Navigation */}
      <header className="sticky top-0 z-30 border-b border-border/80 bg-card/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <Link href="/" className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#0B6B4F] text-white shadow-sm">
              <Zap className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-extrabold tracking-tight text-foreground sm:text-base">
                UMKM Growth AI
              </p>
              <p className="truncate text-[11px] text-muted-foreground">
                Penasihat Bisnis Kuliner
              </p>
            </div>
          </Link>

          <nav
            aria-label="Navigasi informasi sistem"
            className="hidden items-center gap-6 text-sm font-semibold text-muted-foreground md:flex"
          >
            <a href="#cara-kerja" className="hover:text-foreground">
              Cara Kerja
            </a>
            <a href="#modul-sistem" className="hover:text-foreground">
              Modul Sistem
            </a>
            <a href="#spesifikasi" className="hover:text-foreground">
              Arsitektur & Keamanan
            </a>
            <a href="#paket-harga" className="hover:text-foreground">
              Paket Harga
            </a>
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={toggleDarkMode}
              aria-label={darkMode ? 'Aktifkan mode terang' : 'Aktifkan mode gelap'}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-border bg-background hover:bg-muted"
            >
              {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <Link href="/auth?mode=login" className="hidden sm:inline-flex">
              <Button type="button" variant="outline" size="sm">
                Masuk
              </Button>
            </Link>
            <Link href="/auth?mode=register">
              <Button type="button" size="sm">
                Daftar Gratis
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-12 px-4 py-6 sm:px-6 sm:py-10 lg:space-y-16 lg:px-8">
        {/* Hero Section: Responsive 1-col mobile -> 12-col desktop split */}
        <section aria-labelledby="hero-title" className="grid grid-cols-1 items-center gap-6 lg:grid-cols-12 lg:gap-8">
          <div className="space-y-5 lg:col-span-7">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="success">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                {sysInfo ? `Sistem Siaga • v${sysInfo.version}` : 'PWA Siap Offline'}
              </Badge>
              <Badge variant="info">Bukan Pengganti POS — Lapisan Kecerdasan</Badge>
            </div>

            <h1
              id="hero-title"
              className="text-3xl font-extrabold leading-tight tracking-tight text-foreground sm:text-4xl lg:text-5xl"
            >
              Dari data transaksi menjadi{' '}
              <span className="text-[#0B6B4F] dark:text-emerald-400">keputusan bisnis</span>{' '}
              siap jalan.
            </h1>

            <p className="max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              Aplikasi kasir hanya menjawab <em>&ldquo;laku berapa hari ini?&rdquo;</em>.{' '}
              <strong className="text-foreground">UMKM Growth AI</strong> membantu pemilik warung
              makan, kedai kopi, dan kafe kecil menjawab{' '}
              <strong className="text-foreground">
                &ldquo;apa yang harus saya lakukan minggu ini agar untung naik?&rdquo;
              </strong>
            </p>

            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <Button
                type="button"
                size="lg"
                onClick={handleDemoLogin}
                disabled={demoLoading}
                className="w-full bg-[#0B6B4F] text-white hover:bg-[#064E3B] sm:w-auto"
              >
                <Sparkles className="h-4 w-4 text-emerald-300" />
                {demoLoading ? 'Menyiapkan Demo...' : 'Coba Demo: Kopi Kenangan Senja'}
              </Button>

              <Link href="/auth?mode=register" className="w-full sm:w-auto">
                <Button type="button" variant="outline" size="lg" className="w-full sm:w-auto">
                  Daftar Usaha Baru (Gratis)
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>

            {/* Key Guarantees */}
            <div className="grid grid-cols-1 gap-2.5 pt-1 text-xs text-muted-foreground sm:grid-cols-3">
              <div className="flex items-center gap-2 rounded-xl border border-border bg-card px-3 py-2">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                <span>Siap dalam &lt; 2 menit</span>
              </div>
              <div className="flex items-center gap-2 rounded-xl border border-border bg-card px-3 py-2">
                <WifiOff className="h-4 w-4 shrink-0 text-emerald-600" />
                <span>Tahan koneksi lemah (PWA)</span>
              </div>
              <div className="flex items-center gap-2 rounded-xl border border-border bg-card px-3 py-2">
                <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
                <span>Privasi sesuai UU PDP</span>
              </div>
            </div>
          </div>

          {/* Right Column: Reference Prototype Visual Preview Card */}
          <div className="lg:col-span-5">
            <div className="hero-emerald-gradient rounded-[24px] p-5 text-white shadow-hero sm:p-6">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-300">
                    <Zap className="h-3.5 w-3.5" />
                    CONTOH TAMPILAN DATA DEMO
                  </p>
                  <p className="mt-1 text-xs text-emerald-100/85">Kopi Kenangan Senja • 90 Hari</p>
                  <div className="mt-1 flex items-baseline gap-2">
                    <span className="text-2xl font-extrabold">Sangat Baik</span>
                    <span className="text-base font-bold text-emerald-300">88/100</span>
                  </div>
                </div>
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/25 bg-white/10">
                  <Check className="h-5 w-5 text-emerald-300" />
                </span>
              </div>

              <div className="mt-4 rounded-2xl border border-white/10 bg-black/20 p-3.5 text-xs leading-relaxed text-emerald-50">
                <span className="font-bold text-amber-300">Diagnosa AI:</span> Jam ramai utama di
                07:00–09:00 &amp; 16:00–19:00. Perhatian: HPP Matcha Latte naik +32,1% sehingga
                margin turun ke 26%.
              </div>

              <div className="mt-4 grid grid-cols-2 gap-2.5 text-xs">
                <div className="rounded-2xl border border-white/15 bg-white/10 p-3">
                  <p className="text-emerald-100/80">Aksi #1: Bundling</p>
                  <p className="mt-1 font-bold text-white">Kopi Susu + Croissant</p>
                  <p className="mt-0.5 text-[11px] text-emerald-300">Estimasi +Rp 1,8jt/bln</p>
                </div>
                <div className="rounded-2xl border border-white/15 bg-white/10 p-3">
                  <p className="text-emerald-100/80">Aksi #2: Harga HPP</p>
                  <p className="mt-1 font-bold text-white">Evaluasi Matcha Latte</p>
                  <p className="mt-0.5 text-[11px] text-amber-300">Margin &lt; batas 30%</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Live System Status & Capabilities Strip */}
        <section aria-label="Status dan kapasitas sistem" className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardContent className="flex items-start gap-3 p-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-[#0B6B4F] dark:bg-emerald-950 dark:text-emerald-300">
                <Database className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <p className="text-[11px] font-bold uppercase text-muted-foreground">
                  Penyimpanan Data
                </p>
                <p className="mt-0.5 text-sm font-extrabold text-foreground">
                  {sysInfo?.runtime.storageBackend ?? 'PostgreSQL + RLS'}
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Isolasi multi-outlet pada {sysInfo?.security.rowLevelSecurityTables ?? 13} tabel
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="flex items-start gap-3 p-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-[#0B6B4F] dark:bg-emerald-950 dark:text-emerald-300">
                <Cpu className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <p className="text-[11px] font-bold uppercase text-muted-foreground">
                  Mesin Penasihat AI
                </p>
                <p className="mt-0.5 text-sm font-extrabold text-foreground">
                  {sysInfo?.runtime.aiAdvisorMode ?? 'Analitik Deterministik'}
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Min. {sysInfo?.limits.minTransactionsForAi ?? 10} transaksi sebelum memberi saran
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="flex items-start gap-3 p-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-700 dark:bg-sky-950 dark:text-sky-300">
                <FileSpreadsheet className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <p className="text-[11px] font-bold uppercase text-muted-foreground">
                  Kapasitas Impor
                </p>
                <p className="mt-0.5 text-sm font-extrabold text-foreground">
                  CSV &amp; XLSX (Maks {sysInfo?.limits.maxImportFileMb ?? 5}MB)
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Hingga {sysInfo?.limits.maxImportRows.toLocaleString('id-ID') ?? '2.000'} baris/unggah
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="flex items-start gap-3 p-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300">
                <ShieldCheck className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <p className="text-[11px] font-bold uppercase text-muted-foreground">
                  Keamanan &amp; Privasi
                </p>
                <p className="mt-0.5 text-sm font-extrabold text-foreground">
                  {sysInfo?.security.compliance ?? 'UU PDP Indonesia'}
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Ekspor data JSON &amp; hapus akun mandiri
                </p>
              </div>
            </CardContent>
          </Card>
        </section>

        {/* How It Works (3 Steps) */}
        <section id="cara-kerja" className="space-y-5">
          <div className="max-w-2xl">
            <Badge variant="default">ALUR KERJA SEDERHANA</Badge>
            <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
              Bagaimana UMKM Growth AI Bekerja?
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Dirancang khusus untuk pemilik usaha sibuk—tanpa istilah akuntansi yang rumit.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {VALUE_STEPS.map((item) => {
              const Icon = item.icon;
              return (
                <Card key={item.step} className="h-full">
                  <CardContent className="flex h-full flex-col justify-between gap-4 p-5">
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-50 text-[#0B6B4F] dark:bg-emerald-950 dark:text-emerald-300">
                          <Icon className="h-5 w-5" />
                        </span>
                        <span className="text-xs font-extrabold text-muted-foreground">
                          LANGKAH {item.step}
                        </span>
                      </div>
                      <h3 className="mt-4 text-base font-extrabold text-foreground">
                        {item.title}
                      </h3>
                      <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                        {item.desc}
                      </p>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </section>

        {/* Core Modules Breakdown */}
        <section id="modul-sistem" className="space-y-5">
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
            <div>
              <Badge variant="default">6 MODUL TERINTEGRASI</Badge>
              <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
                Semua Alat Bantu Keputusan Bisnis
              </h2>
            </div>
            <p className="text-xs text-muted-foreground">
              Responsif dari layar HP 360px hingga monitor desktop 1440px+
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {CORE_MODULES.map((mod) => {
              const Icon = mod.icon;
              return (
                <Card key={mod.title}>
                  <CardContent className="space-y-3 p-5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-[#0B6B4F] dark:bg-emerald-950 dark:text-emerald-300">
                        <Icon className="h-5 w-5" />
                      </span>
                      <Badge variant="muted">{mod.badge}</Badge>
                    </div>
                    <h3 className="text-base font-extrabold text-foreground">{mod.title}</h3>
                    <p className="text-sm leading-relaxed text-muted-foreground">{mod.desc}</p>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </section>

        {/* Detailed System Specs: Architecture, Formulas, Security */}
        <section id="spesifikasi" className="space-y-5">
          <div>
            <Badge variant="default">TRANSPARANSI SISTEM</Badge>
            <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
              Spesifikasi Teknis, Rumus Analitik &amp; Keamanan
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Pelajari bagaimana angka dihitung dan bagaimana data usaha Anda dilindungi.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-1.5 rounded-2xl bg-muted p-1 sm:max-w-lg">
            {[
              { id: 'arsitektur', label: 'Arsitektur' },
              { id: 'rumus', label: 'Rumus Analitik' },
              { id: 'keamanan', label: 'Keamanan & UU PDP' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveSpecTab(t.id as SpecTab)}
                className={`min-h-[42px] rounded-xl px-2 text-xs font-bold transition-colors sm:text-sm ${
                  activeSpecTab === t.id
                    ? 'bg-card text-[#0B6B4F] shadow-sm dark:text-emerald-300'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {activeSpecTab === 'arsitektur' && (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <Card>
                <CardContent className="space-y-3 p-5">
                  <h3 className="flex items-center gap-2 text-base font-extrabold">
                    <Layers className="h-5 w-5 text-[#0B6B4F]" />
                    Stack Frontend &amp; PWA
                  </h3>
                  <ul className="space-y-2 text-sm text-muted-foreground">
                    <li className="flex items-start gap-2">
                      <Check className="mt-1 h-4 w-4 shrink-0 text-emerald-600" />
                      <span>
                        <strong className="text-foreground">Next.js App Router + TypeScript Strict:</strong>{' '}
                        Code-splitting otomatis dan komponen grafik lazy-loaded.
                      </span>
                    </li>
                    <li className="flex items-start gap-2">
                      <Check className="mt-1 h-4 w-4 shrink-0 text-emerald-600" />
                      <span>
                        <strong className="text-foreground">Tailwind CSS + Recharts + Zod:</strong>{' '}
                        Validasi formulir di browser maupun server dengan pesan Bahasa Indonesia.
                      </span>
                    </li>
                    <li className="flex items-start gap-2">
                      <Check className="mt-1 h-4 w-4 shrink-0 text-emerald-600" />
                      <span>
                        <strong className="text-foreground">Offline-Tolerant Queue:</strong>{' '}
                        Input kasir disimpan lokal saat sinyal hilang dan disinkronkan otomatis saat
                        online.
                      </span>
                    </li>
                  </ul>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="space-y-3 p-5">
                  <h3 className="flex items-center gap-2 text-base font-extrabold">
                    <Server className="h-5 w-5 text-[#0B6B4F]" />
                    Backend, Database &amp; Edge AI
                  </h3>
                  <ul className="space-y-2 text-sm text-muted-foreground">
                    <li className="flex items-start gap-2">
                      <Check className="mt-1 h-4 w-4 shrink-0 text-emerald-600" />
                      <span>
                        <strong className="text-foreground">PostgreSQL + Supabase RLS:</strong>{' '}
                        13 tabel relasional terindeks <code>(business_id, occurred_at)</code> dan 4
                        SQL Views analitik.
                      </span>
                    </li>
                    <li className="flex items-start gap-2">
                      <Check className="mt-1 h-4 w-4 shrink-0 text-emerald-600" />
                      <span>
                        <strong className="text-foreground">Server-Side AI &amp; Fallback:</strong>{' '}
                        API key hanya tersimpan di environment server; jika LLM tidak aktif, mesin
                        aturan deterministik tetap bekerja penuh.
                      </span>
                    </li>
                    <li className="flex items-start gap-2">
                      <Check className="mt-1 h-4 w-4 shrink-0 text-emerald-600" />
                      <span>
                        <strong className="text-foreground">Server-Side Plan Gating:</strong>{' '}
                        Pembatasan fitur Free/Premium/Premium+ ditegakkan di API route (`403`), bukan
                        hanya tampilan UI.
                      </span>
                    </li>
                  </ul>
                </CardContent>
              </Card>
            </div>
          )}

          {activeSpecTab === 'rumus' && (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <Card>
                <CardContent className="space-y-3 p-5 text-sm">
                  <h3 className="flex items-center gap-2 text-base font-extrabold">
                    <Calculator className="h-5 w-5 text-[#0B6B4F]" />
                    Rumus Keuangan &amp; Iklan
                  </h3>
                  <div className="space-y-2.5">
                    <div className="rounded-xl bg-muted/60 p-3">
                      <p className="font-bold text-foreground">Margin Kotor Produk</p>
                      <p className="text-xs text-muted-foreground">
                        <code>(Harga Jual - HPP) / Harga Jual × 100%</code> • Menu di bawah{' '}
                        {sysInfo?.limits.defaultLowMarginThresholdPct ?? 30}% atau kenaikan HPP
                        &gt; {sysInfo?.limits.hppAlertThresholdPct ?? 10}% dalam 30 hari otomatis
                        ditandai.
                      </p>
                    </div>
                    <div className="rounded-xl bg-muted/60 p-3">
                      <p className="font-bold text-foreground">Kontribusi &amp; ROAS Iklan</p>
                      <p className="text-xs text-muted-foreground">
                        <code>Kontribusi = Omzet Produk / Total Omzet</code> •{' '}
                        <code>ROAS = Omzet Terkait Iklan / Biaya Iklan</code>.
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="space-y-3 p-5 text-sm">
                  <h3 className="flex items-center gap-2 text-base font-extrabold">
                    <Clock className="h-5 w-5 text-[#0B6B4F]" />
                    Deteksi Pola &amp; Ambang Data Aman
                  </h3>
                  <div className="space-y-2.5">
                    <div className="rounded-xl bg-muted/60 p-3">
                      <p className="font-bold text-foreground">Jam Ramai, Jam Sepi &amp; Bundling</p>
                      <p className="text-xs text-muted-foreground">
                        Jam puncak &amp; sepi dihitung dari persentil penjualan per jam. Paket
                        bundling dicari dari ko-okurensi (basket analysis) transaksi multi-menu.
                      </p>
                    </div>
                    <div className="rounded-xl bg-muted/60 p-3">
                      <p className="font-bold text-foreground">Anti Tebak-Tebakan (Zero Hallucination)</p>
                      <p className="text-xs text-muted-foreground">
                        Jika transaksi &lt; {sysInfo?.limits.minTransactionsForAi ?? 10}, sistem
                        menampilkan <em>&ldquo;Data belum cukup&rdquo;</em>. Simulasi selalu diberi
                        label <em>&ldquo;Perkiraan, bukan jaminan&rdquo;</em>.
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {activeSpecTab === 'keamanan' && (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <Card>
                <CardContent className="space-y-3 p-5 text-sm">
                  <h3 className="flex items-center gap-2 text-base font-extrabold">
                    <Lock className="h-5 w-5 text-[#0B6B4F]" />
                    Kontrol Keamanan Aplikasi (OWASP)
                  </h3>
                  <ul className="space-y-2 text-muted-foreground">
                    <li>• Isolasi tenant: User A tidak pernah dapat membaca/mengubah data User B.</li>
                    <li>
                      • Autentikasi: Password policy min 8 karakter + scrypt + cookie sesi{' '}
                      <code>HttpOnly</code> &amp; <code>SameSite=Lax</code> + lockout gagal login.
                    </li>
                    <li>
                      • Perlindungan Impor CSV/XLSX: batas 5MB / 2.000 baris dan blokir formula
                      injeksi (<code>=</code>, <code>+</code>, <code>-</code>, <code>@</code>).
                    </li>
                    <li>
                      • Header keamanan: CSP, HSTS, <code>X-Frame-Options: DENY</code>,{' '}
                      <code>nosniff</code>, serta rate limiting endpoint AI &amp; auth.
                    </li>
                  </ul>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="space-y-3 p-5 text-sm">
                  <h3 className="flex items-center gap-2 text-base font-extrabold">
                    <ShieldCheck className="h-5 w-5 text-[#0B6B4F]" />
                    Privasi Data &amp; Kepatuhan UU PDP
                  </h3>
                  <ul className="space-y-2 text-muted-foreground">
                    <li>• Persetujuan pemrosesan data eksplisit saat registrasi akun baru.</li>
                    <li>• Minimisasi PII: email, telepon, dan secret tidak dikirim ke prompt LLM.</li>
                    <li>• Hak portabilitas: ekspor seluruh data usaha dalam format JSON kapan saja.</li>
                    <li>• Hak penghapusan: hapus akun &amp; seluruh data bisnis secara permanen + log audit.</li>
                  </ul>
                </CardContent>
              </Card>
            </div>
          )}
        </section>

        {/* Pricing Section (Single source of truth from PLAN_CATALOG) */}
        <section id="paket-harga" className="space-y-5">
          <div className="max-w-2xl">
            <Badge variant="default">TRANSPARAN &amp; TERJANGKAU</Badge>
            <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
              Pilihan Paket Sesuai Skala Usaha
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Mulai gratis untuk merapikan catatan, tingkatkan kapan saja saat bisnis bertumbuh.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {(['free', 'premium', 'premium_plus'] as PlanTier[]).map((tierId) => {
              const plan = PLAN_CATALOG[tierId];
              const highlighted = tierId === 'premium';
              return (
                <Card
                  key={tierId}
                  className={
                    highlighted
                      ? 'border-2 border-[#0B6B4F] shadow-hero/20'
                      : ''
                  }
                >
                  <CardContent className="flex h-full flex-col justify-between gap-4 p-5">
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-lg font-extrabold">{plan.name}</h3>
                        {highlighted && <Badge variant="success">Populer</Badge>}
                      </div>
                      <p className="text-2xl font-extrabold text-[#0B6B4F] dark:text-emerald-400">
                        {plan.priceLabel}
                      </p>
                      <p className="text-xs text-muted-foreground">{plan.tagline}</p>
                      <ul className="space-y-2 pt-2 text-xs text-muted-foreground">
                        {plan.bullets.map((bullet, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                            <span>{bullet}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <Link href="/auth?mode=register" className="w-full">
                      <Button
                        type="button"
                        variant={highlighted ? 'primary' : 'outline'}
                        className="w-full"
                      >
                        Mulai dengan {plan.name.split(' ')[0]}
                      </Button>
                    </Link>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </section>

        {/* POS Integrations & Plain-Language Glossary */}
        <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <Card>
            <CardContent className="space-y-3 p-5">
              <h2 className="flex items-center gap-2 text-base font-extrabold">
                <Plug className="h-5 w-5 text-[#0B6B4F]" />
                Konektor Kasir (POS) &amp; Mutasi QRIS
              </h2>
              <div className="space-y-2 text-xs">
                <div className="flex items-center justify-between rounded-xl border border-border p-3">
                  <div>
                    <p className="font-bold text-foreground">Impor CSV / Excel &amp; Mutasi QRIS</p>
                    <p className="text-muted-foreground">Tersedia dengan template &amp; pemetaan kolom</p>
                  </div>
                  <Badge variant="success">Tersedia</Badge>
                </div>
                <div className="flex items-center justify-between rounded-xl border border-border p-3">
                  <div>
                    <p className="font-bold text-foreground">Majoo POS &amp; BukuWarung</p>
                    <p className="text-muted-foreground">Sinkronisasi otomatis berbasis antarmuka adaptor</p>
                  </div>
                  <Badge variant="muted">Segera hadir</Badge>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="space-y-3 p-5">
              <h2 className="flex items-center gap-2 text-base font-extrabold">
                <HelpCircle className="h-5 w-5 text-[#0B6B4F]" />
                Kamus Istilah Sederhana
              </h2>
              <div className="space-y-2 text-xs leading-relaxed text-muted-foreground">
                <p className="rounded-xl bg-muted/60 p-2.5">{idDictionary.glossary.hpp}</p>
                <p className="rounded-xl bg-muted/60 p-2.5">{idDictionary.glossary.margin}</p>
                <p className="rounded-xl bg-muted/60 p-2.5">{idDictionary.glossary.roas}</p>
              </div>
            </CardContent>
          </Card>
        </section>
      </main>

      {/* Responsive Footer */}
      <footer className="border-t border-border bg-card">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-4 py-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div className="flex items-center gap-2">
            <Coffee className="h-4 w-4 text-[#0B6B4F]" />
            <span>
              <strong className="text-foreground">UMKM Growth AI</strong> — Dari data transaksi
              menjadi keputusan bisnis.
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <Link href="/auth?mode=login" className="font-semibold text-[#0B6B4F] hover:underline">
              Masuk Sekarang
            </Link>
            <Link
              href="/auth?mode=register"
              className="font-semibold text-[#0B6B4F] hover:underline"
            >
              Daftar Gratis
            </Link>
            <button
              type="button"
              onClick={handleDemoLogin}
              disabled={demoLoading}
              className="font-semibold text-foreground hover:underline"
            >
              Buka Demo Interaktif
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
