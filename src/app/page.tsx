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
  ChevronDown,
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
  Quote,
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
import {
  HeroCarouselBackground,
  HeroCarouselControls,
  type CarouselSlide,
} from '@/components/ui/hero-carousel-bg';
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

const HERO_SLIDES: CarouselSlide[] = [
  {
    src: '/images/msme/umkm-qris.jpg',
    alt: 'Pemilik usaha batik mengelola transaksi QRIS, tablet kasir, dan pesanan online',
    label: 'UMKM Batik & Ritel — Pembayaran QRIS & Pesanan Online',
  },
  {
    src: '/images/msme/umkm-owner.jpg',
    alt: 'Pelaku UMKM kuliner mengemas camilan lokal sambil memantau penjualan digital',
    label: 'UMKM Kuliner — Pencatatan Margin & Pengemasan Harian',
  },
  {
    src: '/images/msme/umkm-digital-1.jpg',
    alt: 'Pelaku UMKM menunjukkan profil usaha dan ulasan pelanggan di ponsel',
    label: 'UMKM Go-Digital — Pantau Pelanggan dari Ponsel',
  },
  {
    src: '/images/msme/umkm-bazaar.jpg',
    alt: 'Pelaku usaha mikro melayani pelanggan di bazar kuliner UMKM',
    label: 'Bazar & Gerai UMKM — Catat Omzet Ramai Lebih Rapi',
  },
  {
    src: '/images/msme/umkm-craft.jpg',
    alt: 'Pengrajin dan penjual produk lokal berinteraksi dengan pembeli di gerai',
    label: 'Produk Lokal — Tingkatkan Nilai Transaksi & Bundling',
  },
  {
    src: '/images/msme/umkm-digital-2.jpg',
    alt: 'Pemilik usaha memamerkan katalog produk di media sosial dari toko',
    label: 'Promosi Digital — Ukur Efektivitas Iklan (ROAS)',
  },
  {
    src: '/images/msme/umkm-market.jpg',
    alt: 'Suasana sentra kuliner UMKM yang ramai pengunjung',
    label: 'Sentra Kuliner — Deteksi Jam Ramai & Jam Sepi',
  },
  {
    src: '/images/msme/umkm-awards.jpg',
    alt: 'Pelaku UMKM berprestasi menerima penghargaan UMKM Awards 2026',
    label: 'UMKM Awards — Bertumbuh Berkelanjutan Berbasis Data',
  },
];

const MSME_SHOWCASE = [
  {
    src: '/images/msme/umkm-qris.jpg',
    alt: 'Pemilik UMKM memantau mutasi QRIS dan dashboard dari tablet',
    tag: 'Kasir & QRIS',
    title: 'Data Harian Jadi Keputusan',
    desc: 'Pantau mutasi QRIS, tunai, dan pesanan online dalam satu ringkasan mudah.',
    metric: 'Otomatis hitung profit',
  },
  {
    src: '/images/msme/umkm-digital-1.jpg',
    alt: 'Pemilik UMKM menunjukkan performa toko di smartphone',
    tag: 'Ramah HP',
    title: 'Cukup Pakai Ponsel',
    desc: 'Dirancang ringan untuk HP Android, tetap jalan walau sinyal lemah.',
    metric: 'Mode offline siap sync',
  },
  {
    src: '/images/msme/umkm-bazaar.jpg',
    alt: 'Bazar kuliner dan transaksi langsung pelaku UMKM',
    tag: 'Kuliner & Bazar',
    title: 'Kenali Jam Ramai & Sepi',
    desc: 'Tahu kapan waktu terbaik untuk promo Happy Hour dan stok bahan.',
    metric: 'Heatmap jam 07–21',
  },
  {
    src: '/images/msme/umkm-awards.jpg',
    alt: 'Pelaku UMKM berprestasi menerima penghargaan UMKM Awards 2026',
    tag: 'Naik Kelas',
    title: 'Tumbuh Berkelanjutan',
    desc: 'Ukur dampak setiap promo & penyesuaian harga sebelum dan sesudah.',
    metric: 'Laporan rapi & terukur',
  },
];

const VALUE_STEPS = [
  {
    step: '01',
    icon: Store,
    title: 'Masukkan Data Anda',
    desc: 'Input kasir 10 detik, ringkasan tutup hari, atau impor CSV/Excel lama.',
  },
  {
    step: '02',
    icon: Cpu,
    title: 'Hitung Angka Pasti',
    desc: 'Sistem menghitung margin HPP, jam ramai, dan ROAS secara akurat.',
  },
  {
    step: '03',
    icon: Sparkles,
    title: 'Terima Saran Aksi AI',
    desc: 'Dapat saran bundling, promo jam sepi, dan alarm bahan naik >10%.',
  },
  {
    step: '04',
    icon: TrendingUp,
    title: 'Terapkan & Ukur Hasil',
    desc: 'Tandai aksi berjalan dan pantau kenaikan margin di dashboard Anda.',
  },
];

const CORE_MODULES = [
  {
    icon: Activity,
    title: 'Skor Kesehatan (0–100)',
    badge: 'Ringkasan',
    desc: 'Nilai kondisi bisnis minggu ini dari 5 faktor utama beserta diagnosa 1 baris.',
  },
  {
    icon: FileSpreadsheet,
    title: 'Input Kasir & Impor CSV',
    badge: 'Input Data',
    desc: 'Form satu tangan offline-ready, mode tutup hari, plus impor Excel/CSV maks 2.000 baris.',
  },
  {
    icon: Lightbulb,
    title: 'Aksi Rekomendasi AI',
    badge: 'Rekomendasi',
    desc: 'Bundling menu laris, Happy Hour jam sepi, alarm HPP, & Ringkasan Senin WhatsApp.',
  },
  {
    icon: Sliders,
    title: 'Simulasi Dampak',
    badge: 'Premium+',
    desc: 'Uji skenario ubah harga & diskon dengan slider sebelum diterapkan ke pelanggan.',
  },
  {
    icon: BarChart3,
    title: 'Analisis & Ekspor',
    badge: 'Analisis',
    desc: 'Peringkat margin menu, heatmap jam ramai, ROAS iklan, & unduh CSV/PDF.',
  },
  {
    icon: MessageCircle,
    title: 'Chat Tanya AI',
    badge: 'Premium',
    desc: 'Tanya jawab bahasa sehari-hari dengan jawaban yang selalu mengutip data Anda.',
  },
];

