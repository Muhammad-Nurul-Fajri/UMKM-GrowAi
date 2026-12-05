'use client';

import * as React from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowUpRight,
  Calculator,
  Check,
  ChevronRight,
  Coffee,
  Lightbulb,
  MessageCircle,
  Package,
  PieChart,
  Receipt,
  Shield,
  Sparkles,
  Target,
  TrendingUp,
  Users,
  Wallet,
  Zap,
} from 'lucide-react';
import { AppShell } from '@/components/layout/app-shell';
import { useApp } from '@/components/providers/app-provider';
import { Button } from '@/components/ui/button';
import { Badge, Card, CardContent, Skeleton } from '@/components/ui/primitives';
import { BottomSheet, GlossaryTerm } from '@/components/ui/feedback';
import { formatCompactIDR, formatIDR } from '@/lib/utils';
import type { AnalyticsSnapshot, Recommendation, Transaction } from '@/types/domain';

const SevenDayChart = dynamic(
  () => import('@/components/charts/seven-day-chart').then((m) => m.SevenDayChart),
  {
    ssr: false,
    loading: () => <Skeleton className="h-48 w-full" />,
  }
);

export default function RingkasanPage() {
  const { user, businesses, activeBusiness, activeRole, roleCaps, setActiveBusinessId, showToast } = useApp();
  const queryClient = useQueryClient();
  const [scoreSheetOpen, setScoreSheetOpen] = React.useState(false);
  const isKasir = activeRole === 'kasir';
  const isAdminGerai = activeRole === 'admin';

  const analyticsQuery = useQuery({
    queryKey: ['analytics', activeBusiness?.id, 30],
    enabled: Boolean(activeBusiness?.id),
    queryFn: async () => {
      const res = await fetch(`/api/analytics?businessId=${activeBusiness!.id}&days=30`);
      if (!res.ok) throw new Error('Gagal memuat ringkasan analitik');
      return (await res.json()) as { snapshot: AnalyticsSnapshot };
    },
  });

  const recsQuery = useQuery({
    queryKey: ['recommendations', activeBusiness?.id],
    enabled: Boolean(activeBusiness?.id),
    queryFn: async () => {
      const res = await fetch(`/api/recommendations?businessId=${activeBusiness!.id}`);
      if (!res.ok) throw new Error('Gagal memuat rekomendasi');
      return (await res.json()) as { recommendations: Recommendation[] };
    },
  });

  const shiftTxQuery = useQuery({
    queryKey: ['shift-transactions', activeBusiness?.id],
    enabled: Boolean(activeBusiness?.id) && isKasir,
    queryFn: async () => {
      const res = await fetch(`/api/transactions?businessId=${activeBusiness!.id}&limit=25`);
      if (!res.ok) return { transactions: [] as Transaction[] };
      return (await res.json()) as { transactions: Transaction[] };
    },
  });

  const drawerTotals = React.useMemo(() => {
    const txs = shiftTxQuery.data?.transactions ?? [];
    const grouped: Record<string, { count: number; total: number }> = {
      qris: { count: 0, total: 0 },
      tunai: { count: 0, total: 0 },
      ewallet: { count: 0, total: 0 },
      transfer: { count: 0, total: 0 },
    };
    for (const tx of txs) {
      const bucket = grouped[tx.paymentMethod] ?? { count: 0, total: 0 };
      bucket.count += 1;
      bucket.total += tx.total;
      grouped[tx.paymentMethod] = bucket;
    }
    return grouped;
  }, [shiftTxQuery.data]);

  const applyMutation = useMutation({
    mutationFn: async (recommendationId: string) => {
      const res = await fetch('/api/recommendations', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          businessId: activeBusiness!.id,
          recommendationId,
          status: 'diterapkan',
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error ?? 'Gagal menerapkan rekomendasi');
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['recommendations', activeBusiness?.id] });
      showToast('Rekomendasi ditandai Diterapkan! Pantau hasilnya di tab Rekomendasi.', 'success');
    },
    onError: (err: Error) => showToast(err.message, 'error'),
  });

  const snap = analyticsQuery.data?.snapshot;
  const topRecs = (recsQuery.data?.recommendations ?? [])
    .filter((r) => r.status !== 'diabaikan')
    .slice(0, 3);
  const firstPendingRec = topRecs.find((r) => r.status === 'baru') ?? topRecs[0];

  const txProgressTarget = 1200;
  const remainingTx = Math.max(0, txProgressTarget - (snap?.totalTransactions ?? 0));

  return (
    <AppShell>
      <div className="space-y-4">
        {/* Greeting + Store Status */}
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-sm font-medium text-muted-foreground">
              Halo, {user?.fullName ?? 'Pemilik Usaha'} 👋
            </p>
            <h1 className="text-xl font-extrabold tracking-tight text-foreground">
              {activeBusiness?.name}
            </h1>
          </div>
          <Badge variant={activeBusiness?.isOpen ? 'success' : 'muted'} className="mt-1">
            <span
              className={`h-2 w-2 rounded-full ${
                activeBusiness?.isOpen ? 'bg-emerald-500' : 'bg-slate-400'
              }`}
            />
            {activeBusiness?.isOpen ? 'TOKO BUKA' : 'TOKO TUTUP'}
          </Badge>
        </div>

        {/* Hero Card: Tailored per Role (Shift Kasir vs Executive Health Score) */}
        {analyticsQuery.isLoading || !snap ? (
          <Skeleton className="h-48 w-full rounded-[24px]" />
        ) : isKasir ? (
          <div className="hero-emerald-gradient rounded-[24px] p-5 text-white shadow-hero">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-300">
                  <Receipt className="h-3.5 w-3.5" />
                  MODE OPERASIONAL KASIR
                </p>
                <p className="mt-1 text-xs text-emerald-100/85">Fokus Layanan &amp; Input Shift</p>
                <p className="mt-0.5 text-2xl font-extrabold tracking-tight">
                  {snap.kpis.avgDailyUnits} porsi/hari
                </p>
              </div>
              <Badge className="border-white/25 bg-white/15 text-white">Shift Aktif</Badge>
            </div>

            <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-white/10 bg-black/20 p-3.5 text-xs leading-relaxed text-emerald-50">
              <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
              <p>
                Jam paling ramai gerai: <strong>{snap.peakHoursLabel}</strong>. Menu terlaris saat
                ini: <strong>{snap.productRankings[0]?.name ?? 'Belum ada'}</strong>. Tawarkan
                paket bundling aktif saat pelanggan memesan di kasir.
              </p>
            </div>
          </div>
        ) : (
          <div
            role="button"
            tabIndex={0}
            onClick={() => setScoreSheetOpen(true)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') setScoreSheetOpen(true);
            }}
            aria-label="Lihat rincian Skor Kesehatan Bisnis"
            className="hero-emerald-gradient cursor-pointer rounded-[24px] p-5 text-white shadow-hero transition-transform active:scale-[0.99]"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-300">
                  <Zap className="h-3.5 w-3.5" />
                  DIAGNOSA AI REALTIME
                </p>
                <p className="mt-1 text-xs text-emerald-100/85">Kesehatan Bisnis Minggu Ini</p>
                <div className="mt-0.5 flex items-baseline gap-2">
                  <span className="text-2xl font-extrabold tracking-tight">
                    {snap.healthScore.label}
                  </span>
                  <span className="text-base font-bold text-emerald-300">
                    {snap.healthScore.score}/100
                  </span>
                </div>
              </div>
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/25 bg-white/10">
                <Check className="h-5 w-5 text-emerald-300" />
              </div>
            </div>

            <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-white/10 bg-black/20 p-3.5 text-xs leading-relaxed text-emerald-50">
              <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
              <p>{snap.healthScore.diagnosis}</p>
            </div>
          </div>
        )}

        {/* KPI Grid: Kasir sees operational metrics; Admin/Owner see financial KPIs */}
        {analyticsQuery.isLoading || !snap ? (
          <div className="grid grid-cols-2 gap-3">
            <Skeleton className="h-28" />
            <Skeleton className="h-28" />
            {!isKasir && <Skeleton className="h-28" />}
            {!isKasir && <Skeleton className="h-28" />}
          </div>
        ) : isKasir ? (
          <div className="grid grid-cols-2 gap-3">
            <Card>
              <CardContent className="p-4">
                <span className="text-xs font-medium text-muted-foreground">Total Order (30 Hr)</span>
                <p className="mt-2 text-xl font-extrabold text-foreground">
                  {snap.totalTransactions.toLocaleString('id-ID')} struk
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Rata-rata {snap.kpis.avgDailyUnits} porsi/hari
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <span className="text-xs font-medium text-muted-foreground">Menu Terlaris</span>
                <p className="mt-2 truncate text-base font-extrabold text-foreground">
                  {snap.productRankings[0]?.name ?? '—'}
                </p>
                <p className="mt-1 text-xs font-semibold text-emerald-600">
                  {snap.productRankings[0]?.unitsSold ?? 0} terjual
                </p>
              </CardContent>
            </Card>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-muted-foreground">Omzet Bulan Ini</span>
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-50 text-[#0B6B4F] dark:bg-emerald-950 dark:text-emerald-300">
                    <Wallet className="h-3.5 w-3.5" />
                  </span>
                </div>
                <p className="mt-2 text-xl font-extrabold tracking-tight text-foreground">
                  {formatCompactIDR(snap.kpis.monthlyRevenue)}
                </p>
                <p
                  className={`mt-1 text-xs font-semibold ${
                    snap.kpis.revenueChangePct >= 0 ? 'text-emerald-600' : 'text-rose-600'
                  }`}
                >
                  {snap.kpis.revenueChangePct >= 0 ? '▲' : '▼'}{' '}
                  {snap.kpis.revenueChangePct >= 0 ? '+' : ''}
                  {snap.kpis.revenueChangePct}%{' '}
                  <span className="font-normal text-muted-foreground">vs bln lalu</span>
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-muted-foreground">Estimasi Profit</span>
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-50 text-[#0B6B4F] dark:bg-emerald-950 dark:text-emerald-300">
                    <TrendingUp className="h-3.5 w-3.5" />
                  </span>
                </div>
                <p className="mt-2 text-xl font-extrabold tracking-tight text-foreground">
                  {formatCompactIDR(snap.kpis.estimatedProfit)}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  <GlossaryTerm term="margin" label="Margin" />{' '}
                  <span className="font-bold text-emerald-600">{snap.kpis.grossMarginPct}%</span>
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-muted-foreground">Pelanggan Aktif</span>
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-sky-50 text-sky-600 dark:bg-sky-950 dark:text-sky-300">
                    <Users className="h-3.5 w-3.5" />
                  </span>
                </div>
                <p className="mt-2 text-xl font-extrabold tracking-tight text-foreground">
                  {snap.kpis.activeCustomers.toLocaleString('id-ID')}{' '}
                  <span className="text-xs font-medium text-muted-foreground">org</span>
                </p>
                <p className="mt-1 text-xs font-semibold text-emerald-600">
                  ▲ +{snap.kpis.newCustomers} baru
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-muted-foreground">
                    <GlossaryTerm term="roas" label="ROAS Iklan" />
                  </span>
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-amber-50 text-amber-600 dark:bg-amber-950 dark:text-amber-300">
                    <PieChart className="h-3.5 w-3.5" />
                  </span>
                </div>
                <p className="mt-2 text-xl font-extrabold tracking-tight text-foreground">
                  {snap.kpis.roas > 0 ? `${snap.kpis.roas}x` : '—'}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Biaya:{' '}
                  <span className="font-semibold text-foreground">
                    {formatCompactIDR(snap.kpis.totalAdSpend)}
                  </span>
                </p>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Main Analytical & Action Area: Stacked on mobile, 2-col 7/5 split on desktop */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          {/* 7-Day Sales Trend Bar Chart (Admin & Owner) OR Shift Transactions (Kasir) */}
          {snap && !isKasir && (
            <div className="lg:col-span-7">
              <Card className="h-full">
                <CardContent className="flex h-full flex-col justify-between p-4">
                  <div>
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <h2 className="flex items-center gap-2 text-sm font-bold text-foreground">
                        <TrendingUp className="h-4 w-4 text-rose-500" />
                        Tren Penjualan 7 Hari
                      </h2>
                      <Badge variant="success">
                        {snap.hasSufficientData ? 'Puncak Akhir Pekan' : 'Data Awal'}
                      </Badge>
                    </div>

                    <SevenDayChart data={snap.sevenDayTrend} />
                  </div>

                  <div className="mt-2 flex items-center justify-between border-t border-border/70 pt-3 text-xs">
                    <span className="text-muted-foreground">
                      Rata-rata order:{' '}
                      <strong className="text-foreground">
                        {snap.kpis.avgDailyUnits} porsi/hari
                      </strong>
                    </span>
                    <Link
                      href="/analisis"
                      className="inline-flex items-center gap-1 font-bold text-[#0B6B4F] hover:underline"
                    >
                      Detail Analisis <ArrowUpRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {isKasir && (
            <div className="space-y-4 lg:col-span-6">
              <Card>
                <CardContent className="space-y-3 p-4">
                  <h2 className="flex items-center gap-2 text-sm font-extrabold">
                    <Wallet className="h-4 w-4 text-[#0B6B4F]" />
                    Rekonsiliasi Laci Shift (25 Transaksi Terakhir)
                  </h2>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    {[
                      { id: 'qris', label: 'QRIS' },
                      { id: 'tunai', label: 'Tunai (Laci)' },
                      { id: 'ewallet', label: 'E-Wallet' },
                      { id: 'transfer', label: 'Transfer' },
                    ].map((pm) => {
                      const info = drawerTotals[pm.id] ?? { count: 0, total: 0 };
                      return (
                        <div key={pm.id} className="rounded-xl border border-border/70 bg-muted/40 p-2.5">
                          <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                            <span>{pm.label}</span>
                            <span>{info.count} struk</span>
                          </div>
                          <p className="mt-1 font-extrabold text-foreground">
                            {formatIDR(info.total)}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="space-y-3 p-4">
                  <div className="flex items-center justify-between">
                    <h2 className="flex items-center gap-2 text-sm font-extrabold">
                      <Receipt className="h-4 w-4 text-[#0B6B4F]" />
                      Transaksi Shift Terakhir
                    </h2>
                    <Link href="/input" className="text-xs font-bold text-[#0B6B4F] hover:underline">
                      + Catat Baru
                    </Link>
                  </div>
                  {(shiftTxQuery.data?.transactions ?? []).length === 0 ? (
                    <p className="text-xs text-muted-foreground">Belum ada transaksi shift tercatat.</p>
                  ) : (
                    <div className="space-y-2">
                      {(shiftTxQuery.data?.transactions ?? []).slice(0, 5).map((tx) => (
                        <div
                          key={tx.id}
                          className="flex items-center justify-between rounded-xl border border-border/70 bg-muted/30 px-3 py-2 text-xs"
                        >
                          <div className="min-w-0">
                            <p className="truncate font-bold text-foreground">
                              {tx.items[0]?.productName ?? 'Pesanan'}
                              {tx.items.length > 1 ? ` +${tx.items.length - 1} menu` : ''}
                            </p>
                            <p className="text-[11px] uppercase text-muted-foreground">
                              {tx.paymentMethod} • {tx.channel.replace('_', ' ')}
                            </p>
                          </div>
                          <span className="shrink-0 font-extrabold text-foreground">
                            {formatIDR(tx.total)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          )}

          {/* 3 AI Action Recommendations Card */}
          <div className={isKasir ? 'lg:col-span-6' : 'lg:col-span-5'}>
            <Card className="h-full">
          <CardContent className="space-y-3 p-4">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-[#0B6B4F] dark:bg-emerald-950 dark:text-emerald-300">
                  <Sparkles className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="text-sm font-extrabold text-foreground">
                    {isKasir ? 'Panduan Promo & Bundling Counter' : '3 Aksi Rekomendasi AI'}
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    {isKasir
                      ? 'Tawarkan paket berikut kepada pelanggan saat memesan'
                      : 'Dipersonalisasi untuk gerai Anda hari ini'}
                  </p>
                </div>
              </div>
              <Badge variant={isKasir ? 'success' : 'danger'}>
                {isKasir ? 'COUNTER' : 'PRIORITAS'}
              </Badge>
            </div>

            {recsQuery.isLoading ? (
              <Skeleton className="h-32 w-full" />
            ) : topRecs.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-border bg-muted/40 p-4 text-center">
                <p className="text-sm font-bold text-foreground">Data belum cukup</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Catat minimal 10 transaksi atau impor CSV agar AI bisa menyusun aksi bundling &
                  promo berbasis angka Anda.
                </p>
                <Link href="/input" className="mt-3 inline-block">
                  <Button size="sm">Tambah Transaksi Sekarang</Button>
                </Link>
              </div>
            ) : (
              <>
                <div className="space-y-2.5">
                  {topRecs.map((rec) => (
                    <div
                      key={rec.id}
                      className="rounded-2xl border border-border/80 bg-muted/40 p-3.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-card shadow-sm">
                            {rec.category === 'bundling' ? (
                              <Coffee className="h-4 w-4 text-[#0B6B4F]" />
                            ) : rec.category === 'stok' ? (
                              <Package className="h-4 w-4 text-amber-600" />
                            ) : (
                              <Lightbulb className="h-4 w-4 text-[#0B6B4F]" />
                            )}
                          </span>
                          <p className="text-sm font-bold text-foreground">{rec.title}</p>
                        </div>
                        {!isKasir && (
                          <Badge
                            variant={rec.category === 'stok' ? 'warning' : 'success'}
                            className="shrink-0"
                          >
                            {rec.badgeText}
                          </Badge>
                        )}
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                        {isKasir ? (rec.steps[0] ?? rec.reason) : rec.reason}
                      </p>
                    </div>
                  ))}
                </div>

                {roleCaps.canApplyRecommendations && firstPendingRec && (
                  <Button
                    type="button"
                    size="lg"
                    className="w-full"
                    disabled={applyMutation.isPending}
                    onClick={() => applyMutation.mutate(firstPendingRec.id)}
                  >
                    <Zap className="h-4 w-4 text-emerald-400" />
                    {firstPendingRec.status === 'diterapkan'
                      ? 'Sudah Diterapkan — Lihat Semua Aksi'
                      : 'Terapkan Rekomendasi Hari Ini'}
                  </Button>
                )}
              </>
            )}
            </CardContent>
          </Card>
          </div>
        </div>

        {/* Tindakan Cepat */}
        <div className="space-y-2.5">
          <h2 className="text-sm font-extrabold text-foreground">Tindakan Cepat</h2>
          <div className="grid grid-cols-3 gap-2.5">
            <Link
              href="/input"
              className="flex min-h-[88px] flex-col items-center justify-center gap-2 rounded-[20px] border border-border bg-card p-3 text-center shadow-card transition-colors hover:bg-muted/50"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-[#0B6B4F] dark:bg-emerald-950 dark:text-emerald-300">
                <Receipt className="h-5 w-5" />
              </span>
              <span className="text-xs font-bold text-foreground">Input Kasir</span>
            </Link>

            <Link
              href="/tanya-ai"
              className="flex min-h-[88px] flex-col items-center justify-center gap-2 rounded-[20px] border border-border bg-card p-3 text-center shadow-card transition-colors hover:bg-muted/50"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-[#0B6B4F] dark:bg-emerald-950 dark:text-emerald-300">
                <MessageCircle className="h-5 w-5" />
              </span>
              <span className="text-xs font-bold text-foreground">Tanya AI</span>
            </Link>

            {roleCaps.canManageProductsHpp ? (
              <Link
                href="/input?tab=hpp"
                className="flex min-h-[88px] flex-col items-center justify-center gap-2 rounded-[20px] border border-border bg-card p-3 text-center shadow-card transition-colors hover:bg-muted/50"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-300">
                  <Calculator className="h-5 w-5" />
                </span>
                <span className="text-xs font-bold text-foreground">Hitung HPP</span>
              </Link>
            ) : (
              <Link
                href="/input?tab=eod"
                className="flex min-h-[88px] flex-col items-center justify-center gap-2 rounded-[20px] border border-border bg-card p-3 text-center shadow-card transition-colors hover:bg-muted/50"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300">
                  <Check className="h-5 w-5" />
                </span>
                <span className="text-xs font-bold text-foreground">Tutup Hari</span>
              </Link>
            )}
          </div>
        </div>

        {/* Role-specific Bottom Action Cards */}
        {isAdminGerai && (
          <Card className="border-sky-200 bg-sky-50/50 dark:border-sky-900 dark:bg-sky-950/30">
            <CardContent className="space-y-3 p-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-extrabold text-foreground">
                    Meja Kerja Operasional Admin Gerai
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Kendalikan harga menu, bahan HPP, jam operasional, &amp; rekrut kasir gerai.
                  </p>
                </div>
                <Badge variant="info">ADMIN GERAI</Badge>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <Link href="/input?tab=hpp">
                  <Button type="button" variant="outline" size="sm" className="w-full justify-start">
                    <Calculator className="h-4 w-4 text-sky-700" />
                    Kelola Menu &amp; HPP
                  </Button>
                </Link>
                <Link href="/input?tab=csv">
                  <Button type="button" variant="outline" size="sm" className="w-full justify-start">
                    <Receipt className="h-4 w-4 text-sky-700" />
                    Impor CSV Kasir
                  </Button>
                </Link>
                <Link href="/profil">
                  <Button type="button" variant="outline" size="sm" className="w-full justify-start">
                    <Users className="h-4 w-4 text-sky-700" />
                    Jam Buka &amp; Tim Kasir
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        )}

        {activeRole === 'owner' && businesses.length > 1 && (
          <Card className="border-emerald-200/80 bg-card">
            <CardContent className="space-y-3 p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-extrabold text-foreground">
                    Ringkasan Multi-Outlet Pemilik ({businesses.length} Gerai)
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Berpindah cepat antar cabang untuk membandingkan performa.
                  </p>
                </div>
                <Badge variant="success">OWNER</Badge>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {businesses.map((biz) => {
                  const isCurrent = biz.id === activeBusiness?.id;
                  return (
                    <button
                      key={biz.id}
                      type="button"
                      onClick={() => setActiveBusinessId(biz.id)}
                      className={`flex items-center justify-between rounded-2xl border p-3 text-left transition-colors ${
                        isCurrent
                          ? 'border-[#0B6B4F] bg-emerald-50/70 dark:bg-emerald-950/40'
                          : 'border-border hover:bg-muted/50'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-foreground">{biz.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {biz.city} • {biz.openHour}–{biz.closeHour}
                        </p>
                      </div>
                      <Badge variant={isCurrent ? 'success' : 'muted'}>
                        {biz.plan === 'premium_plus'
                          ? 'Premium+'
                          : biz.plan === 'premium'
                            ? 'Premium'
                            : 'Free'}
                      </Badge>
                    </button>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        )}

        {roleCaps.canViewPlatformAdmin && (
          <Link href="/admin">
            <Card className="border-emerald-200 bg-emerald-50/50 transition-colors hover:bg-emerald-50 dark:border-emerald-900 dark:bg-emerald-950/30">
              <CardContent className="flex items-center justify-between gap-3 p-4">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#0B6B4F] text-white">
                    <Shield className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="text-sm font-bold text-foreground">Panel Admin Platform</p>
                    <p className="text-xs text-muted-foreground">
                      Pantau seluruh gerai terdaftar, pengguna aktif, adopsi AI, &amp; log audit keamanan.
                    </p>
                  </div>
                </div>
                <ChevronRight className="h-5 w-5 text-muted-foreground" />
              </CardContent>
            </Card>
          </Link>
        )}

        {roleCaps.canManageBilling && (
          <Link href="/profil?tab=paket">
            <Card className="transition-colors hover:bg-muted/40">
              <CardContent className="flex items-center justify-between gap-3 p-4">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-rose-50 text-rose-600 dark:bg-rose-950">
                    <Target className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="text-sm font-bold text-foreground">
                      Target Level: Kedai Ramai
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {remainingTx > 0
                        ? `Sisa ${remainingTx} transaksi menuju Tier Platinum`
                        : 'Tier Platinum tercapai! Cek paket & integrasi POS.'}
                    </p>
                  </div>
                </div>
                <ChevronRight className="h-5 w-5 text-muted-foreground" />
              </CardContent>
            </Card>
          </Link>
        )}
      </div>

      {/* Explainable Health Score Breakdown Bottom Sheet */}
      {snap && (
        <BottomSheet
          open={scoreSheetOpen}
          onClose={() => setScoreSheetOpen(false)}
          title={`Skor Kesehatan: ${snap.healthScore.score}/100`}
          subtitle="Rincian komponen perhitungan otomatis"
        >
          <div className="space-y-3 text-sm">
            {[
              { label: 'Tren Omzet (maks 25)', val: snap.healthScore.components.revenueTrendScore, max: 25 },
              { label: 'Kesehatan Margin (maks 25)', val: snap.healthScore.components.marginScore, max: 25 },
              { label: 'Pelanggan Repeat (maks 20)', val: snap.healthScore.components.repeatCustomerScore, max: 20 },
              { label: 'Efisiensi Iklan ROAS (maks 15)', val: snap.healthScore.components.adEfficiencyScore, max: 15 },
              { label: 'Kelengkapan Data (maks 15)', val: snap.healthScore.components.dataCompletenessScore, max: 15 },
            ].map((item) => (
              <div key={item.label} className="space-y-1">
                <div className="flex justify-between text-xs font-semibold">
                  <span>{item.label}</span>
                  <span>
                    {item.val}/{item.max}
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-[#0B6B4F]"
                    style={{ width: `${(item.val / item.max) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </BottomSheet>
      )}
    </AppShell>
  );
}
