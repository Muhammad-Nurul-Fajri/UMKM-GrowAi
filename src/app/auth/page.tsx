'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeft, Lock, Mail, Sparkles, User } from 'lucide-react';
import { useApp } from '@/components/providers/app-provider';
import { Button } from '@/components/ui/button';
import { Badge, Card, CardContent, Input } from '@/components/ui/primitives';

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
      showToast(
        mode === 'register' ? 'Akun berhasil dibuat!' : 'Berhasil masuk!',
        'success'
      );
      router.push(mode === 'register' ? '/onboarding' : '/ringkasan');
    } catch {
      setErrorMsg('Koneksi bermasalah. Periksa internet Anda dan coba lagi.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDemo() {
    setSubmitting(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ demo: true }),
      });
      if (!res.ok) throw new Error('Demo login gagal');
      await refreshSession();
      router.push('/ringkasan');
    } catch (err) {
      setErrorMsg((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-background px-4 py-6">
      <div className="mx-auto max-w-md space-y-5">
        <Link
          href="/"
          className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Kembali
        </Link>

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
                    <strong className="text-foreground">UU PDP Indonesia</strong>. Data Anda hanya
                    digunakan untuk analisis usaha Anda sendiri.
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

              <Button type="submit" size="lg" className="w-full" disabled={submitting}>
                {submitting
                  ? 'Memproses...'
                  : mode === 'register'
                    ? 'Daftar & Siapkan Usaha'
                    : 'Masuk ke Dashboard'}
              </Button>
            </form>

            {/* Google & Phone OTP options */}
            <div className="mt-4 space-y-2 border-t border-border pt-4">
              <div className="flex items-center justify-between rounded-xl border border-dashed border-border px-3.5 py-2.5 text-xs text-muted-foreground">
                <span>Masuk dengan Google / OTP WhatsApp</span>
                <Badge variant="muted">Segera hadir</Badge>
              </div>
              <Button
                type="button"
                variant="secondary"
                className="w-full"
                onClick={handleDemo}
                disabled={submitting}
              >
                <Sparkles className="h-4 w-4 text-[#0B6B4F]" />
                Masuk Instan: Demo Kopi Kenangan Senja
              </Button>
            </div>
          </CardContent>
        </Card>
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
