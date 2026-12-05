'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  BarChart3,
  Bell,
  Calculator,
  ChevronDown,
  Crown,
  Home,
  Lightbulb,
  MessageCircle,
  Moon,
  PlusCircle,
  Receipt,
  Settings,
  Shield,
  Store,
  Sun,
  User,
  WifiOff,
} from 'lucide-react';
import { useApp } from '@/components/providers/app-provider';
import { BottomSheet } from '@/components/ui/feedback';
import { Badge } from '@/components/ui/primitives';
import { BrandLogo } from '@/components/ui/brand-logo';

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    user,
    businesses,
    activeBusiness,
    activeRole,
    roleCaps,
    setActiveBusinessId,
    isLoadingSession,
    isOffline,
    queuedCount,
    darkMode,
    toggleDarkMode,
  } = useApp();

  // Mobile 4-tab bar strictly mirrors top-level tasks per role
  const mobileNavTabs = React.useMemo(() => {
    if (activeRole === 'kasir') {
      return [
        { href: '/ringkasan', label: 'Shift Saya', icon: Home },
        { href: '/input', label: 'Input Kasir', icon: Receipt },
        { href: '/rekomendasi', label: 'Promo Aktif', icon: Lightbulb },
        { href: '/profil', label: 'Akun', icon: User },
      ];
    }
    return [
      { href: '/ringkasan', label: 'Ringkasan', icon: Home },
      { href: '/rekomendasi', label: 'Rekomendasi', icon: Lightbulb },
      { href: '/analisis', label: 'Analisis', icon: BarChart3 },
      {
        href: '/profil',
        label: roleCaps.canManageBilling ? 'Profil/Paket' : 'Gerai & Tim',
        icon: User,
      },
    ];
  }, [activeRole, roleCaps.canManageBilling]);

  const desktopPrimaryTabs = React.useMemo(() => {
    if (activeRole === 'kasir') {
      return [
        { href: '/ringkasan', label: 'Shift & Laci Kasir', icon: Home },
        { href: '/input', label: 'Kasir & Tutup Hari', icon: Receipt },
        { href: '/rekomendasi', label: 'Promo Counter', icon: Lightbulb },
        { href: '/tanya-ai', label: 'Tanya AI Shift', icon: MessageCircle },
      ];
    }
    if (activeRole === 'admin') {
      return [
        { href: '/ringkasan', label: 'Ringkasan Gerai', icon: Home },
        { href: '/input', label: 'Menu, HPP & CSV', icon: Calculator },
        { href: '/rekomendasi', label: 'Rekomendasi AI', icon: Lightbulb },
        { href: '/analisis', label: 'Analisis Margin', icon: BarChart3 },
        { href: '/tanya-ai', label: 'Tanya AI', icon: MessageCircle },
      ];
    }
    return [
      { href: '/ringkasan', label: 'Ringkasan Bisnis', icon: Home },
      { href: '/rekomendasi', label: 'Rekomendasi AI', icon: Lightbulb },
      { href: '/analisis', label: 'Analisis Mendalam', icon: BarChart3 },
      { href: '/input', label: 'Input, HPP & CSV', icon: PlusCircle },
      { href: '/tanya-ai', label: 'Tanya AI', icon: MessageCircle },
    ];
  }, [activeRole]);

  const [storeMenuOpen, setStoreMenuOpen] = React.useState(false);
  const [notifOpen, setNotifOpen] = React.useState(false);

  React.useEffect(() => {
    if (!isLoadingSession && !user) {
      router.replace('/auth');
    } else if (!isLoadingSession && user && businesses.length === 0) {
      router.replace('/onboarding');
    }
  }, [isLoadingSession, user, businesses.length, router]);

  if (isLoadingSession || !user || !activeBusiness) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background p-6">
        <div className="w-full max-w-md space-y-4">
          <div className="h-12 animate-pulse rounded-2xl bg-muted" />
          <div className="h-44 animate-pulse rounded-3xl bg-emerald-900/15" />
          <div className="grid grid-cols-2 gap-3">
            <div className="h-24 animate-pulse rounded-2xl bg-muted" />
            <div className="h-24 animate-pulse rounded-2xl bg-muted" />
          </div>
        </div>
      </div>
    );
  }

  const hasOfflineBanner = isOffline || queuedCount > 0;

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Truly Fixed Desktop Left Sidebar (>=1024px) */}
      <aside
        aria-label="Sidebar navigasi desktop"
        className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-40 lg:flex lg:w-64 lg:flex-col lg:overflow-y-auto lg:border-r lg:border-border lg:bg-white lg:p-4 dark:lg:bg-card"
      >
        <Link href="/ringkasan" className="mb-5 block px-1">
          <BrandLogo size="md" subtitle="Penasihat Bisnis Kuliner" />
        </Link>

        <nav aria-label="Menu utama desktop" className="flex-1 space-y-1.5">
          <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            {activeRole === 'kasir'
              ? 'Operasional Kasir'
              : activeRole === 'admin'
                ? 'Operasional Gerai'
                : 'Workspace Pemilik'}
          </p>

          {desktopPrimaryTabs.map((tab) => {
            const Icon = tab.icon;
            const active = pathname === tab.href;
            return (
              <Link
                key={tab.href}
                href={tab.href}
                className={`flex min-h-[44px] items-center gap-3 rounded-2xl px-3.5 py-2.5 text-sm font-semibold transition-colors ${
                  active
                    ? 'bg-emerald-50 text-[#0B6B4F] dark:bg-emerald-950/60 dark:text-emerald-300'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                }`}
              >
                <Icon className="h-5 w-5 shrink-0" />
                <span>{tab.label}</span>
              </Link>
            );
          })}

          <div className="my-4 border-t border-border pt-4">
            <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              {roleCaps.canManageBilling ? 'Tata Kelola & Paket' : 'Pengaturan'}
            </p>
            <Link
              href="/profil"
              className={`flex min-h-[44px] items-center gap-3 rounded-2xl px-3.5 py-2.5 text-sm font-semibold transition-colors ${
                pathname === '/profil'
                  ? 'bg-emerald-50 text-[#0B6B4F] dark:bg-emerald-950/60 dark:text-emerald-300'
                  : 'text-muted-foreground hover:bg-muted hover:text-foreground'
              }`}
            >
              <User className="h-5 w-5 shrink-0" />
              <span>
                {activeRole === 'kasir'
                  ? 'Akun & Hak Akses'
                  : roleCaps.canManageBilling
                    ? 'Profil, Tim & Paket'
                    : 'Jadwal & Tim Kasir'}
              </span>
            </Link>

            {roleCaps.canManageBilling && (
              <Link
                href="/profil?tab=paket"
                className="flex min-h-[44px] items-center gap-3 rounded-2xl px-3.5 py-2.5 text-sm font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <Crown className="h-5 w-5 shrink-0 text-amber-600" />
                <span>Langganan &amp; Billing</span>
              </Link>
            )}

            {roleCaps.canViewPlatformAdmin && (
              <Link
                href="/admin"
                className={`mt-1 flex min-h-[44px] items-center gap-3 rounded-2xl px-3.5 py-2.5 text-sm font-semibold transition-colors ${
                  pathname === '/admin'
                    ? 'bg-emerald-50 text-[#0B6B4F] dark:bg-emerald-950/60 dark:text-emerald-300'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                }`}
              >
                <Shield className="h-5 w-5 shrink-0 text-[#0B6B4F] dark:text-emerald-300" />
                <span>Admin Platform</span>
              </Link>
            )}
          </div>
        </nav>

        <div className="space-y-1.5 rounded-2xl border border-emerald-200/80 bg-emerald-50/70 p-3 dark:border-emerald-900 dark:bg-emerald-950/40">
          <div className="flex items-center justify-between gap-1">
            <Badge variant={roleCaps.badgeVariant} className="text-[10px]">
              {roleCaps.shortLabel}
            </Badge>
            <span className="text-[11px] font-semibold text-[#0B6B4F] dark:text-emerald-300">
              {activeBusiness.plan === 'premium_plus'
                ? 'Premium+'
                : activeBusiness.plan === 'premium'
                  ? 'Premium'
                  : 'Free'}
            </span>
          </div>
          <p className="truncate text-xs font-bold text-foreground">{user.fullName}</p>
          <p className="text-[11px] text-muted-foreground">
            {activeBusiness.city} • {activeBusiness.openHour}–{activeBusiness.closeHour}
          </p>
        </div>
      </aside>

      {/* Main Column offset by fixed 64 (256px) desktop sidebar */}
      <div className="flex min-h-screen min-w-0 flex-col lg:pl-64">
        {/* Truly Fixed Top Navigation Bar (never scrolls on desktop, tablet, or mobile) */}
        <header className="fixed inset-x-0 top-0 z-30 border-b border-border/80 bg-white/95 shadow-sm backdrop-blur-md dark:bg-card/95 lg:left-64">
          <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-2 px-3 sm:px-6 lg:px-8">
            <div className="relative flex min-w-0 items-center gap-2">
              <Link href="/ringkasan" className="lg:hidden">
                <BrandLogo size="sm" showTitle={false} />
              </Link>
              <button
                type="button"
                onClick={() => setStoreMenuOpen((o) => !o)}
                aria-label="Pilih gerai"
                className="flex min-h-[40px] min-w-0 items-center gap-1.5 rounded-xl px-1.5 py-1 text-left hover:bg-muted"
              >
                <span className="hidden h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-[#0B6B4F] dark:bg-emerald-950 dark:text-emerald-300 lg:flex">
                  <Store className="h-4 w-4" />
                </span>
                <span className="truncate text-sm font-bold text-foreground">
                  {activeBusiness.name}
                </span>
                <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />
              </button>

              <Badge variant={roleCaps.badgeVariant} className="shrink-0 text-[10px] tracking-wide">
                {roleCaps.shortLabel}
              </Badge>

              {storeMenuOpen && (
                <div className="absolute left-0 top-12 z-40 w-64 rounded-2xl border border-border bg-card p-2 shadow-xl">
                  <p className="px-2.5 py-1 text-[11px] font-semibold uppercase text-muted-foreground">
                    Ganti Gerai
                  </p>
                  {businesses.map((biz) => (
                    <button
                      key={biz.id}
                      type="button"
                      onClick={() => {
                        setActiveBusinessId(biz.id);
                        setStoreMenuOpen(false);
                      }}
                      className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm font-medium ${
                        biz.id === activeBusiness.id
                          ? 'bg-emerald-50 text-[#0B6B4F] dark:bg-emerald-950/60 dark:text-emerald-300'
                          : 'hover:bg-muted'
                      }`}
                    >
                      <span className="truncate">{biz.name}</span>
                      <span className="text-xs text-muted-foreground">{biz.city}</span>
                    </button>
                  ))}
                  {roleCaps.canCreateOutlet && (
                    <Link
                      href="/onboarding"
                      onClick={() => setStoreMenuOpen(false)}
                      className="mt-1 flex w-full items-center gap-2 rounded-xl border-t border-border px-3 py-2.5 text-xs font-semibold text-[#0B6B4F] hover:bg-muted"
                    >
                      <PlusCircle className="h-4 w-4" />
                      Tambah Gerai Baru
                    </Link>
                  )}
                </div>
              )}
            </div>

            {/* Desktop Quick Nav Shortcuts + Utility Actions inside Fixed Top Bar */}
            <div className="flex items-center gap-1 sm:gap-2">
              <div className="hidden items-center gap-1.5 md:flex">
                {activeRole === 'kasir' ? (
                  <Link
                    href="/input"
                    className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-emerald-50 px-3 text-xs font-bold text-[#0B6B4F] hover:bg-emerald-100 dark:bg-emerald-950/60 dark:text-emerald-300"
                  >
                    <Receipt className="h-3.5 w-3.5" />
                    Input Kasir
                  </Link>
                ) : activeRole === 'admin' ? (
                  <Link
                    href="/input?tab=hpp"
                    className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-sky-50 px-3 text-xs font-bold text-sky-800 hover:bg-sky-100 dark:bg-sky-950/60 dark:text-sky-300"
                  >
                    <Calculator className="h-3.5 w-3.5" />
                    Menu &amp; HPP
                  </Link>
                ) : roleCaps.canViewPlatformAdmin ? (
                  <Link
                    href="/admin"
                    className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-emerald-50 px-3 text-xs font-bold text-[#0B6B4F] hover:bg-emerald-100 dark:bg-emerald-950/60 dark:text-emerald-300"
                  >
                    <Shield className="h-3.5 w-3.5" />
                    Panel Admin
                  </Link>
                ) : (
                  <Link
                    href="/profil?tab=paket"
                    className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-emerald-50 px-3 text-xs font-bold text-[#0B6B4F] hover:bg-emerald-100 dark:bg-emerald-950/60 dark:text-emerald-300"
                  >
                    <Crown className="h-3.5 w-3.5" />
                    Paket Usaha
                  </Link>
                )}
              </div>

              <button
                type="button"
                onClick={toggleDarkMode}
                aria-label={darkMode ? 'Aktifkan mode terang' : 'Aktifkan mode gelap'}
                className="hidden h-10 w-10 items-center justify-center rounded-full hover:bg-muted sm:flex"
              >
                {darkMode ? <Sun className="h-4 w-4 text-foreground" /> : <Moon className="h-4 w-4 text-foreground" />}
              </button>

              <button
                type="button"
                onClick={() => setNotifOpen(true)}
                aria-label="Notifikasi dan ringkasan mingguan"
                className="relative flex h-11 w-11 items-center justify-center rounded-full hover:bg-muted"
              >
                <Bell className="h-5 w-5 text-foreground" />
                <span className="absolute right-2.5 top-2.5 h-2 w-2 rounded-full bg-rose-500 ring-2 ring-card" />
              </button>
              <Link
                href="/profil"
                aria-label="Pengaturan usaha"
                className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-muted"
              >
                <Settings className="h-5 w-5 text-foreground" />
              </Link>
            </div>
          </div>

          {hasOfflineBanner && (
            <div className="border-t border-amber-200 bg-amber-50 px-4 py-1.5 text-center text-xs font-medium text-amber-900 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-200">
              <span className="inline-flex items-center gap-1.5">
                <WifiOff className="h-3.5 w-3.5" />
                {isOffline
                  ? 'Mode Offline — input kasir disimpan di perangkat dan disinkronkan otomatis.'
                  : `${queuedCount} transaksi menunggu sinkronisasi otomatis.`}
              </span>
            </div>
          )}
        </header>

        {/* Page Content padded cleanly below the fixed header */}
        <main
          className={`mx-auto w-full max-w-6xl flex-1 px-3 pb-28 sm:px-6 lg:px-8 lg:pb-12 ${
            hasOfflineBanner ? 'pt-[104px]' : 'pt-[72px]'
          }`}
        >
          {children}
        </main>
      </div>

      {/* Floating "Tanya AI" Shortcut (Mobile & Tablet) */}
      {pathname !== '/tanya-ai' && (
        <Link
          href="/tanya-ai"
          aria-label="Buka Tanya AI"
          className="fixed bottom-20 right-4 z-30 flex h-12 items-center gap-2 rounded-full bg-[#0B6B4F] px-4 text-sm font-semibold text-white shadow-lg transition-transform hover:bg-[#064E3B] active:scale-95 lg:hidden"
        >
          <MessageCircle className="h-4 w-4" />
          <span>Tanya AI</span>
        </Link>
      )}

      {/* Mobile 4-Tab Bottom Navigation (min 44x44px tap targets) */}
      <nav
        aria-label="Navigasi bawah"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-card/95 backdrop-blur-md lg:hidden"
      >
        <div className="mx-auto grid max-w-md grid-cols-4">
          {mobileNavTabs.map((tab) => {
            const Icon = tab.icon;
            const active = pathname === tab.href;
            return (
              <Link
                key={tab.href}
                href={tab.href}
                className={`flex min-h-[58px] flex-col items-center justify-center gap-1 px-1 py-1.5 text-[11px] font-semibold transition-colors ${
                  active
                    ? 'text-[#0B6B4F] dark:text-emerald-400'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <Icon className={`h-5 w-5 ${active ? 'stroke-[2.4]' : 'stroke-[1.9]'}`} />
                <span className="truncate">{tab.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>

      {/* Notification Sheet */}
      <BottomSheet
        open={notifOpen}
        onClose={() => setNotifOpen(false)}
        title={activeRole === 'kasir' ? 'Pengingat Shift Kasir' : 'Notifikasi & Pengingat AI'}
        subtitle={activeBusiness.name}
      >
        <div className="space-y-3 text-sm">
          {activeRole === 'kasir' ? (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-3.5 dark:border-emerald-900 dark:bg-emerald-950/40">
              <p className="font-semibold text-[#0B6B4F] dark:text-emerald-300">
                Promo &amp; Bundling Counter Siap Ditawarkan
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Cek daftar paket bundling yang sedang aktif untuk ditawarkan ke pelanggan hari ini.
              </p>
              <Link
                href="/rekomendasi"
                onClick={() => setNotifOpen(false)}
                className="mt-2 inline-block text-xs font-bold text-[#0B6B4F] underline"
              >
                Lihat Promo Aktif →
              </Link>
            </div>
          ) : (
            <>
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-3.5 dark:border-emerald-900 dark:bg-emerald-950/40">
                <p className="font-semibold text-[#0B6B4F] dark:text-emerald-300">
                  Ringkasan Senin Pagi Siap Dibaca
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Cek daftar aksi prioritas minggu ini dan teks siap kirim ke WhatsApp di tab Rekomendasi.
                </p>
                <Link
                  href="/rekomendasi"
                  onClick={() => setNotifOpen(false)}
                  className="mt-2 inline-block text-xs font-bold text-[#0B6B4F] underline"
                >
                  Lihat Rekomendasi →
                </Link>
              </div>
              <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-3.5 dark:border-amber-900 dark:bg-amber-950/40">
                <p className="font-semibold text-amber-900 dark:text-amber-300">
                  Peringatan Kenaikan HPP Bahan
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Pantau menu yang marginnya turun di bawah {activeBusiness.lowMarginThreshold}% di tab Analisis.
                </p>
              </div>
            </>
          )}
        </div>
      </BottomSheet>
    </div>
  );
}