const USE_CASE_STORIES = [
  {
    type: 'Kedai Kopi (Contoh Demo)',
    owner: 'Mas Arya • Kopi Kenangan Senja',
    quote:
      'Menu Kopi Susu & Croissant sering dibeli bersamaan. Setelah dibuat paket hemat, rata-rata nilai struk langsung naik.',
    result: '+Rp 1,8jt/bln estimasi bundling',
  },
  {
    type: 'Warung Makan & Katering',
    owner: 'Ilustrasi Pengguna Warung',
    quote:
      'Mode Tutup Hari sangat membantu karena tidak perlu ketik satu per satu saat jam makan siang sedang penuh.',
    result: 'Catat omzet < 1 menit/hari',
  },
  {
    type: 'Bakery & Camilan Lokal',
    owner: 'Ilustrasi Pengguna Bakery',
    quote:
      'Alarm kenaikan harga bahan baku langsung memberi tahu ketika margin kue turun di bawah 30%.',
    result: 'Margin tetap terjaga aman',
  },
];

const FAQ_ITEMS = [
  {
    q: 'Apakah aplikasi ini menggantikan mesin kasir (POS) saya?',
    a: 'Tidak. Kasir (POS) menjawab "berapa yang laku hari ini?", sedangkan UMKM Growth AI adalah lapisan penasihat di atas data tersebut untuk menjawab "apa langkah bisnis terbaik minggu ini?".',
  },
  {
    q: 'Bagaimana jika internet di warung sedang lambat atau mati?',
    a: 'Aplikasi mendukung mode PWA offline. Transaksi kasir yang Anda catat saat offline disimpan di perangkat dan otomatis disinkronkan saat koneksi kembali.',
  },
  {
    q: 'Apakah data penjualan saya bisa dilihat pemilik usaha lain?',
    a: 'Tidak bisa. Setiap usaha diisolasi di server dan database menggunakan Row Level Security (RLS), sehingga Pemilik A tidak pernah dapat membaca atau mengubah data Pemilik B.',
  },
  {
    q: 'Apakah AI bisa mengarang angka yang tidak ada di data saya?',
    a: 'Tidak. Seluruh perhitungan margin, omzet, ROAS, dan jam ramai dihitung deterministik dari data transaksi Anda. Jika data di bawah 10 transaksi, sistem menampilkan "Data belum cukup".',
  },
  {
    q: 'Bisakah saya menghapus atau mengunduh seluruh data saya?',
    a: 'Bisa. Di menu Profil, tersedia tombol ekspor data format JSON serta penghapusan akun & data permanen sesuai prinsip UU PDP Indonesia.',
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
  const [slideIdx, setSlideIdx] = React.useState(0);
  const [carouselPaused, setCarouselPaused] = React.useState(false);
  const [openFaqIdx, setOpenFaqIdx] = React.useState<number | null>(0);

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

  React.useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (carouselPaused || prefersReduced) return;

    const timer = setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [carouselPaused]);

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
      {/* WordPress-style Top Announcement / Utility Bar */}
      <div className="bg-[#042F24] px-3 py-1.5 text-[11px] text-emerald-100 sm:px-6 lg:px-8">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2">
          <p className="truncate font-medium">
            Penasihat Bisnis AI untuk UMKM Kuliner Indonesia • Mode Offline Siap Pakai (PWA)
          </p>
          <div className="hidden shrink-0 items-center gap-4 sm:flex">
            <a href="#spesifikasi" className="hover:text-white hover:underline">
              Spesifikasi Sistem
            </a>
            <a href="#faq" className="hover:text-white hover:underline">
              Tanya Jawab (FAQ)
            </a>
          </div>
        </div>
      </div>

      {/* Sticky Main Header */}
      <header className="sticky top-0 z-30 border-b border-border/80 bg-card/95 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-2 px-3 sm:h-16 sm:px-6 lg:px-8">
          <Link href="/" className="flex min-w-0 items-center gap-2">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0B6B4F] text-white shadow-sm sm:h-10 sm:w-10 sm:rounded-2xl">
              <Zap className="h-4 w-4 sm:h-5 sm:w-5" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-extrabold tracking-tight text-foreground sm:text-base">
                UMKM Growth AI
              </p>
              <p className="truncate text-[10px] text-muted-foreground sm:text-[11px]">
                Penasihat Bisnis Kuliner
              </p>
            </div>
          </Link>

          <nav
            aria-label="Navigasi utama halaman publik"
            className="hidden items-center gap-5 text-sm font-semibold text-muted-foreground lg:flex"
          >
            <a href="#tentang" className="hover:text-foreground">
              Tentang
            </a>
            <a href="#galeri-umkm" className="hover:text-foreground">
              Potret UMKM
            </a>
            <a href="#cara-kerja" className="hover:text-foreground">
              Cara Kerja
            </a>
            <a href="#modul-sistem" className="hover:text-foreground">
              Fitur
            </a>
            <a href="#paket-harga" className="hover:text-foreground">
              Paket
            </a>
            <a href="#faq" className="hover:text-foreground">
              FAQ
            </a>
          </nav>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={toggleDarkMode}
              aria-label={darkMode ? 'Aktifkan mode terang' : 'Aktifkan mode gelap'}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-border bg-background hover:bg-muted sm:h-10 sm:w-10"
            >
              {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <Link href="/auth?mode=login" className="hidden sm:inline-flex">
              <Button type="button" variant="outline" size="sm">
                Masuk
              </Button>
            </Link>
            <Link href="/auth?mode=register">
              <Button type="button" size="sm" className="px-3 text-xs sm:px-4 sm:text-sm">
                Daftar Gratis
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Full-Bleed WordPress-Style Hero Section with MSME Photo Carousel Background */}
      <section
        aria-labelledby="hero-title"
        onMouseEnter={() => setCarouselPaused(true)}
        onMouseLeave={() => setCarouselPaused(false)}
        className="relative w-full overflow-hidden text-white"
      >
        <HeroCarouselBackground slides={HERO_SLIDES} activeIdx={slideIdx} />

        <div className="relative z-10 mx-auto max-w-6xl px-3 py-8 sm:px-6 sm:py-12 lg:px-8 lg:py-16">
          <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-12 lg:gap-10">
            <div className="space-y-4 lg:col-span-7">
              <div className="flex flex-wrap items-center gap-2">
                <Badge className="border-emerald-300/40 bg-emerald-500/20 text-emerald-200">
                  <span className="h-2 w-2 rounded-full bg-emerald-400" />
                  {sysInfo ? `Sistem Siaga • v${sysInfo.version}` : 'PWA Siap Offline'}
                </Badge>
                <Badge className="border-white/25 bg-white/10 text-white">
                  Bukan Pengganti Kasir
                </Badge>
              </div>

              <h1
                id="hero-title"
                className="text-2xl font-extrabold leading-tight tracking-tight sm:text-4xl lg:text-[2.85rem]"
              >
                Dari data transaksi menjadi{' '}
                <span className="text-emerald-300">keputusan bisnis</span> yang mudah dijalankan.
              </h1>

              <p className="max-w-xl text-sm leading-relaxed text-emerald-50/90 sm:text-base lg:text-lg">
                Aplikasi kasir hanya menjawab <em>&ldquo;laku berapa hari ini?&rdquo;</em>.{' '}
                <strong className="text-white">UMKM Growth AI</strong> membantu pemilik warung
                makan, kedai kopi, dan kafe tahu{' '}
                <strong className="text-white">
                  &ldquo;promo, bundling, dan harga apa yang perlu dijalankan minggu ini?&rdquo;
                </strong>
              </p>

              <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap">
                <Button
                  type="button"
                  size="lg"
                  onClick={handleDemoLogin}
                  disabled={demoLoading}
                  className="w-full bg-emerald-400 text-emerald-950 hover:bg-emerald-300 sm:w-auto"
                >
                  <Sparkles className="h-4 w-4" />
                  {demoLoading ? 'Menyiapkan Demo...' : 'Coba Demo: Kopi Kenangan Senja'}
                </Button>

                <Link href="/auth?mode=register" className="w-full sm:w-auto">
                  <Button
                    type="button"
                    variant="outline"
                    size="lg"
                    className="w-full border-white/35 bg-white/10 text-white hover:bg-white/20 sm:w-auto"
                  >
                    Daftar Usaha Baru (Gratis)
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
              </div>

              {/* 2-col on mobile */}
              <div className="grid grid-cols-2 gap-2 pt-1 text-[11px] sm:grid-cols-3 sm:text-xs">
                <div className="flex items-center gap-1.5 rounded-xl border border-white/15 bg-black/25 px-2.5 py-2 backdrop-blur-sm">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-300" />
                  <span>Mulai &lt; 2 menit</span>
                </div>
                <div className="flex items-center gap-1.5 rounded-xl border border-white/15 bg-black/25 px-2.5 py-2 backdrop-blur-sm">
                  <WifiOff className="h-3.5 w-3.5 shrink-0 text-emerald-300" />
                  <span>Tahan offline</span>
                </div>
                <div className="col-span-2 flex items-center gap-1.5 rounded-xl border border-white/15 bg-black/25 px-2.5 py-2 backdrop-blur-sm sm:col-span-1">
                  <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-300" />
                  <span>Privasi UU PDP</span>
                </div>
              </div>
            </div>

            {/* Right Glassmorphic Health Score Preview Card */}
            <div className="lg:col-span-5">
              <div className="rounded-[22px] border border-white/20 bg-black/40 p-4 backdrop-blur-md sm:p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-emerald-300 sm:text-[11px]">
                      <Zap className="h-3.5 w-3.5" />
                      CONTOH DIAGNOSA AI
                    </p>
                    <p className="mt-0.5 text-xs text-emerald-100/80">Kopi Kenangan Senja</p>
                    <div className="mt-1 flex items-baseline gap-2">
                      <span className="text-xl font-extrabold sm:text-2xl">Sangat Baik</span>
                      <span className="text-sm font-bold text-emerald-300">88/100</span>
                    </div>
                  </div>
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-emerald-300/40 bg-emerald-400/20">
                    <Check className="h-5 w-5 text-emerald-300" />
                  </span>
                </div>

                <div className="mt-3 space-y-1">
                  <div className="flex justify-between text-[11px] text-emerald-100/90">
                    <span>Skor Kesehatan Bisnis</span>
                    <span className="font-bold text-emerald-300">88%</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-white/15">
                    <div className="h-full w-[88%] rounded-full bg-emerald-400 transition-all duration-700" />
                  </div>
                </div>

                <div className="mt-3 grid grid-cols-2 gap-2 text-[11px] sm:text-xs">
                  <div className="rounded-xl border border-white/15 bg-white/10 p-2.5">
                    <p className="text-emerald-200/85">Bundling #1</p>
                    <p className="mt-0.5 font-bold text-white">Kopi + Croissant</p>
                    <p className="text-[10px] text-emerald-300">+Rp 1,8jt/bln</p>
                  </div>
                  <div className="rounded-xl border border-white/15 bg-white/10 p-2.5">
                    <p className="text-emerald-200/85">Peringatan HPP</p>
                    <p className="mt-0.5 font-bold text-white">Matcha +32,1%</p>
                    <p className="text-[10px] text-amber-300">Margin 26%</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <HeroCarouselControls
            slides={HERO_SLIDES}
            activeIdx={slideIdx}
            onPrev={() => setSlideIdx((i) => (i - 1 + HERO_SLIDES.length) % HERO_SLIDES.length)}
            onNext={() => setSlideIdx((i) => (i + 1) % HERO_SLIDES.length)}
            onSelect={setSlideIdx}
          />
        </div>
      </section>

      {/* WordPress-Style Key Highlights Ribbon (2-col on mobile) */}
      <div className="border-b border-border bg-card">
        <div className="mx-auto grid max-w-6xl grid-cols-2 divide-x divide-y divide-border/60 lg:grid-cols-4 lg:divide-y-0">
          {[
            { value: '90 Hari', label: 'Data Contoh Realistis' },
            { value: '15 Menu', label: 'Analisis Margin & HPP' },
            { value: '< 2 Menit', label: 'Dari Daftar ke Dashboard' },
            { value: '13 Tabel', label: 'Terisolasi RLS & UU PDP' },
          ].map((stat) => (
            <div key={stat.label} className="px-3 py-3 text-center sm:px-6 sm:py-4">
              <p className="text-base font-extrabold text-[#0B6B4F] dark:text-emerald-400 sm:text-xl">
                {stat.value}
              </p>
              <p className="text-[11px] font-medium text-muted-foreground sm:text-xs">
                {stat.label}
              </p>
            </div>
          ))}
        </div>
      </div>

      <main className="mx-auto max-w-6xl space-y-12 px-3 py-8 sm:space-y-16 sm:px-6 sm:py-12 lg:space-y-20 lg:px-8">
        {/* WordPress Editorial "About & Why Different" Split Section */}
        <RevealOnScroll>
          <section
            id="tentang"
            className="grid grid-cols-1 items-center gap-6 rounded-[24px] border border-border bg-card p-4 shadow-card sm:p-8 lg:grid-cols-12 lg:gap-10"
          >
            <div className="space-y-4 lg:col-span-6">
              <Badge variant="default">MENGAPA UMKM GROWTH AI?</Badge>
              <h2 className="text-xl font-extrabold leading-snug tracking-tight text-foreground sm:text-3xl">
                Kasir mencatat uang masuk. Kami mengubahnya jadi strategi untung.
              </h2>
              <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
                Banyak pemilik warung dan kafe sudah punya catatan kasir atau mutasi QRIS, tapi
                tetap bingung: <em>jam berapa paling sepi? menu mana yang diam-diam rugi karena bahan
                naik? paket hemat apa yang paling laku?</em>
              </p>
              <ul className="space-y-2 text-xs text-foreground sm:text-sm">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0B6B4F]" />
                  <span>Bahasa Indonesia sederhana—istilah HPP, Margin, &amp; ROAS dijelaskan.</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0B6B4F]" />
                  <span>Setiap saran AI menyertakan alasan dan angka asli toko Anda.</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0B6B4F]" />
                  <span>Bekerja di atas data kasir yang ada tanpa perlu ganti alat kasir.</span>
                </li>
              </ul>
              <div className="pt-1">
                <Button type="button" onClick={handleDemoLogin} disabled={demoLoading}>
                  <Sparkles className="h-4 w-4 text-emerald-400" />
                  Lihat Langsung di Akun Demo
                </Button>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl bg-muted">
                <Image
                  src="/images/msme/umkm-craft.jpg"
                  alt="Pelaku UMKM berinteraksi langsung dengan pelanggan di gerai produk lokal"
                  fill
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-cover"
                />
              </div>
            </div>
          </section>
        </RevealOnScroll>

        {/* Live System Status Strip — 2 cards per row on mobile */}
        <RevealOnScroll>
          <section
            aria-label="Ringkasan status dan kapasitas sistem"
            className="grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-4"
          >
            <Card>
              <CardContent className="flex flex-col gap-2 p-3 sm:flex-row sm:items-start sm:gap-3 sm:p-4">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-[#0B6B4F] dark:bg-emerald-950 dark:text-emerald-300">
                  <Database className="h-4 w-4 sm:h-5 sm:w-5" />
                </span>
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase text-muted-foreground sm:text-[11px]">
                    Penyimpanan
                  </p>
                  <p className="mt-0.5 break-words text-xs font-extrabold text-foreground sm:text-sm">
                    {sysInfo?.runtime.storageBackend ?? 'PostgreSQL + RLS'}
                  </p>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    Terisolasi {sysInfo?.security.rowLevelSecurityTables ?? 13} tabel
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="flex flex-col gap-2 p-3 sm:flex-row sm:items-start sm:gap-3 sm:p-4">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-[#0B6B4F] dark:bg-emerald-950 dark:text-emerald-300">
                  <Cpu className="h-4 w-4 sm:h-5 sm:w-5" />
                </span>
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase text-muted-foreground sm:text-[11px]">
                    Mesin AI
                  </p>
                  <p className="mt-0.5 break-words text-xs font-extrabold text-foreground sm:text-sm">
                    {sysInfo?.runtime.aiAdvisorMode ?? 'Aturan Deterministik'}
                  </p>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    Min. {sysInfo?.limits.minTransactionsForAi ?? 10} transaksi
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="flex flex-col gap-2 p-3 sm:flex-row sm:items-start sm:gap-3 sm:p-4">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-700 dark:bg-sky-950 dark:text-sky-300">
                  <FileSpreadsheet className="h-4 w-4 sm:h-5 sm:w-5" />
                </span>
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase text-muted-foreground sm:text-[11px]">
                    Impor File
                  </p>
                  <p className="mt-0.5 break-words text-xs font-extrabold text-foreground sm:text-sm">
                    CSV &amp; XLSX ({sysInfo?.limits.maxImportFileMb ?? 5}MB)
                  </p>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    Maks {sysInfo?.limits.maxImportRows.toLocaleString('id-ID') ?? '2.000'} baris
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="flex flex-col gap-2 p-3 sm:flex-row sm:items-start sm:gap-3 sm:p-4">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300">
                  <ShieldCheck className="h-4 w-4 sm:h-5 sm:w-5" />
                </span>
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase text-muted-foreground sm:text-[11px]">
                    Privasi Data
                  </p>
                  <p className="mt-0.5 break-words text-xs font-extrabold text-foreground sm:text-sm">
                    {sysInfo?.security.compliance ?? 'UU PDP Indonesia'}
                  </p>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    Ekspor &amp; hapus mandiri
                  </p>
                </div>
              </CardContent>
            </Card>
          </section>
        </RevealOnScroll>

        {/* MSME Photo Showcase Gallery — 2 cards per row on mobile */}
        <section id="galeri-umkm" className="space-y-4 sm:space-y-6">
          <RevealOnScroll>
            <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
              <div className="max-w-2xl">
                <Badge variant="default">
                  <Users className="h-3.5 w-3.5" />
                  POTRET EKOSISTEM UMKM INDONESIA
                </Badge>
                <h2 className="mt-2 text-xl font-extrabold tracking-tight text-foreground sm:text-3xl">
                  Mendampingi Pelaku Usaha Kuliner Naik Kelas
                </h2>
                <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
                  Dari warung, gerai bazar, hingga bisnis yang berkembang—data penjualan rapi
                  membantu Anda mengambil keputusan lebih cepat.
                </p>
              </div>
              <Badge variant="muted" className="w-fit">
                <Award className="h-3.5 w-3.5 text-[#0B6B4F]" />
                Fokus UMKM Lokal
              </Badge>
            </div>
          </RevealOnScroll>

          <div className="grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-4">
            {MSME_SHOWCASE.map((item, idx) => (
              <RevealOnScroll key={item.src} delayMs={idx * 80} variant="scale-up">
                <Card className="group h-full overflow-hidden transition-shadow duration-300 hover:shadow-lg">
                  <div className="relative aspect-[4/3] w-full overflow-hidden bg-muted sm:aspect-[16/10]">
                    <Image
                      src={item.src}
                      alt={item.alt}
                      fill
                      sizes="(max-width: 1024px) 50vw, 25vw"
                      className="object-cover transition-transform duration-500 group-hover:scale-[1.05]"
                    />
                    <div className="absolute left-2 top-2">
                      <Badge
                        variant="default"
                        className="border-0 bg-white/90 px-2 py-0.5 text-[10px] text-[#064E3B] shadow-sm backdrop-blur-sm dark:bg-black/75 dark:text-emerald-300"
                      >
                        {item.tag}
                      </Badge>
                    </div>
                  </div>
                  <CardContent className="flex flex-col justify-between gap-2 p-3 sm:gap-3 sm:p-4">
                    <div>
                      <h3 className="text-xs font-extrabold leading-snug text-foreground sm:text-sm">
                        {item.title}
                      </h3>
                      <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground sm:text-xs">
                        {item.desc}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 rounded-lg bg-emerald-50/70 px-2 py-1.5 text-[10px] font-bold text-[#0B6B4F] dark:bg-emerald-950/50 dark:text-emerald-300 sm:text-xs">
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">{item.metric}</span>
                    </div>
                  </CardContent>
                </Card>
              </RevealOnScroll>
            ))}
          </div>
        </section>

        {/* How It Works (4 Steps) — 2 cards per row on mobile */}
        <section id="cara-kerja" className="space-y-4 sm:space-y-5">
          <RevealOnScroll>
            <div className="max-w-2xl">
              <Badge variant="default">ALUR KERJA SEDERHANA</Badge>
              <h2 className="mt-2 text-xl font-extrabold tracking-tight text-foreground sm:text-3xl">
                Bagaimana UMKM Growth AI Bekerja?
              </h2>
              <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
                Cukup 4 langkah praktis—tanpa perlu paham akuntansi atau rumus rumit.
              </p>
            </div>
          </RevealOnScroll>

          <div className="grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-4">
            {VALUE_STEPS.map((item, idx) => {
              const Icon = item.icon;
              return (
                <RevealOnScroll key={item.step} delayMs={idx * 70}>
                  <Card className="h-full">
                    <CardContent className="flex h-full flex-col justify-between gap-2 p-3 sm:gap-3 sm:p-5">
                      <div>
                        <div className="flex items-center justify-between gap-1">
                          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-[#0B6B4F] dark:bg-emerald-950 dark:text-emerald-300 sm:h-11 sm:w-11 sm:rounded-2xl">
                            <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
                          </span>
                          <span className="text-[10px] font-extrabold text-muted-foreground sm:text-xs">
                            #{item.step}
                          </span>
                        </div>
                        <h3 className="mt-3 text-xs font-extrabold leading-snug text-foreground sm:text-base">
                          {item.title}
                        </h3>
                        <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground sm:text-sm">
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

        {/* Core Modules Breakdown — 2 cards per row on mobile */}
        <section id="modul-sistem" className="space-y-4 sm:space-y-5">
          <RevealOnScroll>
            <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
              <div>
                <Badge variant="default">6 MODUL LENGKAP</Badge>
                <h2 className="mt-2 text-xl font-extrabold tracking-tight text-foreground sm:text-3xl">
                  Semua Fitur di Satu Aplikasi
                </h2>
              </div>
              <p className="text-xs text-muted-foreground">
                Nyaman dipakai di HP 360px, tablet, hingga desktop
              </p>
            </div>
          </RevealOnScroll>

          <div className="grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-3">
            {CORE_MODULES.map((mod, idx) => {
              const Icon = mod.icon;
              return (
                <RevealOnScroll key={mod.title} delayMs={(idx % 3) * 70}>
                  <Card className="h-full transition-transform duration-200 hover:-translate-y-0.5">
                    <CardContent className="space-y-2 p-3 sm:space-y-3 sm:p-5">
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-[#0B6B4F] dark:bg-emerald-950 dark:text-emerald-300 sm:h-10 sm:w-10">
                          <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
                        </span>
                        <Badge variant="muted" className="px-2 py-0 text-[10px]">
                          {mod.badge}
                        </Badge>
                      </div>
                      <h3 className="text-xs font-extrabold leading-snug text-foreground sm:text-base">
                        {mod.title}
                      </h3>
                      <p className="text-[11px] leading-relaxed text-muted-foreground sm:text-sm">
                        {mod.desc}
                      </p>
                    </CardContent>
                  </Card>
                </RevealOnScroll>
              );
            })}
          </div>
        </section>

        {/* Detailed System Specs — 2 cards per row on mobile & desktop */}
        <section id="spesifikasi" className="space-y-4 sm:space-y-5">
          <RevealOnScroll>
            <div>
              <Badge variant="default">TRANSPARANSI SISTEM</Badge>
              <h2 className="mt-2 text-xl font-extrabold tracking-tight text-foreground sm:text-3xl">
                Teknologi, Rumus &amp; Keamanan Data
              </h2>
              <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
                Ketuk tab di bawah untuk melihat penjelasan ringkas yang jujur dan transparan.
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
                className={`min-h-[42px] rounded-xl px-1.5 text-[11px] font-bold transition-colors sm:px-2 sm:text-sm ${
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
            <div className="grid grid-cols-2 gap-2.5 sm:gap-4">
              <Card>
                <CardContent className="space-y-2 p-3 sm:space-y-3 sm:p-5">
                  <h3 className="flex items-center gap-1.5 text-xs font-extrabold sm:text-base">
                    <Layers className="h-4 w-4 shrink-0 text-[#0B6B4F] sm:h-5 sm:w-5" />
                    <span>Aplikasi &amp; Offline PWA</span>
                  </h3>
                  <ul className="space-y-1.5 text-[11px] text-muted-foreground sm:space-y-2 sm:text-sm">
                    <li className="flex items-start gap-1.5">
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                      <span>
                        <strong className="text-foreground">Ringan di HP:</strong> Next.js App
                        Router + PWA, cepat dimuat di Android menengah.
                      </span>
                    </li>
                    <li className="flex items-start gap-1.5">
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                      <span>
                        <strong className="text-foreground">Sinkron Otomatis:</strong> Input kasir
                        saat offline terkirim saat online.
                      </span>
                    </li>
                  </ul>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="space-y-2 p-3 sm:space-y-3 sm:p-5">
                  <h3 className="flex items-center gap-1.5 text-xs font-extrabold sm:text-base">
                    <Server className="h-4 w-4 shrink-0 text-[#0B6B4F] sm:h-5 sm:w-5" />
                    <span>Database &amp; Server AI</span>
                  </h3>
                  <ul className="space-y-1.5 text-[11px] text-muted-foreground sm:space-y-2 sm:text-sm">
                    <li className="flex items-start gap-1.5">
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                      <span>
                        <strong className="text-foreground">PostgreSQL + RLS:</strong> 13 tabel
                        terindeks menjaga data tiap gerai terpisah.
                      </span>
                    </li>
                    <li className="flex items-start gap-1.5">
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                      <span>
                        <strong className="text-foreground">Fallback Aturan:</strong> Tetap jalan
                        tanpa mengarang angka meski LLM nonaktif.
                      </span>
                    </li>
                  </ul>
                </CardContent>
              </Card>
            </div>
          )}

          {activeSpecTab === 'rumus' && (
            <div className="grid grid-cols-2 gap-2.5 sm:gap-4">
              <Card>
                <CardContent className="space-y-2 p-3 sm:space-y-3 sm:p-5">
                  <h3 className="flex items-center gap-1.5 text-xs font-extrabold sm:text-base">
                    <Calculator className="h-4 w-4 shrink-0 text-[#0B6B4F] sm:h-5 sm:w-5" />
                    <span>Margin Kotor Produk</span>
                  </h3>
                  <div className="space-y-1.5 text-[11px] text-muted-foreground sm:text-xs">
                    <div className="rounded-xl bg-muted/60 p-2.5">
                      <p className="font-bold text-foreground">(Harga - HPP) / Harga</p>
                      <p className="mt-0.5">
                        Menu &lt; {sysInfo?.limits.defaultLowMarginThresholdPct ?? 30}% atau HPP
                        naik &gt; {sysInfo?.limits.hppAlertThresholdPct ?? 10}% otomatis ditandai.
                      </p>
                    </div>
                    <div className="rounded-xl bg-muted/60 p-2.5">
                      <p className="font-bold text-foreground">ROAS Iklan</p>
                      <p className="mt-0.5">Omzet iklan dibagi biaya iklan per platform.</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="space-y-2 p-3 sm:space-y-3 sm:p-5">
                  <h3 className="flex items-center gap-1.5 text-xs font-extrabold sm:text-base">
                    <Clock className="h-4 w-4 shrink-0 text-[#0B6B4F] sm:h-5 sm:w-5" />
                    <span>Jam Ramai &amp; Batas Aman</span>
                  </h3>
                  <div className="space-y-1.5 text-[11px] text-muted-foreground sm:text-xs">
                    <div className="rounded-xl bg-muted/60 p-2.5">
                      <p className="font-bold text-foreground">Pola Jam &amp; Bundling</p>
                      <p className="mt-0.5">
                        Dihitung dari persentil jam ramai &amp; menu yang sering dibeli bersama.
                      </p>
                    </div>
                    <div className="rounded-xl bg-muted/60 p-2.5">
                      <p className="font-bold text-foreground">Anti Tebak-Tebakan</p>
                      <p className="mt-0.5">
                        Di bawah {sysInfo?.limits.minTransactionsForAi ?? 10} transaksi tampil
                        &ldquo;Data belum cukup&rdquo;.
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {activeSpecTab === 'keamanan' && (
            <div className="grid grid-cols-2 gap-2.5 sm:gap-4">
              <Card>
                <CardContent className="space-y-2 p-3 sm:space-y-3 sm:p-5">
                  <h3 className="flex items-center gap-1.5 text-xs font-extrabold sm:text-base">
                    <Lock className="h-4 w-4 shrink-0 text-[#0B6B4F] sm:h-5 sm:w-5" />
                    <span>Kontrol Keamanan</span>
                  </h3>
                  <ul className="space-y-1.5 text-[11px] text-muted-foreground sm:text-sm">
                    <li>• Isolasi multi-tenant: User A tidak bisa mengakses data User B.</li>
                    <li>• Impor CSV anti formula-injection (=, +, -, @) &amp; maks 5MB.</li>
                    <li>• Cookie HttpOnly, sandi scrypt, CSP &amp; rate limiting AI.</li>
                  </ul>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="space-y-2 p-3 sm:space-y-3 sm:p-5">
                  <h3 className="flex items-center gap-1.5 text-xs font-extrabold sm:text-base">
                    <ShieldCheck className="h-4 w-4 shrink-0 text-[#0B6B4F] sm:h-5 sm:w-5" />
                    <span>Kepatuhan UU PDP</span>
                  </h3>
                  <ul className="space-y-1.5 text-[11px] text-muted-foreground sm:text-sm">
                    <li>• Persetujuan privasi eksplisit saat pendaftaran akun baru.</li>
                    <li>• Minimisasi PII sebelum mengirim ringkasan ke layanan AI.</li>
                    <li>• Ekspor data JSON &amp; hapus akun permanen kapan saja.</li>
                  </ul>
                </CardContent>
              </Card>
            </div>
          )}
        </section>

        {/* WordPress-Style Stories / Case Study Cards — 2 cards per row on mobile */}
        <section className="space-y-4 sm:space-y-5">
          <RevealOnScroll>
            <div className="max-w-2xl">
              <Badge variant="default">CONTOH PENERAPAN NYATA</Badge>
              <h2 className="mt-2 text-xl font-extrabold tracking-tight text-foreground sm:text-3xl">
                Bagaimana Pelaku Usaha Memakainya?
              </h2>
            </div>
          </RevealOnScroll>

          <div className="grid grid-cols-2 gap-2.5 sm:gap-4 md:grid-cols-3">
            {USE_CASE_STORIES.map((story, idx) => (
              <RevealOnScroll
                key={story.owner}
                delayMs={idx * 80}
                className={idx === 2 ? 'col-span-2 md:col-span-1' : ''}
              >
                <Card className="h-full">
                  <CardContent className="flex h-full flex-col justify-between gap-3 p-3 sm:p-5">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <Badge variant="muted" className="text-[10px]">
                          {story.type}
                        </Badge>
                        <Quote className="h-4 w-4 text-emerald-600/50" />
                      </div>
                      <p className="text-[11px] italic leading-relaxed text-muted-foreground sm:text-sm">
                        &ldquo;{story.quote}&rdquo;
                      </p>
                    </div>
                    <div className="border-t border-border/70 pt-2">
                      <p className="text-xs font-extrabold text-foreground">{story.owner}</p>
                      <p className="text-[11px] font-semibold text-[#0B6B4F] dark:text-emerald-400">
                        {story.result}
                      </p>
                    </div>
                  </CardContent>
                </Card>
              </RevealOnScroll>
            ))}
          </div>
        </section>

        {/* Pricing Section — 2 cards per row on mobile, 3 on tablet/desktop */}
        <section id="paket-harga" className="space-y-4 sm:space-y-5">
          <RevealOnScroll>
            <div className="max-w-2xl">
              <Badge variant="default">TRANSPARAN &amp; TERJANGKAU</Badge>
              <h2 className="mt-2 text-xl font-extrabold tracking-tight text-foreground sm:text-3xl">
                Pilihan Paket Usaha
              </h2>
              <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
                Mulai gratis tanpa kartu kredit, tingkatkan kapan saja saat usaha bertumbuh.
              </p>
            </div>
          </RevealOnScroll>

          <div className="grid grid-cols-2 gap-2.5 sm:gap-4 md:grid-cols-3">
            {(['free', 'premium', 'premium_plus'] as PlanTier[]).map((tierId, idx) => {
              const plan = PLAN_CATALOG[tierId];
              const highlighted = tierId === 'premium';
              return (
                <RevealOnScroll
                  key={tierId}
                  delayMs={idx * 80}
                  className={tierId === 'premium_plus' ? 'col-span-2 md:col-span-1' : ''}
                >
                  <Card
                    className={
                      highlighted ? 'h-full border-2 border-[#0B6B4F] shadow-hero/20' : 'h-full'
                    }
                  >
                    <CardContent className="flex h-full flex-col justify-between gap-3 p-3 sm:gap-4 sm:p-5">
                      <div className="space-y-2 sm:space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-1">
                          <h3 className="text-sm font-extrabold sm:text-lg">{plan.name}</h3>
                          {highlighted && (
                            <Badge variant="success" className="px-2 py-0 text-[10px]">
                              Populer
                            </Badge>
                          )}
                        </div>
                        <p className="text-base font-extrabold text-[#0B6B4F] dark:text-emerald-400 sm:text-2xl">
                          {plan.priceLabel}
                        </p>
                        <p className="text-[11px] text-muted-foreground sm:text-xs">
                          {plan.tagline}
                        </p>
                        <ul className="space-y-1.5 pt-1 text-[11px] text-muted-foreground sm:text-xs">
                          {plan.bullets.map((bullet, i) => (
                            <li key={i} className="flex items-start gap-1.5">
                              <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                              <span>{bullet}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                      <Link href="/auth?mode=register" className="w-full">
                        <Button
                          type="button"
                          size="sm"
                          variant={highlighted ? 'primary' : 'outline'}
                          className="w-full text-xs sm:min-h-[44px] sm:text-sm"
                        >
                          Pilih {plan.name.split(' ')[0]}
                        </Button>
                      </Link>
                    </CardContent>
                  </Card>
                </RevealOnScroll>
              );
            })}
          </div>
        </section>

        {/* POS Integrations & Plain-Language Glossary — 2 cards per row on mobile & desktop */}
        <RevealOnScroll>
          <section className="grid grid-cols-2 gap-2.5 sm:gap-4">
            <Card>
              <CardContent className="space-y-2.5 p-3 sm:space-y-3 sm:p-5">
                <h2 className="flex items-center gap-1.5 text-xs font-extrabold sm:text-base">
                  <Plug className="h-4 w-4 shrink-0 text-[#0B6B4F] sm:h-5 sm:w-5" />
                  <span>Konektor POS &amp; QRIS</span>
                </h2>
                <div className="space-y-2 text-[11px] sm:text-xs">
                  <div className="flex flex-col justify-between gap-1 rounded-xl border border-border p-2.5 sm:flex-row sm:items-center">
                    <div>
                      <p className="font-bold text-foreground">Impor CSV / Excel</p>
                      <p className="text-muted-foreground">Template siap pakai</p>
                    </div>
                    <Badge variant="success" className="w-fit text-[10px]">
                      Tersedia
                    </Badge>
                  </div>
                  <div className="flex flex-col justify-between gap-1 rounded-xl border border-border p-2.5 sm:flex-row sm:items-center">
                    <div>
                      <p className="font-bold text-foreground">Majoo &amp; BukuWarung</p>
                      <p className="text-muted-foreground">Adaptor sinkronisasi</p>
                    </div>
                    <Badge variant="muted" className="w-fit text-[10px]">
                      Segera hadir
                    </Badge>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="space-y-2.5 p-3 sm:space-y-3 sm:p-5">
                <h2 className="flex items-center gap-1.5 text-xs font-extrabold sm:text-base">
                  <HelpCircle className="h-4 w-4 shrink-0 text-[#0B6B4F] sm:h-5 sm:w-5" />
                  <span>Kamus Istilah Mudah</span>
                </h2>
                <div className="space-y-1.5 text-[11px] leading-relaxed text-muted-foreground sm:space-y-2 sm:text-xs">
                  <p className="rounded-xl bg-muted/60 p-2">{idDictionary.glossary.hpp}</p>
                  <p className="rounded-xl bg-muted/60 p-2">{idDictionary.glossary.margin}</p>
                  <p className="rounded-xl bg-muted/60 p-2">{idDictionary.glossary.roas}</p>
                </div>
              </CardContent>
            </Card>
          </section>
        </RevealOnScroll>

        {/* WordPress-Style FAQ Accordion */}
        <RevealOnScroll>
          <section id="faq" className="space-y-4">
            <div className="max-w-2xl">
              <Badge variant="default">PERTANYAAN UMUM</Badge>
              <h2 className="mt-2 text-xl font-extrabold tracking-tight text-foreground sm:text-3xl">
                Hal yang Sering Ditanyakan Pemilik Usaha
              </h2>
            </div>

            <div className="space-y-2.5">
              {FAQ_ITEMS.map((item, idx) => {
                const isOpen = openFaqIdx === idx;
                return (
                  <Card key={item.q}>
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                      className="flex w-full items-center justify-between gap-3 p-4 text-left text-sm font-bold text-foreground sm:p-5 sm:text-base"
                    >
                      <span>{item.q}</span>
                      <ChevronDown
                        className={`h-5 w-5 shrink-0 text-muted-foreground transition-transform duration-200 ${
                          isOpen ? 'rotate-180 text-[#0B6B4F]' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <div className="border-t border-border/60 px-4 pb-4 pt-3 text-xs leading-relaxed text-muted-foreground sm:px-5 sm:pb-5 sm:text-sm">
                        {item.a}
                      </div>
                    )}
                  </Card>
                );
              })}
            </div>
          </section>
        </RevealOnScroll>

        {/* WordPress-Style Pre-Footer CTA Banner */}
        <RevealOnScroll>
          <section className="hero-emerald-gradient rounded-[24px] p-6 text-center text-white shadow-hero sm:p-10">
            <h2 className="text-xl font-extrabold sm:text-3xl">
              Siap Ubah Catatan Penjualan Jadi Langkah Nyata?
            </h2>
            <p className="mx-auto mt-2 max-w-xl text-xs text-emerald-100/90 sm:text-sm">
              Coba langsung dengan data contoh Kopi Kenangan Senja atau daftarkan usaha Anda secara
              gratis dalam hitungan menit.
            </p>
            <div className="mt-5 flex flex-col justify-center gap-3 sm:flex-row">
              <Button
                type="button"
                size="lg"
                onClick={handleDemoLogin}
                disabled={demoLoading}
                className="bg-emerald-400 text-emerald-950 hover:bg-emerald-300"
              >
                <Sparkles className="h-4 w-4" />
                Coba Demo Sekarang
              </Button>
              <Link href="/auth?mode=register">
                <Button
                  type="button"
                  size="lg"
                  variant="outline"
                  className="w-full border-white/35 bg-white/10 text-white hover:bg-white/20 sm:w-auto"
                >
                  Daftar Usaha Baru
                </Button>
              </Link>
            </div>
          </section>
        </RevealOnScroll>
      </main>

      {/* WordPress-Style Multi-Column Footer (2 columns per row on mobile, 4 on desktop) */}
      <footer className="border-t border-border bg-card">
        <div className="mx-auto max-w-6xl px-3 py-8 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 gap-6 lg:grid-cols-4">
            <div className="col-span-2 space-y-2 lg:col-span-1">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#0B6B4F] text-white">
                  <Coffee className="h-4 w-4" />
                </span>
                <span className="text-sm font-extrabold text-foreground">UMKM Growth AI</span>
              </div>
              <p className="text-xs leading-relaxed text-muted-foreground">
                Dari data transaksi menjadi keputusan bisnis. Dibangun untuk warung makan, kedai
                kopi, dan kafe kecil Indonesia.
              </p>
            </div>

            <div className="space-y-2 text-xs">
              <p className="font-extrabold uppercase tracking-wider text-foreground">Jelajahi</p>
              <ul className="space-y-1.5 text-muted-foreground">
                <li>
                  <a href="#tentang" className="hover:text-foreground">
                    Mengapa Growth AI
                  </a>
                </li>
                <li>
                  <a href="#galeri-umkm" className="hover:text-foreground">
                    Potret UMKM
                  </a>
                </li>
                <li>
                  <a href="#modul-sistem" className="hover:text-foreground">
                    6 Modul Sistem
                  </a>
                </li>
                <li>
                  <a href="#paket-harga" className="hover:text-foreground">
                    Paket Harga
                  </a>
                </li>
              </ul>
            </div>

            <div className="space-y-2 text-xs">
              <p className="font-extrabold uppercase tracking-wider text-foreground">Sistem</p>
              <ul className="space-y-1.5 text-muted-foreground">
                <li>
                  <a href="#spesifikasi" className="hover:text-foreground">
                    Arsitektur &amp; PWA
                  </a>
                </li>
                <li>
                  <a href="#spesifikasi" className="hover:text-foreground">
                    Rumus Analitik
                  </a>
                </li>
                <li>
                  <a href="#spesifikasi" className="hover:text-foreground">
                    Keamanan &amp; UU PDP
                  </a>
                </li>
                <li>
                  <a href="#faq" className="hover:text-foreground">
                    Pertanyaan Umum
                  </a>
                </li>
              </ul>
            </div>

            <div className="col-span-2 space-y-2 text-xs lg:col-span-1">
              <p className="font-extrabold uppercase tracking-wider text-foreground">Mulai Cepat</p>
              <ul className="space-y-1.5 text-muted-foreground">
                <li>
                  <Link href="/auth?mode=login" className="font-semibold text-[#0B6B4F] hover:underline">
                    Masuk ke Akun
                  </Link>
                </li>
                <li>
                  <Link
                    href="/auth?mode=register"
                    className="font-semibold text-[#0B6B4F] hover:underline"
                  >
                    Daftar Usaha Baru
                  </Link>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={handleDemoLogin}
                    disabled={demoLoading}
                    className="font-semibold text-foreground hover:underline"
                  >
                    Buka Demo Interaktif
                  </button>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-8 flex flex-col items-start justify-between gap-2 border-t border-border pt-5 text-[11px] text-muted-foreground sm:flex-row sm:items-center">
            <p>© 2026 UMKM Growth AI. Seluruh hak cipta dilindungi.</p>
            <p>Bahasa Indonesia • Kepatuhan UU PDP Indonesia No. 27 Tahun 2022</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
