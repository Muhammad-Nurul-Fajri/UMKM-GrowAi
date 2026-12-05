'use client';

import * as React from 'react';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CheckCircle2,
  Copy,
  Lock,
  Sliders,
  Sparkles,
  TrendingUp,
  Zap,
} from 'lucide-react';
import { AppShell } from '@/components/layout/app-shell';
import { useApp } from '@/components/providers/app-provider';
import { Button } from '@/components/ui/button';
import { Badge, Card, CardContent, Skeleton } from '@/components/ui/primitives';
import { BottomSheet } from '@/components/ui/feedback';
import { formatCompactIDR, formatIDR } from '@/lib/utils';
import type { Recommendation, WeeklyDigest } from '@/types/domain';

type FilterTab = 'semua' | 'bundling' | 'promo' | 'harga_hpp';

export default function RekomendasiPage() {
  const { activeBusiness, activeRole, roleCaps, showToast } = useApp();
  const isKasir = activeRole === 'kasir';
  const queryClient = useQueryClient();
  const [filter, setFilter] = React.useState<FilterTab>('semua');
  const [simRec, setSimRec] = React.useState<Recommendation | null>(null);

  // Simulation slider states
  const [priceChangePct, setPriceChangePct] = React.useState(0);
  const [discountPct, setDiscountPct] = React.useState(10);
  const [durationDays, setDurationDays] = React.useState(30);
  const [expectedDailyUnits, setExpectedDailyUnits] = React.useState(12);
  const [simResult, setSimResult] = React.useState<{
    adjustedPrice: number;
    projectedMarginPct: number;
    projectedRevenue: number;
    projectedGrossProfit: number;
    breakEvenUnits: number | null;
    disclaimer: string;
  } | null>(null);
  const [simPlanError, setSimPlanError] = React.useState('');

  const recsQuery = useQuery({
    queryKey: ['recommendations', activeBusiness?.id],
    enabled: Boolean(activeBusiness?.id),
    queryFn: async () => {
      const res = await fetch(`/api/recommendations?businessId=${activeBusiness!.id}`);
      if (!res.ok) throw new Error('Gagal memuat rekomendasi');
      return (await res.json()) as {
        recommendations: Recommendation[];
        totalAvailableCount: number;
        deepUnlocked: boolean;
        digestUnlocked: boolean;
        weeklyDigest: WeeklyDigest | null;
      };
    },
  });

  const actionMutation = useMutation({
    mutationFn: async (vars: {
      recommendationId: string;
      status: 'diterapkan' | 'diukur' | 'diabaikan';
    }) => {
      const res = await fetch('/api/recommendations', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          businessId: activeBusiness!.id,
          recommendationId: vars.recommendationId,
          status: vars.status,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error ?? 'Gagal mengubah status');
      return data;
    },
    onSuccess: (_data, vars) => {
      queryClient.invalidateQueries({ queryKey: ['recommendations', activeBusiness?.id] });
      const msg =
        vars.status === 'diterapkan'
          ? 'Berhasil ditandai Diterapkan!'
          : vars.status === 'diukur'
            ? 'Hasil sebelum & sesudah berhasil dicatat!'
            : 'Rekomendasi disimpan untuk nanti.';
      showToast(msg, 'success');
    },
    onError: (err: Error) => showToast(err.message, 'error'),
  });

  const runSimulation = React.useCallback(async () => {
    if (!simRec || !activeBusiness) return;
    setSimPlanError('');
    try {
      const res = await fetch('/api/recommendations/simulate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          businessId: activeBusiness.id,
          recommendationId: simRec.id,
          priceChangePct,
          discountPct,
          durationDays,
          expectedDailyUnits,
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        code?: string;
        simulation?: typeof simResult;
      };
      if (!res.ok) {
        if (data.code === 'PLAN_UPGRADE_REQUIRED') {
          setSimPlanError(data.error ?? 'Membutuhkan paket Premium+.');
        } else {
          setSimPlanError(data.error ?? 'Gagal menghitung simulasi.');
        }
        setSimResult(null);
        return;
      }
      setSimResult(data.simulation ?? null);
    } catch {
      setSimPlanError('Gagal terhubung ke server simulasi.');
    }
  }, [simRec, activeBusiness, priceChangePct, discountPct, durationDays, expectedDailyUnits]);

  React.useEffect(() => {
    if (simRec) {
      runSimulation();
    }
  }, [simRec, runSimulation]);

  const recs = recsQuery.data?.recommendations ?? [];
  const filtered = recs.filter((r) => {
    if (filter === 'semua') return true;
    if (filter === 'bundling') return r.category === 'bundling' || r.category === 'stok';
    if (filter === 'promo') return r.category === 'promo' || r.category === 'iklan';
    return r.category === 'harga_hpp';
  });

  const digest = recsQuery.data?.weeklyDigest;

  return (
    <AppShell>
      <div className="space-y-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h1 className="text-xl font-extrabold text-foreground">
              {isKasir ? 'Panduan Promo & Bundling Counter' : 'Aksi Rekomendasi AI'}
            </h1>
            <p className="text-xs text-muted-foreground">
              {isKasir
                ? 'Daftar paket promo yang dapat Anda tawarkan kepada pelanggan saat memesan.'
                : 'Setiap saran dihitung dari transaksi & HPP asli Anda.'}
            </p>
          </div>
          <Badge variant="success">
            <Sparkles className="h-3 w-3" />
            {recs.length} {isKasir ? 'Panduan' : 'Aksi'}
          </Badge>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
          {[
            { id: 'semua', label: 'Semua' },
            { id: 'bundling', label: 'Bundling & Menu' },
            { id: 'promo', label: 'Promo & Waktu' },
            { id: 'harga_hpp', label: 'Harga & HPP' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id as FilterTab)}
              className={`min-h-[40px] shrink-0 rounded-full px-4 text-xs font-bold transition-colors ${
                filter === tab.id
                  ? 'bg-[#0B6B4F] text-white'
                  : 'border border-border bg-card text-muted-foreground hover:text-foreground'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Weekly Digest Card (Admin & Owner only) */}
        {!isKasir &&
          (digest ? (
            <Card className="border-emerald-200 bg-emerald-50/60 dark:border-emerald-900 dark:bg-emerald-950/30">
              <CardContent className="space-y-2.5 p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold uppercase tracking-wide text-[#0B6B4F] dark:text-emerald-300">
                    Ringkasan Senin Pagi • {digest.weekLabel}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(digest.whatsappText);
                      showToast('Teks WhatsApp berhasil disalin!', 'success');
                    }}
                    className="inline-flex items-center gap-1 rounded-full bg-card px-2.5 py-1 text-[11px] font-bold text-[#0B6B4F] shadow-sm"
                  >
                    <Copy className="h-3 w-3" />
                    Salin WA
                  </button>
                </div>
                <p className="text-xs leading-relaxed text-foreground">{digest.summaryText}</p>
              </CardContent>
            </Card>
          ) : (
            !recsQuery.isLoading && (
              <Card className="border-dashed">
                <CardContent className="flex items-center justify-between gap-3 p-4">
                  <div className="flex items-center gap-2.5">
                    <Lock className="h-4 w-4 text-amber-600" />
                    <p className="text-xs text-muted-foreground">
                      Ringkasan Mingguan otomatis &amp; strategi lanjutan tersedia di paket{' '}
                      <strong className="text-foreground">Premium</strong>.
                    </p>
                  </div>
                  {roleCaps.canManageBilling && (
                    <Link href="/profil?tab=paket">
                      <Button size="sm" variant="secondary">
                        Upgrade
                      </Button>
                    </Link>
                  )}
                </CardContent>
              </Card>
            )
          ))}

        {/* Recommendation List */}
        {recsQuery.isLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-48" />
            <Skeleton className="h-48" />
          </div>
        ) : filtered.length === 0 ? (
          <Card>
            <CardContent className="p-6 text-center">
              <p className="text-sm font-bold">Belum ada rekomendasi untuk filter ini</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Tambahkan minimal 10 transaksi penjualan agar AI bisa menganalisis pola bisnis Anda.
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {filtered.map((rec) => (
              <Card key={rec.id}>
                <CardContent className="space-y-3 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge
                          variant={
                            rec.status === 'diukur'
                              ? 'success'
                              : rec.status === 'diterapkan'
                                ? 'info'
                                : rec.status === 'diabaikan'
                                  ? 'muted'
                                  : 'warning'
                          }
                        >
                          {rec.status === 'baru'
                            ? 'Baru'
                            : rec.status === 'diterapkan'
                              ? 'Diterapkan'
                              : rec.status === 'diukur'
                                ? 'Diukur'
                                : 'Nanti'}
                        </Badge>
                        <Badge variant="muted">Keyakinan: {rec.confidence}</Badge>
                      </div>
                      <h2 className="text-base font-extrabold text-foreground">{rec.title}</h2>
                    </div>
                    {!isKasir && (
                      <Badge variant="success" className="shrink-0">
                        {rec.impactLabel}
                      </Badge>
                    )}
                  </div>

                  {/* Plain-language "Kenapa?" */}
                  {!isKasir && (
                    <div className="rounded-2xl bg-muted/60 p-3 text-xs leading-relaxed">
                      <p className="font-bold text-foreground">Kenapa disarankan?</p>
                      <p className="mt-0.5 text-muted-foreground">{rec.reason}</p>
                      <p className="mt-1.5 text-[11px] font-medium text-[#0B6B4F]">
                        Perkiraan dampak: {formatCompactIDR(rec.impactMin)} –{' '}
                        {formatCompactIDR(rec.impactMax)} (perkiraan, bukan jaminan)
                      </p>
                    </div>
                  )}

                  {/* Action Steps */}
                  <div className="space-y-1">
                    <p className="text-xs font-bold text-foreground">Langkah Penerapan:</p>
                    <ol className="list-inside list-decimal space-y-1 text-xs text-muted-foreground">
                      {rec.steps.map((step, i) => (
                        <li key={i}>{step}</li>
                      ))}
                    </ol>
                  </div>

                  {/* Measured Before/After Result */}
                  {rec.measuredResult && (
                    <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-3 text-xs dark:border-emerald-900 dark:bg-emerald-950/30">
                      <p className="flex items-center gap-1.5 font-bold text-[#0B6B4F]">
                        <TrendingUp className="h-3.5 w-3.5" />
                        Hasil Pengukuran
                      </p>
                      <p className="mt-1 text-muted-foreground">
                        Margin: {rec.measuredResult.beforeMargin}% →{' '}
                        <strong className="text-foreground">
                          {rec.measuredResult.afterMargin}%
                        </strong>{' '}
                        • {rec.measuredResult.notes}
                      </p>
                    </div>
                  )}

                  {/* Buttons (Only Admin Gerai & Owner can apply/simulate/dismiss) */}
                  {roleCaps.canApplyRecommendations ? (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {rec.status === 'baru' || rec.status === 'diabaikan' ? (
                        <Button
                          type="button"
                          size="sm"
                          className="flex-1"
                          disabled={actionMutation.isPending}
                          onClick={() =>
                            actionMutation.mutate({
                              recommendationId: rec.id,
                              status: 'diterapkan',
                            })
                          }
                        >
                          <Zap className="h-3.5 w-3.5 text-emerald-400" />
                          Terapkan
                        </Button>
                      ) : rec.status === 'diterapkan' ? (
                        <Button
                          type="button"
                          size="sm"
                          variant="primary"
                          className="flex-1"
                          disabled={actionMutation.isPending}
                          onClick={() =>
                            actionMutation.mutate({
                              recommendationId: rec.id,
                              status: 'diukur',
                            })
                          }
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Ukur Hasil
                        </Button>
                      ) : null}

                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        onClick={() => {
                          setSimResult(null);
                          setSimPlanError('');
                          setSimRec(rec);
                        }}
                      >
                        <Sliders className="h-3.5 w-3.5" />
                        Simulasikan
                      </Button>

                      {rec.status === 'baru' && (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            actionMutation.mutate({
                              recommendationId: rec.id,
                              status: 'diabaikan',
                            })
                          }
                        >
                          Nanti
                        </Button>
                      )}
                    </div>
                  ) : (
                    <p className="rounded-xl bg-muted/50 px-3 py-2 text-[11px] font-medium text-muted-foreground">
                      Mode Kasir (Baca Saja): Pengaktifan &amp; simulasi strategi dilakukan oleh
                      Admin Gerai atau Pemilik.
                    </p>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Simulasi Dampak Bottom Sheet */}
      <BottomSheet
        open={Boolean(simRec)}
        onClose={() => setSimRec(null)}
        title="Simulasi Dampak Bisnis"
        subtitle={simRec?.title}
      >
        <div className="space-y-4 text-sm">
          <div className="space-y-3 rounded-2xl bg-muted/50 p-3.5">
            <div>
              <div className="flex justify-between text-xs font-semibold">
                <span>Ubah Harga Dasar</span>
                <span>
                  {priceChangePct > 0 ? `+${priceChangePct}%` : `${priceChangePct}%`}
                </span>
              </div>
              <input
                type="range"
                min={-20}
                max={30}
                value={priceChangePct}
                onChange={(e) => setPriceChangePct(Number(e.target.value))}
                className="mt-1 w-full accent-[#0B6B4F]"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs font-semibold">
                <span>Diskon Promo</span>
                <span>{discountPct}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={35}
                value={discountPct}
                onChange={(e) => setDiscountPct(Number(e.target.value))}
                className="mt-1 w-full accent-[#0B6B4F]"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs font-semibold">
                <span>Durasi Program</span>
                <span>{durationDays} hari</span>
              </div>
              <input
                type="range"
                min={7}
                max={60}
                value={durationDays}
                onChange={(e) => setDurationDays(Number(e.target.value))}
                className="mt-1 w-full accent-[#0B6B4F]"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs font-semibold">
                <span>Target Terjual per Hari</span>
                <span>{expectedDailyUnits} porsi/hari</span>
              </div>
              <input
                type="range"
                min={3}
                max={60}
                value={expectedDailyUnits}
                onChange={(e) => setExpectedDailyUnits(Number(e.target.value))}
                className="mt-1 w-full accent-[#0B6B4F]"
              />
            </div>
          </div>

          {simPlanError ? (
            <div className="space-y-2.5 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs">
              <p className="flex items-center gap-1.5 font-bold text-amber-900">
                <Lock className="h-4 w-4" />
                {simPlanError}
              </p>
              <Link href="/profil?tab=paket" onClick={() => setSimRec(null)}>
                <Button size="sm" className="w-full">
                  Lihat Paket Premium+ (Rp 99.000/bln)
                </Button>
              </Link>
            </div>
          ) : simResult ? (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-2.5">
                <div className="rounded-2xl border border-border p-3">
                  <p className="text-[11px] text-muted-foreground">Harga Efektif</p>
                  <p className="text-base font-extrabold">{formatIDR(simResult.adjustedPrice)}</p>
                </div>
                <div className="rounded-2xl border border-border p-3">
                  <p className="text-[11px] text-muted-foreground">Proyeksi Margin</p>
                  <p className="text-base font-extrabold text-emerald-600">
                    {simResult.projectedMarginPct}%
                  </p>
                </div>
                <div className="rounded-2xl border border-border p-3">
                  <p className="text-[11px] text-muted-foreground">Proyeksi Omzet</p>
                  <p className="text-base font-extrabold">
                    {formatCompactIDR(simResult.projectedRevenue)}
                  </p>
                </div>
                <div className="rounded-2xl border border-border p-3">
                  <p className="text-[11px] text-muted-foreground">Titik Impas (BEP)</p>
                  <p className="text-base font-extrabold">
                    {simResult.breakEvenUnits ? `${simResult.breakEvenUnits} porsi` : 'Rugi'}
                  </p>
                </div>
              </div>
              <p className="rounded-xl bg-muted/70 px-3 py-2 text-[11px] font-medium text-muted-foreground">
                ⚠️ {simResult.disclaimer}
              </p>
            </div>
          ) : null}
        </div>
      </BottomSheet>
    </AppShell>
  );
}
