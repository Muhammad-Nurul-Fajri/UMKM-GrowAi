'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  ArrowLeft,
  Crown,
  Lock,
  Mail,
  Receipt,
  Shield,
  Sparkles,
  User,
  UserCog,
} from 'lucide-react';
import { useApp } from '@/components/providers/app-provider';
import { Button } from '@/components/ui/button';
import { Badge, Card, CardContent, Input } from '@/components/ui/primitives';
import { BrandLogo } from '@/components/ui/brand-logo';

type DemoRoleKey = 'owner' | 'admin' | 'kasir' | 'free_owner';

const DEMO_ROLES: Array<{
  key: DemoRoleKey;
  roleLabel: string;
  badgeVariant: 'success' | 'info' | 'warning' | 'muted';
  name: string;
  email: string;
  outlet: string;
  planLabel: string;
  desc: string;
  highlights: string[];
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    key: 'owner',
    roleLabel: 'Owner + Admin Platform',
    badgeVariant: 'success',
    name: 'Mas Arya',
    email: 'arya@kopisenja.id',
    outlet: 'Kopi Kenangan Senja (2 Outlet)',
    planLabel: 'Premium+',
    desc: 'Kendali penuh bisnis, multi-outlet, paket harga, & pengawasan metrik platform.',
    highlights: [
      'Multi-outlet switcher & ekspor/hapus UU PDP',
      'Upgrade paket billing & undang Admin/Kasir',
      'Panel Admin Platform: direktori gerai & audit',
    ],
    icon: Crown,
  },
  {
    key: 'admin',
    roleLabel: 'Admin Gerai',
    badgeVariant: 'info',
    name: 'Budi Manajer',
    email: 'budi.admin@kopisenja.id',
    outlet: 'Kopi Kenangan Senja',
    planLabel: 'Premium+',
    desc: 'Fokus operasional gerai: kelola menu, HPP, jadwal buka, impor CSV, & analisis margin.',
    highlights: [
      'Ubah harga jual, HPP bahan, & impor CSV kasir',
      'Terapkan rekomendasi AI & simulasi dampak',
      'Nama gerai, paket billing, & hapus data terkunci',
    ],
    icon: UserCog,
  },
  {
    key: 'kasir',
    roleLabel: 'Kasir',
    badgeVariant: 'warning',
    name: 'Rina Barista',
    email: 'rina.kasir@kopisenja.id',
    outlet: 'Kopi Kenangan Senja',
    planLabel: 'Premium+',
    desc: 'Mode counter cepat: input transaksi, rekonsiliasi laci QRIS/tunai, & promo counter.',
    highlights: [
      'Menu favorit 1-ketuk & rekonsiliasi laci shift',
      'Promo counter baca-saja & Tanya AI jam ramai',
      'HPP, margin profit, ROAS, & CSV tersembunyi aman',
    ],
    icon: Receipt,
  },
  {
    key: 'free_owner',
    roleLabel: 'Owner Paket Free',
    badgeVariant: 'muted',
    name: 'Ibu Sari',
    email: 'sari.free@warungsari.id',
    outlet: 'Warung Sari Rasa',
    planLabel: 'Free (Gratis)',
    desc: 'Pemilik paket dasar untuk uji pembatasan fitur Premium & upgrade mandiri.',
    highlights: [
      'Akses dashboard ringkasan & 1 saran aksi dasar',
      'Kelola profil gerai, tim kasir, & input manual',
      'Chat AI, ROAS iklan, & simulasi terkunci server',
    ],
    icon: Shield,
  },
];

function AuthFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialMode = searchParams.get('mode') === 'register' ? 'register' : 'login';
  const [mode, setMode] = React.useState<'login' | 'register'>(initialMode);
  const { refreshSession, showToast } = useApp();

  const [fullName, setFullName] = React.useState('');
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [consent, setConsent] = React.useState(true);
  const [submitting, setSubmitting] = React.useState(false);
  const [loadingRole, setLoadingRole] = React.useState<DemoRoleKey | null>(null);
  const [errorMsg, setErrorMsg] = React.useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg('');
    setSubmitting(true);

    try {
      const endpoint = mode === 'register' ? '/api/auth/register' : '/api/auth/login';
      const payload =
        mode === 'register'
          ? { fullName, email, password, consentAccepted: consent }
          : { email, password };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setErrorMsg(data.error ?? 'Gagal memproses autentikasi.');
        return;
      }

      await refreshSession();
      showToast(mode === 'register' ? 'Akun berhasil dibuat!' : 'Berhasil masuk!', 'success');
      router.push(mode === 'register' ? '/onboarding' : '/ringkasan');
    } catch {
      setErrorMsg('Koneksi bermasalah. Periksa internet Anda dan coba lagi.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDemoRole(roleKey: DemoRoleKey) {
    setErrorMsg('');
    setLoadingRole(roleKey);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ demo: true, demoRole: roleKey }),
      });
      if (!res.ok) throw new Error('Demo login gagal');
      await refreshSession();
      const roleInfo = DEMO_ROLES.find((r) => r.key === roleKey);
      showToast(`Masuk sebagai ${roleInfo?.name} (${roleInfo?.roleLabel})`, 'success');
      router.push('/ringkasan');
    } catch (err) {
      setErrorMsg((err as Error).message);
    } finally {
      setLoadingRole(null);
    }
  }

  return (
    <div className="min-h-screen bg-background px-3 py-6 sm:px-6 lg:py-10">
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-white px-4 py-3 shadow-sm dark:bg-card">
          <Link href="/" className="min-w-0">
            <BrandLogo size="md" subtitle="Penasihat Bisnis Kuliner" />
          </Link>
          <Link
            href="/"
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-border px-3 text-xs font-bold text-foreground hover:bg-muted sm:text-sm"
          >
            <ArrowLeft className="h-4 w-4" />
            Beranda
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
          {/* Left Column: Auth Form */}
          <div className="space-y-4 lg:col-span-5">
            <div>
              <h1 className="text-2xl font-extrabold text-foreground">
                {mode === 'register' ? 'Buat Akun Pemilik Usaha' : 'Masuk ke UMKM Growth AI'}
              </h1>
              <p className="mt-1 text-sm text-muted-foreground">
                {mode === 'register'
                  ? 'Siapkan dashboard bisnis kuliner Anda dalam kurang dari 2 menit.'
                  : 'Pantau kesehatan bisnis dan aksi rekomendasi minggu ini.'}
              </p>
            </div>

            {/* Mode Switcher */}
            <div className="grid grid-cols-2 gap-1.5 rounded-2xl bg-muted p-1">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setErrorMsg('');
                }}
                className={`min-h-[44px] rounded-xl text-sm font-bold transition-colors ${
                  mode === 'login' ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground'
                }`}
              >
                Masuk
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setErrorMsg('');
                }}
                className={`min-h-[44px] rounded-xl text-sm font-bold transition-colors ${
                  mode === 'register' ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground'
                }`}
              >
                Daftar Baru
              </button>
            </div>

            <Card>
              <CardContent className="p-5">
                <form onSubmit={handleSubmit} className="space-y-4">
                  {mode === 'register' && (
                    <div>
                      <label htmlFor="fullName" className="mb-1.5 block text-sm font-semibold">
                        Nama Lengkap / Panggilan
                      </label>
                      <div className="relative">
                        <User className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-muted-foreground" />
                        <Input
                          id="fullName"
                          name="fullName"
                          placeholder="Contoh: Ibu Sari / Mas Arya"
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          required
                          className="pl-10"
                        />
                      </div>
                    </div>
                  )}

                  <div>
                    <label htmlFor="email" className="mb-1.5 block text-sm font-semibold">
                      Alamat Email
                    </label>
                    <div className="relative">
                      <Mail className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="email"
                        name="email"
                        type="email"
                        autoComplete="email"
                        placeholder="nama@usahaanda.id"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                        className="pl-10"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="password" className="mb-1.5 block text-sm font-semibold">
                      Kata Sandi
                    </label>
                    <div className="relative">
                      <Lock className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="password"
                        name="password"
                        type="password"
                        autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                        placeholder="Minimal 8 karakter (huruf + angka)"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                        className="pl-10"
                      />
                    </div>
                  </div>

                  {mode === 'register' && (
                    <label className="flex items-start gap-2.5 rounded-xl bg-muted/60 p-3 text-xs leading-relaxed text-muted-foreground">
                      <input
                        type="checkbox"
                        checked={consent}
                        onChange={(e) => setConsent(e.target.checked)}
                        className="mt-0.5 h-4 w-4 accent-[#0B6B4F]"
                      />
                      <span>
                        Saya menyetujui penyimpanan dan pengolahan data transaksi usaha sesuai{' '}
                        <strong className="text-foreground">UU PDP Indonesia</strong>. Data Anda
                        hanya digunakan untuk analisis usaha Anda sendiri.
                      </span>
                    </label>
                  )}

                  {errorMsg && (
                    <div
                      role="alert"
                      className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-800"
                    >
                      {errorMsg}
                    </div>
                  )}

                  <Button
                    type="submit"
                    size="lg"
                    className="w-full"
                    disabled={submitting || loadingRole !== null}
                  >
                    {submitting
                      ? 'Memproses...'
                      : mode === 'register'
                        ? 'Daftar & Siapkan Usaha'
                        : 'Masuk ke Dashboard'}
                  </Button>
                </form>

                {/* Google & Phone OTP options */}
                <div className="mt-4 border-t border-border pt-4">
                  <div className="flex items-center justify-between rounded-xl border border-dashed border-border px-3.5 py-2.5 text-xs text-muted-foreground">
                    <span>Masuk dengan Google / OTP WhatsApp</span>
                    <Badge variant="muted">Segera hadir</Badge>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Right Column: Instant Demo Accounts for All System Roles */}
          <div className="space-y-3 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="flex items-center gap-2 text-lg font-extrabold text-foreground">
                  <Sparkles className="h-5 w-5 text-[#0B6B4F]" />
                  Akun Demo Semua Peran (1-Klik)
                </h2>
                <p className="text-xs text-muted-foreground">
                  Coba langsung hak akses tiap peran tanpa perlu daftar. Sandi manual:{' '}
                  <code className="rounded bg-muted px-1.5 py-0.5 font-semibold text-foreground">
                    KopiSenja2026!
                  </code>
                </p>
              </div>
              <Badge variant="default">4 Peran Tersedia</Badge>
            </div>

            <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5">
              {DEMO_ROLES.map((item) => {
                const Icon = item.icon;
                const isBusy = loadingRole === item.key;
                return (
                  <Card key={item.key} className="flex h-full flex-col justify-between">
                    <CardContent className="flex h-full flex-col justify-between gap-3 p-3 sm:p-4">
                      <div className="space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-1">
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-[#0B6B4F] dark:bg-emerald-950 dark:text-emerald-300">
                            <Icon className="h-4 w-4" />
                          </span>
                          <Badge variant={item.badgeVariant} className="text-[10px]">
                            {item.roleLabel}
                          </Badge>
                        </div>

                        <div>
                          <p className="text-xs font-extrabold text-foreground sm:text-sm">
                            {item.name}
                          </p>
                          <p className="truncate text-[11px] text-muted-foreground">{item.email}</p>
                        </div>

                        <div className="rounded-xl bg-muted/60 px-2.5 py-1.5 text-[10px] text-muted-foreground sm:text-[11px]">
                          <strong className="text-foreground">{item.outlet}</strong> • Paket{' '}
                          {item.planLabel}
                        </div>

                        <p className="text-[11px] leading-relaxed text-muted-foreground sm:text-xs">
                          {item.desc}
                        </p>

                        <ul className="space-y-1 text-[10px] leading-snug text-foreground/85 sm:text-[11px]">
                          {item.highlights.map((h) => (
                            <li key={h} className="flex items-start gap-1">
                              <span className="mt-0.5 text-[#0B6B4F]">•</span>
                              <span>{h}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <Button
                        type="button"
                        size="sm"
                        variant={item.key === 'owner' ? 'primary' : 'secondary'}
                        className="w-full text-[11px] sm:text-xs"
                        disabled={submitting || loadingRole !== null}
                        onClick={() => handleDemoRole(item.key)}
                      >
                        {isBusy ? 'Masuk...' : `Masuk: ${item.roleLabel.split(' ')[0]}`}
                      </Button>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function AuthPage() {
  return (
    <React.Suspense
      fallback={<div className="flex min-h-screen items-center justify-center">Memuat...</div>}
    >
      <AuthFormInner />
    </React.Suspense>
  );
}
