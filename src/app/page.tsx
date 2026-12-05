'use client';

import * as React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Activity,
  ArrowRight,
  Award,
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
  Users,
  WifiOff,
  Zap,
} from 'lucide-react';
import { useApp } from '@/components/providers/app-provider';
import { Button } from '@/components/ui/button';
import { Badge, Card, CardContent } from '@/components/ui/primitives';
import { RevealOnScroll } from '@/components/ui/scroll-reveal';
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

const MSME_SHOWCASE = [
  {
    src: '/images/msme/umkm-owner.jpg',
    alt: 'Pelaku UMKM kuliner mengemas produk camilan lokal sambil memantau penjualan melalui laptop dan ponsel',
    tag: 'Operasional Harian',
    title: 'Dari Meja Kasir ke Keputusan Tepat',
    desc: 'Cocok untuk pemilik kedai kopi, bakery, dan kuliner rumahan yang ingin tahu menu mana yang paling untung tanpa ribet bikin laporan manual.',
    metric: 'Hitung margin otomatis tiap menu',
  },
  {
    src: '/images/msme/umkm-market.jpg',
    alt: 'Suasana sentra kuliner dan gerai UMKM Indonesia yang ramai pengunjung',
    tag: 'Gerai & Sentra Kuliner',
    title: 'Baca Pola Jam Ramai & Jam Sepi',
    desc: 'Saat gerai ramai pagi/sore dan sepi siang hari, sistem menandai waktu terbaik untuk promo Happy Hour agar dapur dan stok tetap produktif.',
    metric: 'Heatmap penjualan 07:00–21:00',
  },
  {
    src: '/images/msme/umkm-awards.jpg',
    alt: 'Para pelaku UMKM berprestasi menerima penghargaan UMKM Awards 2026',
    tag: 'UMKM Naik Kelas',
    title: 'Tumbuh, Berkembang & Berkelanjutan',
    desc: 'Dengan catatan penjualan rapi, kontrol biaya bahan baku (HPP), dan strategi mingguan terukur, UMKM lokal lebih siap bertumbuh jangka panjang.',
    metric: 'Ukur dampak sebelum & sesudah aksi',
  },
];

const VALUE_STEPS = [
  {
    step: '01',
    icon: Store,
    title: 'Masukkan Data yang Sudah Anda Punya',
    desc: 'Catat transaksi cepat dari HP dalam 10 detik, isi total omzet tutup hari, atau unggah file CSV/Excel dari kasir lama. Tetap jalan walau sinyal lemah.',
  },
  {
    step: '02',
    icon: Cpu,
    title: 'Sistem Menghitung Angka Secara Pasti',
    desc: 'Mesin analitik menghitung keuntungan bersih (margin), jam paling ramai, dan menu yang sering dibeli bersamaan. AI hanya menjelaskan angka nyata—tidak mengarang.',
  },
  {
    step: '03',
    icon: TrendingUp,
    title: 'Jalankan Aksi Mingguan & Ukur Hasil',
    desc: 'Dapatkan saran praktis seperti paket bundling atau penyesuaian harga saat bahan naik, lalu pantau hasilnya langsung dari HP Anda.',
  },
];

