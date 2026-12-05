'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, CheckCircle2, Sparkles, Store, TrendingUp, Zap } from 'lucide-react';
import { useApp } from '@/components/providers/app-provider';
import { Button } from '@/components/ui/button';
import { Badge, Card, CardContent } from '@/components/ui/primitives';

const VALUE_STEPS = [
  {
    icon: Store,
    title: 'Bukan Pengganti Kasir',
    desc: 'Aplikasi kasir menjawab "laku berapa?". UMKM Growth AI menjawab "minggu ini harus ngapain?"',
  },
  {
    icon: Sparkles,
    title: 'Aksi Mingguan Siap Jalan',
    desc: 'Paket bundling otomatis, promo jam sepi, dan alarm jika harga bahan baku (HPP) naik diam-diam.',
  },
  {
    icon: TrendingUp,
    title: 'Bahasa Sederhana, Berbasis Angka Anda',
    desc: 'Setiap saran AI selalu disertai alasan dari data transaksi asli Anda—bukan tebakan.',
  },
];

export default function SplashPage() {
  const router = useRouter();
  const { user, businesses, isLoadingSession, refreshSession, showToast } = useApp();
  const [stepIdx, setStepIdx] = React.useState(0);
  const [demoLoading, setDemoLoading] = React.useState(false);

  React.useEffect(() => {
    if (!isLoadingSession && user && businesses.length > 0) {
      router.replace('/ringkasan');
    }
  }, [isLoadingSession, user, businesses.length, router]);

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

  const currentStep = VALUE_STEPS[stepIdx] ?? VALUE_STEPS[0]!;
  const StepIcon = currentStep.icon;

  return (
    <div className="min-h-screen bg-background px-4 py-8">
      <div className="mx-auto flex max-w-md flex-col gap-5">
        {/* Brand Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#0B6B4F] text-white shadow-sm">
              <Zap className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-extrabold tracking-tight text-foreground">
                UMKM Growth AI
              </h1>
              <p className="text-xs text-muted-foreground">Untuk Kuliner Indonesia</p>
            </div>
          </div>
          <Badge variant="success">PWA Siap Offline</Badge>
        </div>

        {/* Emerald Gradient Hero */}
        <div className="hero-emerald-gradient rounded-[24px] p-6 text-white shadow-hero">
          <p className="text-xs font-bold uppercase tracking-wider text-emerald-300">
            PENASIHAT BISNIS AI
          </p>
          <h2 className="mt-2 text-2xl font-extrabold leading-snug">
            Dari data transaksi menjadi keputusan bisnis.
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-emerald-100/90">
            Ubah catatan penjualan warung, kedai kopi, atau kafe Anda menjadi langkah konkret
            untuk menaikkan profit minggu ini.
          </p>
          <div className="mt-5 flex flex-col gap-2.5">
            <Button
              type="button"
              size="lg"
              onClick={handleDemoLogin}
              disabled={demoLoading}
              className="w-full bg-emerald-500 text-emerald-950 hover:bg-emerald-400"
            >
              <Sparkles className="h-4 w-4" />
              {demoLoading ? 'Menyiapkan Demo...' : 'Coba Demo: Kopi Kenangan Senja'}
            </Button>
            <Link href="/auth?mode=register" className="w-full">
              <Button
                type="button"
                variant="outline"
                size="lg"
                className="w-full border-emerald-300/40 bg-white/10 text-white hover:bg-white/20"
              >
                Daftar Usaha Baru (Gratis)
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>

        {/* 3-Step Value Intro Carousel */}
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wide text-[#0B6B4F]">
                Langkah {stepIdx + 1} dari 3
              </span>
              <div className="flex gap-1.5">
                {VALUE_STEPS.map((_, i) => (
                  <button
                    key={i}
                    type="button"
                    aria-label={`Lihat keunggulan ${i + 1}`}
                    onClick={() => setStepIdx(i)}
                    className={`h-2 rounded-full transition-all ${
                      i === stepIdx ? 'w-6 bg-[#0B6B4F]' : 'w-2 bg-muted'
                    }`}
                  />
                ))}
              </div>
            </div>

            <div className="mt-4 flex items-start gap-3.5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-[#0B6B4F]">
                <StepIcon className="h-6 w-6" />
              </div>
              <div>
                <h3 className="text-base font-bold text-foreground">{currentStep.title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                  {currentStep.desc}
                </p>
              </div>
            </div>

            <div className="mt-4 flex justify-end">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setStepIdx((i) => (i + 1) % VALUE_STEPS.length)}
              >
                Berikutnya →
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Footer Login Link */}
        <div className="flex items-center justify-between rounded-2xl border border-border bg-card px-4 py-3 text-sm">
          <span className="flex items-center gap-2 text-muted-foreground">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            Sudah punya akun?
          </span>
          <Link href="/auth?mode=login" className="font-bold text-[#0B6B4F] hover:underline">
            Masuk Sekarang
          </Link>
        </div>
      </div>
    </div>
  );
}