const CORE_MODULES = [
  {
    icon: Activity,
    title: 'Skor Kesehatan Bisnis (0–100)',
    badge: 'Ringkasan',
    desc: 'Satu angka sederhana untuk tahu kondisi usaha minggu ini, lengkap dengan penjelasan 5 faktor pembentuknya.',
  },
  {
    icon: FileSpreadsheet,
    title: 'Input Kasir, Tutup Hari & Impor CSV/XLSX',
    badge: 'Input Data',
    desc: 'Input satu tangan cepat, mode tutup hari bagi yang sibuk, plus impor Excel/CSV hingga 2.000 baris dengan penyaring anti-duplikat.',
  },
  {
    icon: Lightbulb,
    title: '3 Aksi Rekomendasi AI Prioritas',
    badge: 'Rekomendasi',
    desc: 'Paket bundling menu laris, promo jam sepi, alarm HPP bahan naik >10%, pengurangan stok lambat, dan Ringkasan Senin siap kirim ke WhatsApp.',
  },
  {
    icon: Sliders,
    title: 'Simulasi Dampak Sebelum Jalan',
    badge: 'Premium+',
    desc: 'Geser slider harga, diskon, dan durasi promo untuk melihat perkiraan omzet serta titik balik modal (BEP) sebelum diterapkan.',
  },
  {
    icon: BarChart3,
    title: 'Analisis Menu, Jam Ramai & Iklan',
    badge: 'Analisis',
    desc: 'Peringkat menu unggulan vs margin tipis, peta jam ramai Hari × Jam, perhitungan ROAS iklan, dan ekspor laporan CSV/PDF.',
  },
  {
    icon: MessageCircle,
    title: 'Tanya AI Berbasis Data Sendiri',
    badge: 'Premium',
    desc: 'Tanya jawab dengan bahasa sehari-hari seperti "Menu apa paling untung?". AI menjawab dengan menyebut sumber data toko Anda.',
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
            className="hidden items-center gap-5 text-sm font-semibold text-muted-foreground lg:flex"
          >
            <a href="#galeri-umkm" className="hover:text-foreground">
              Potret UMKM
            </a>
            <a href="#cara-kerja" className="hover:text-foreground">
              Cara Kerja
            </a>
            <a href="#modul-sistem" className="hover:text-foreground">
              Fitur Sistem
            </a>
            <a href="#spesifikasi" className="hover:text-foreground">
              Teknologi &amp; Keamanan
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

      <main className="mx-auto max-w-6xl space-y-14 px-4 py-6 sm:px-6 sm:py-10 lg:space-y-20 lg:px-8">
        {/* Hero Section: Responsive 1-col mobile -> 12-col desktop split */}
        <section
          aria-labelledby="hero-title"
          className="grid grid-cols-1 items-center gap-7 lg:grid-cols-12 lg:gap-10"
        >
          <div className="space-y-5 lg:col-span-6">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="success">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                {sysInfo ? `Sistem Siaga • v${sysInfo.version}` : 'PWA Siap Offline'}
              </Badge>
              <Badge variant="info">Bukan Pengganti Kasir — Penasihat Bisnis</Badge>
            </div>

            <h1
              id="hero-title"
              className="text-3xl font-extrabold leading-tight tracking-tight text-foreground sm:text-4xl lg:text-[2.75rem]"
            >
              Dari data transaksi menjadi{' '}
              <span className="text-[#0B6B4F] dark:text-emerald-400">keputusan bisnis</span>{' '}
              yang mudah dijalankan.
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              Aplikasi kasir hanya menjawab <em>&ldquo;laku berapa hari ini?&rdquo;</em>.{' '}
              <strong className="text-foreground">UMKM Growth AI</strong> membantu pemilik warung
              makan, kedai kopi, dan kafe menjawab{' '}
              <strong className="text-foreground">
                &ldquo;menu apa yang perlu dipromosikan atau dinaikkan untungnya minggu ini?&rdquo;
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

            <div className="grid grid-cols-1 gap-2.5 pt-1 text-xs text-muted-foreground sm:grid-cols-3">
              <div className="flex items-center gap-2 rounded-xl border border-border bg-card px-3 py-2.5">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                <span>Mulai &lt; 2 menit</span>
              </div>
              <div className="flex items-center gap-2 rounded-xl border border-border bg-card px-3 py-2.5">
                <WifiOff className="h-4 w-4 shrink-0 text-emerald-600" />
                <span>Tetap jalan saat offline</span>
              </div>
              <div className="flex items-center gap-2 rounded-xl border border-border bg-card px-3 py-2.5">
                <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
                <span>Data aman (UU PDP)</span>
              </div>
            </div>
          </div>

          {/* Right Column: Visual MSME Photo + Live Health Preview Overlay */}
          <div className="space-y-4 lg:col-span-6">
            <div className="relative overflow-hidden rounded-[24px] border border-border bg-card shadow-card">
              <div className="relative aspect-[16/10] w-full overflow-hidden">
                <Image
                  src="/images/msme/umkm-owner.jpg"
                  alt="Pelaku UMKM Indonesia menyiapkan produk lokal dengan dukungan data digital"
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/15 to-transparent" />
                <div className="absolute bottom-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2 text-white sm:bottom-4 sm:left-4 sm:right-4">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">
                      DIBANGUN UNTUK UMKM KULINER
                    </p>
                    <p className="text-sm font-bold sm:text-base">
                      Bahasa Sederhana • Tanpa Istilah Rumit
                    </p>
                  </div>
                  <Badge variant="success" className="border-0 bg-emerald-500 text-emerald-950">
                    Siap Pakai di HP
                  </Badge>
                </div>
              </div>
            </div>

            {/* Compact Health Score Preview Card */}
            <div className="hero-emerald-gradient rounded-[24px] p-5 text-white shadow-hero">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-300">
                    <Zap className="h-3.5 w-3.5" />
                    CONTOH DIAGNOSA DATA DEMO
                  </p>
                  <div className="mt-1 flex flex-wrap items-baseline gap-2">
                    <span className="text-xl font-extrabold sm:text-2xl">Sangat Baik</span>
                    <span className="text-sm font-bold text-emerald-300">88/100</span>
                    <span className="text-xs text-emerald-100/80">• Kopi Kenangan Senja</span>
                  </div>
                </div>
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/25 bg-white/10">
                  <Check className="h-5 w-5 text-emerald-300" />
                </span>
              </div>

              <div className="mt-3 grid grid-cols-1 gap-2.5 text-xs sm:grid-cols-2">
                <div className="rounded-2xl border border-white/15 bg-white/10 p-3">
                  <p className="text-emerald-100/80">Rekomendasi #1 (Bundling)</p>
                  <p className="mt-0.5 font-bold text-white">Kopi Susu + Croissant</p>
                  <p className="mt-0.5 text-[11px] text-emerald-300">Estimasi +Rp 1,8jt/bln</p>
                </div>
                <div className="rounded-2xl border border-white/15 bg-white/10 p-3">
                  <p className="text-emerald-100/80">Peringatan Modal (HPP)</p>
                  <p className="mt-0.5 font-bold text-white">Matcha Latte Naik +32,1%</p>
                  <p className="mt-0.5 text-[11px] text-amber-300">Margin turun ke 26%</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Live System Status & Capabilities Strip */}
        <RevealOnScroll>
          <section
            aria-label="Ringkasan status dan kapasitas sistem"
            className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4"
          >
            <Card>
              <CardContent className="flex items-start gap-3 p-4">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-[#0B6B4F] dark:bg-emerald-950 dark:text-emerald-300">
                  <Database className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <p className="text-[11px] font-bold uppercase text-muted-foreground">
                    Penyimpanan Aman
                  </p>
                  <p className="mt-0.5 text-sm font-extrabold text-foreground">
                    {sysInfo?.runtime.storageBackend ?? 'PostgreSQL + RLS'}
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Data tiap usaha terpisah ketat di {sysInfo?.security.rowLevelSecurityTables ?? 13}{' '}
                    tabel.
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
                    Kecerdasan Bisnis
                  </p>
                  <p className="mt-0.5 text-sm font-extrabold text-foreground">
                    {sysInfo?.runtime.aiAdvisorMode ?? 'Mesin Aturan Deterministik'}
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Butuh min. {sysInfo?.limits.minTransactionsForAi ?? 10} transaksi sebelum
                    memberi saran.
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
                    Impor File Mudah
                  </p>
                  <p className="mt-0.5 text-sm font-extrabold text-foreground">
                    CSV &amp; Excel (Maks {sysInfo?.limits.maxImportFileMb ?? 5}MB)
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Sekali unggah hingga{' '}
                    {sysInfo?.limits.maxImportRows.toLocaleString('id-ID') ?? '2.000'} baris
                    penjualan.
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
                    Hak Privasi Data
                  </p>
                  <p className="mt-0.5 text-sm font-extrabold text-foreground">
                    {sysInfo?.security.compliance ?? 'UU PDP Indonesia'}
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Pemilik bisa unduh atau hapus data kapan saja.
                  </p>
                </div>
              </CardContent>
            </Card>
          </section>
        </RevealOnScroll>

        {/* MSME Photo Showcase Gallery */}
        <section id="galeri-umkm" className="space-y-6">
          <RevealOnScroll>
            <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
              <div className="max-w-2xl">
                <Badge variant="default">
                  <Users className="h-3.5 w-3.5" />
                  POTRET EKOSISTEM UMKM INDONESIA
                </Badge>
                <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
                  Mendampingi Pelaku Usaha Kuliner Naik Kelas
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Dari warung oleh-oleh, kedai kopi, hingga pelaku UMKM berprestasi—data penjualan
                  yang rapi membantu setiap usaha mengambil keputusan lebih percaya diri.
                </p>
              </div>
              <Badge variant="muted" className="w-fit">
                <Award className="h-3.5 w-3.5 text-[#0B6B4F]" />
                Fokus Kuliner &amp; Ritel Lokal
              </Badge>
            </div>
          </RevealOnScroll>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {MSME_SHOWCASE.map((item, idx) => (
              <RevealOnScroll key={item.src} delayMs={idx * 90} variant="scale-up">
                <Card className="group h-full overflow-hidden transition-shadow duration-300 hover:shadow-lg">
                  <div className="relative aspect-[16/10] w-full overflow-hidden bg-muted">
                    <Image
                      src={item.src}
                      alt={item.alt}
                      fill
                      sizes="(max-width: 768px) 100vw, 33vw"
                      className="object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                    />
                    <div className="absolute left-3 top-3">
                      <Badge
                        variant="default"
                        className="border-0 bg-white/90 text-[#064E3B] shadow-sm backdrop-blur-sm dark:bg-black/75 dark:text-emerald-300"
                      >
                        {item.tag}
                      </Badge>
                    </div>
                  </div>
                  <CardContent className="flex flex-col justify-between gap-3 p-5">
                    <div>
                      <h3 className="text-base font-extrabold text-foreground">{item.title}</h3>
                      <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                        {item.desc}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 rounded-xl bg-emerald-50/70 px-3 py-2 text-xs font-bold text-[#0B6B4F] dark:bg-emerald-950/50 dark:text-emerald-300">
                      <CheckCircle2 className="h-4 w-4 shrink-0" />
                      <span>{item.metric}</span>
                    </div>
                  </CardContent>
                </Card>
              </RevealOnScroll>
            ))}
          </div>
        </section>

        {/* How It Works (3 Steps) */}
        <section id="cara-kerja" className="space-y-5">
          <RevealOnScroll>
            <div className="max-w-2xl">
              <Badge variant="default">ALUR KERJA SEDERHANA</Badge>
              <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
                Bagaimana UMKM Growth AI Bekerja?
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Cukup 3 langkah praktis—dirancang untuk pemilik usaha sibuk tanpa latar belakang
                akuntansi atau IT.
              </p>
            </div>
          </RevealOnScroll>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {VALUE_STEPS.map((item, idx) => {
              const Icon = item.icon;
              return (
                <RevealOnScroll key={item.step} delayMs={idx * 90}>
                  <Card className="h-full">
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
                </RevealOnScroll>
              );
            })}
          </div>
        </section>

        {/* Core Modules Breakdown */}
        <section id="modul-sistem" className="space-y-5">
          <RevealOnScroll>
            <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
              <div>
                <Badge variant="default">6 MODUL LENGKAP</Badge>
                <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
                  Semua Fitur yang Anda Butuhkan di Satu Tempat
                </h2>
              </div>
              <p className="text-xs text-muted-foreground">
                Nyaman dipakai di HP 360px, tablet, maupun komputer kasir
              </p>
            </div>
          </RevealOnScroll>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {CORE_MODULES.map((mod, idx) => {
              const Icon = mod.icon;
              return (
                <RevealOnScroll key={mod.title} delayMs={(idx % 3) * 80}>
                  <Card className="h-full">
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
                </RevealOnScroll>
              );
            })}
          </div>
        </section>

        {/* Detailed System Specs: Architecture, Formulas, Security */}
        <section id="spesifikasi" className="space-y-5">
          <RevealOnScroll>
            <div>
              <Badge variant="default">PENJELASAN SISTEM TRANSPARAN</Badge>
              <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
                Cara Kerja Teknis, Rumus Hitung &amp; Keamanan Data
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Dijelaskan dengan bahasa sederhana agar Anda yakin setiap angka dan rekomendasi
                dapat dipertanggungjawabkan.
              </p>
            </div>
          </RevealOnScroll>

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
                    Aplikasi Ringan &amp; Tahan Offline (PWA)
                  </h3>
                  <ul className="space-y-2 text-sm text-muted-foreground">
                    <li className="flex items-start gap-2">
                      <Check className="mt-1 h-4 w-4 shrink-0 text-emerald-600" />
                      <span>
                        <strong className="text-foreground">Bisa Dipasang Seperti Aplikasi:</strong>{' '}
                        Dibangun dengan Next.js App Router, TypeScript strict, dan Service Worker
                        sehingga ringan dibuka di HP Android kelas menengah.
                      </span>
                    </li>
                    <li className="flex items-start gap-2">
                      <Check className="mt-1 h-4 w-4 shrink-0 text-emerald-600" />
                      <span>
                        <strong className="text-foreground">Antrean Sinkronisasi Offline:</strong>{' '}
                        Jika internet warung terputus saat mencatat kasir, data tersimpan aman di HP
                        dan otomatis terkirim saat sinyal kembali.
                      </span>
                    </li>
                    <li className="flex items-start gap-2">
                      <Check className="mt-1 h-4 w-4 shrink-0 text-emerald-600" />
                      <span>
                        <strong className="text-foreground">Validasi Ketat Dua Sisi:</strong> Setiap
                        input diperiksa di layar HP dan di server menggunakan skema Zod.
                      </span>
                    </li>
                  </ul>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="space-y-3 p-5">
                  <h3 className="flex items-center gap-2 text-base font-extrabold">
                    <Server className="h-5 w-5 text-[#0B6B4F]" />
                    Server, Database &amp; Mesin AI Terjaga
                  </h3>
                  <ul className="space-y-2 text-sm text-muted-foreground">
                    <li className="flex items-start gap-2">
                      <Check className="mt-1 h-4 w-4 shrink-0 text-emerald-600" />
                      <span>
                        <strong className="text-foreground">Database Terstruktur (PostgreSQL):</strong>{' '}
                        13 tabel relasional terindeks plus 4 tampilan analitik cepat dengan kebijakan
                        Row Level Security (RLS).
                      </span>
                    </li>
                    <li className="flex items-start gap-2">
                      <Check className="mt-1 h-4 w-4 shrink-0 text-emerald-600" />
                      <span>
                        <strong className="text-foreground">AI Tidak Pernah Mengarang Angka:</strong>{' '}
                        Semua hitungan dilakukan di server terlebih dahulu, dan tersedia mode
                        aturan otomatis jika koneksi LLM sedang tidak aktif.
                      </span>
                    </li>
                    <li className="flex items-start gap-2">
                      <Check className="mt-1 h-4 w-4 shrink-0 text-emerald-600" />
                      <span>
                        <strong className="text-foreground">Kontrol Paket di Server:</strong> Hak
                        akses fitur Free, Premium, dan Premium+ dijaga langsung oleh server.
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
                    Rumus Untung, Modal &amp; Iklan
                  </h3>
                  <div className="space-y-2.5">
                    <div className="rounded-xl bg-muted/60 p-3">
                      <p className="font-bold text-foreground">Margin Kotor Produk</p>
                      <p className="text-xs text-muted-foreground">
                        <code>(Harga Jual - HPP) / Harga Jual × 100%</code> • Jika margin di bawah{' '}
                        {sysInfo?.limits.defaultLowMarginThresholdPct ?? 30}% atau biaya bahan naik
                        &gt; {sysInfo?.limits.hppAlertThresholdPct ?? 10}% dalam 30 hari, sistem
                        langsung memberi peringatan.
                      </p>
                    </div>
                    <div className="rounded-xl bg-muted/60 p-3">
                      <p className="font-bold text-foreground">Kontribusi Menu &amp; ROAS Iklan</p>
                      <p className="text-xs text-muted-foreground">
                        <code>Kontribusi = Omzet Produk / Total Omzet</code> •{' '}
                        <code>ROAS = Omzet dari Iklan / Biaya Iklan</code>.
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="space-y-3 p-5 text-sm">
                  <h3 className="flex items-center gap-2 text-base font-extrabold">
                    <Clock className="h-5 w-5 text-[#0B6B4F]" />
                    Cara Deteksi Jam Ramai &amp; Bundling
                  </h3>
                  <div className="space-y-2.5">
                    <div className="rounded-xl bg-muted/60 p-3">
                      <p className="font-bold text-foreground">Jam Ramai, Jam Sepi &amp; Paket Hemat</p>
                      <p className="text-xs text-muted-foreground">
                        Jam ramai &amp; sepi dihitung dari pola transaksi per jam. Paket bundling
                        diambil dari menu yang paling sering dibeli bersama dalam satu struk.
                      </p>
                    </div>
                    <div className="rounded-xl bg-muted/60 p-3">
                      <p className="font-bold text-foreground">Jujur Saat Data Belum Cukup</p>
                      <p className="text-xs text-muted-foreground">
                        Jika transaksi masih di bawah {sysInfo?.limits.minTransactionsForAi ?? 10},
                        aplikasi menampilkan <em>&ldquo;Data belum cukup&rdquo;</em> daripada
                        menebak. Semua simulasi berlabel <em>&ldquo;Perkiraan, bukan jaminan&rdquo;</em>.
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
                    <li>• Isolasi usaha ketat: Pemilik A tidak dapat melihat atau mengubah data Pemilik B.</li>
                    <li>
                      • Sesi &amp; kata sandi aman: sandi minimal 8 karakter di-hash dengan scrypt,
                      cookie sesi <code>HttpOnly</code>, dan penguncian otomatis jika salah login 5x.
                    </li>
                    <li>
                      • Impor CSV/XLSX aman: maks 5MB / 2.000 baris dan menolak formula berbahaya (
                      <code>=</code>, <code>+</code>, <code>-</code>, <code>@</code>).
                    </li>
                    <li>
                      • Header proteksi browser (CSP, HSTS, anti-clickjacking) dan pembatas laju
                      (rate limiting) pada endpoint AI.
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
                    <li>• Persetujuan pemrosesan data yang jelas saat pendaftaran akun baru.</li>
                    <li>• Minimisasi data pribadi: email, nomor HP, dan rahasia akun tidak dikirim ke AI.</li>
                    <li>• Hak portabilitas: unduh seluruh data usaha Anda dalam format JSON kapan saja.</li>
                    <li>• Hak hapus akun: hapus akun beserta seluruh data bisnis secara permanen.</li>
                  </ul>
                </CardContent>
              </Card>
            </div>
          )}
        </section>

        {/* Pricing Section */}
        <section id="paket-harga" className="space-y-5">
          <RevealOnScroll>
            <div className="max-w-2xl">
              <Badge variant="default">TRANSPARAN &amp; TERJANGKAU</Badge>
              <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
                Pilihan Paket Sesuai Kebutuhan Usaha
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Mulai gratis tanpa kartu kredit, naik paket kapan saja saat usaha Anda berkembang.
              </p>
            </div>
          </RevealOnScroll>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {(['free', 'premium', 'premium_plus'] as PlanTier[]).map((tierId, idx) => {
              const plan = PLAN_CATALOG[tierId];
              const highlighted = tierId === 'premium';
              return (
                <RevealOnScroll key={tierId} delayMs={idx * 90}>
                  <Card
                    className={
                      highlighted ? 'h-full border-2 border-[#0B6B4F] shadow-hero/20' : 'h-full'
                    }
                  >
                    <CardContent className="flex h-full flex-col justify-between gap-4 p-5">
                      <div className="space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="text-lg font-extrabold">{plan.name}</h3>
                          {highlighted && <Badge variant="success">Paling Populer</Badge>}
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
                </RevealOnScroll>
              );
            })}
          </div>
        </section>

        {/* POS Integrations & Plain-Language Glossary */}
        <RevealOnScroll>
          <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <Card>
              <CardContent className="space-y-3 p-5">
                <h2 className="flex items-center gap-2 text-base font-extrabold">
                  <Plug className="h-5 w-5 text-[#0B6B4F]" />
                  Konektor Kasir (POS) &amp; Mutasi QRIS
                </h2>
                <div className="space-y-2 text-xs">
                  <div className="flex items-center justify-between gap-2 rounded-xl border border-border p-3">
                    <div>
                      <p className="font-bold text-foreground">Impor CSV / Excel &amp; Mutasi QRIS</p>
                      <p className="text-muted-foreground">
                        Tersedia sekarang dengan template &amp; pemetaan kolom otomatis
                      </p>
                    </div>
                    <Badge variant="success" className="shrink-0">
                      Tersedia
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between gap-2 rounded-xl border border-border p-3">
                    <div>
                      <p className="font-bold text-foreground">Majoo POS &amp; BukuWarung</p>
                      <p className="text-muted-foreground">
                        Integrasi langsung otomatis berbasis adaptor
                      </p>
                    </div>
                    <Badge variant="muted" className="shrink-0">
                      Segera hadir
                    </Badge>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="space-y-3 p-5">
                <h2 className="flex items-center gap-2 text-base font-extrabold">
                  <HelpCircle className="h-5 w-5 text-[#0B6B4F]" />
                  Kamus Istilah Bisnis (Bahasa Sederhana)
                </h2>
                <div className="space-y-2 text-xs leading-relaxed text-muted-foreground">
                  <p className="rounded-xl bg-muted/60 p-2.5">{idDictionary.glossary.hpp}</p>
                  <p className="rounded-xl bg-muted/60 p-2.5">{idDictionary.glossary.margin}</p>
                  <p className="rounded-xl bg-muted/60 p-2.5">{idDictionary.glossary.roas}</p>
                </div>
              </CardContent>
            </Card>
          </section>
        </RevealOnScroll>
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
