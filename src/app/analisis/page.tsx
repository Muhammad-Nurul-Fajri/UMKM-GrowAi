'use client';

import * as React from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import {
  Clock,
  Download,
  Lock,
  Megaphone,
  Printer,
  ShoppingBag,
  Users,
} from 'lucide-react';
import { AppShell } from '@/components/layout/app-shell';
import { useApp } from '@/components/providers/app-provider';
import { Button } from '@/components/ui/button';
import { Badge, Card, CardContent, Input, Skeleton } from '@/components/ui/primitives';
import { GlossaryTerm } from '@/components/ui/feedback';
import { escapeCsvCell, formatCompactIDR, formatIDR } from '@/lib/utils';
import type { AnalyticsSnapshot } from '@/types/domain';

type RangePreset = '1' | '7' | '30' | 'custom';

export default function AnalisisPage() {
  const { activeBusiness, roleCaps } = useApp();
  const [range, setRange] = React.useState<RangePreset>('30');
  const [customStart, setCustomStart] = React.useState('2026-11-05');
  const [customEnd, setCustomEnd] = React.useState('2026-12-05');

  const queryUrl = React.useMemo(() => {
    if (!activeBusiness || !roleCaps.canViewFinancialMargins) return '';
    if (range === 'custom') {
      return `/api/analytics?businessId=${activeBusiness.id}&start=${customStart}&end=${customEnd}`;
    }
    return `/api/analytics?businessId=${activeBusiness.id}&days=${range}`;
  }, [activeBusiness, roleCaps.canViewFinancialMargins, range, customStart, customEnd]);

  const analyticsQuery = useQuery({
    queryKey: ['analytics-detail', queryUrl],
    enabled: Boolean(queryUrl),
    queryFn: async () => {
      const res = await fetch(queryUrl);
      if (!res.ok) throw new Error('Gagal memuat analitik');
      return (await res.json()) as {
        snapshot: AnalyticsSnapshot;
        deepAnalyticsUnlocked: boolean;
      };
    },
  });

  const snap = analyticsQuery.data?.snapshot;
  const deepUnlocked = analyticsQuery.data?.deepAnalyticsUnlocked ?? false;

  function handleExportCsv() {
    if (!snap || !activeBusiness) return;
    const headers = ['Produk', 'Kategori', 'Harga', 'HPP', 'Terjual', 'Omzet', 'Margin_%', 'Status'];
    const lines = [
      headers.join(','),
      ...snap.productRankings.map((p) =>
        [
          escapeCsvCell(p.name),
          escapeCsvCell(p.category),
          p.price,
          p.hpp,
          p.unitsSold,
          p.revenue,
          p.marginPct,
          escapeCsvCell(p.badge),
        ].join(',')
      ),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `analisis-${activeBusiness.name.toLowerCase().replace(/\s+/g, '-')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const heatmapHours = [7, 8, 9, 10, 12, 14, 15, 16, 17, 19, 20];
  const dayNames = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];

  return (
    <AppShell>
      {!roleCaps.canViewFinancialMargins ? (
        <Card>
          <CardContent className="space-y-3 p-6 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-50 text-amber-600">
              <Lock className="h-6 w-6" />
            </div>
            <h1 className="text-base font-extrabold">
              Analisis Keuangan Khusus Admin Gerai &amp; Pemilik
            </h1>
            <p className="text-xs leading-relaxed text-muted-foreground">
              Peran Kasir hanya memiliki akses ke pencatatan penjualan, ringkasan shift, promo aktif,
              dan Tanya AI. Data margin HPP serta ROAS iklan dijaga untuk Admin Gerai dan Pemilik.
            </p>
            <Link href="/input" className="inline-block">
              <Button>Kembali ke Input Kasir</Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-xl font-extrabold text-foreground">Analisis Mendalam</h1>
            <p className="text-xs text-muted-foreground">
              Performa menu, jam ramai, iklan, dan segmen pelanggan.
            </p>
          </div>
          <div className="flex gap-1.5">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={handleExportCsv}
              disabled={!snap}
            >
              <Download className="h-3.5 w-3.5" />
              CSV
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => window.print()}
            >
              <Printer className="h-3.5 w-3.5" />
              PDF
            </Button>
          </div>
        </div>

        {/* Date Range Filter */}
        <div className="space-y-2">
          <div className="grid grid-cols-4 gap-1.5 rounded-2xl bg-muted p-1">
            {[
              { id: '1', label: 'Hari ini' },
              { id: '7', label: '7 Hari' },
              { id: '30', label: '30 Hari' },
              { id: 'custom', label: 'Custom' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setRange(item.id as RangePreset)}
                className={`min-h-[38px] rounded-xl text-xs font-bold ${
                  range === item.id ? 'bg-card text-[#0B6B4F] shadow-sm' : 'text-muted-foreground'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {range === 'custom' && (
            <div className="grid grid-cols-2 gap-2">
              <Input
                type="date"
                value={customStart}
                onChange={(e) => setCustomStart(e.target.value)}
              />
              <Input
                type="date"
                value={customEnd}
                onChange={(e) => setCustomEnd(e.target.value)}
              />
            </div>
          )}
        </div>

        {analyticsQuery.isLoading || !snap ? (
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            <Skeleton className="h-56" />
            <Skeleton className="h-56" />
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {/* 1. Menu Terlaris & Margin */}
            <Card>
              <CardContent className="space-y-3 p-4">
                <div className="flex items-center justify-between">
                  <h2 className="flex items-center gap-2 text-sm font-extrabold">
                    <ShoppingBag className="h-4 w-4 text-[#0B6B4F]" />
                    Menu Terlaris & <GlossaryTerm term="margin" label="Margin" />
                  </h2>
                  <span className="text-xs text-muted-foreground">
                    {snap.productRankings.length} menu
                  </span>
                </div>

                <div className="space-y-2.5">
                  {snap.productRankings.slice(0, 10).map((prod, idx) => (
                    <div
                      key={prod.productId}
                      className="flex items-center justify-between gap-2 rounded-2xl border border-border/70 bg-muted/30 p-3"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-muted-foreground">
                            #{idx + 1}
                          </span>
                          <p className="truncate text-sm font-bold text-foreground">{prod.name}</p>
                        </div>
                        <p className="mt-0.5 text-[11px] text-muted-foreground">
                          Terjual {prod.unitsSold} • Kontribusi {prod.contributionPct}% •{' '}
                          <span
                            className={
                              prod.marginPct < 30 ? 'font-bold text-rose-600' : 'font-semibold'
                            }
                          >
                            Margin {prod.marginPct}%
                          </span>
                          {prod.hppChangePct > 10 && (
                            <span className="ml-1 font-bold text-rose-600">
                              (HPP +{prod.hppChangePct}%)
                            </span>
                          )}
                        </p>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="text-sm font-extrabold text-foreground">
                          {formatCompactIDR(prod.revenue)}
                        </p>
                        <Badge
                          variant={
                            prod.badge === 'Unggulan'
                              ? 'success'
                              : prod.badge === 'Margin Rendah'
                                ? 'danger'
                                : prod.badge === 'Perlu Evaluasi'
                                  ? 'warning'
                                  : 'muted'
                          }
                          className="mt-0.5 text-[10px]"
                        >
                          {prod.badge}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* 2. Distribusi Jam Ramai (Heatmap) */}
            <Card>
              <CardContent className="space-y-3 p-4">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="flex items-center gap-2 text-sm font-extrabold">
                    <Clock className="h-4 w-4 text-[#0B6B4F]" />
                    Distribusi Jam Ramai
                  </h2>
                  <Badge variant="success">Ramai: {snap.peakHoursLabel}</Badge>
                </div>

                <div className="overflow-x-auto">
                  <div className="min-w-[320px] space-y-1">
                    <div className="grid grid-cols-12 gap-1 text-[10px] font-bold text-muted-foreground">
                      <span />
                      {heatmapHours.map((h) => (
                        <span key={h} className="text-center">
                          {String(h).padStart(2, '0')}
                        </span>
                      ))}
                    </div>
                    {dayNames.map((day, dayIdx) => (
                      <div key={day} className="grid grid-cols-12 items-center gap-1">
                        <span className="text-[11px] font-bold text-muted-foreground">{day}</span>
                        {heatmapHours.map((hour) => {
                          const cell = snap.hourlyHeatmap.find(
                            (c) => c.dayIndex === dayIdx && c.hour === hour
                          );
                          const intensity = cell?.intensity ?? 0;
                          const bg =
                            intensity > 0.7
                              ? 'bg-[#0B6B4F] text-white'
                              : intensity > 0.4
                                ? 'bg-emerald-500/75 text-white'
                                : intensity > 0.15
                                  ? 'bg-emerald-200 text-emerald-950'
                                  : 'bg-muted text-muted-foreground';
                          return (
                            <div
                              key={hour}
                              title={`${day} ${hour}:00 — ${cell?.orders ?? 0} transaksi`}
                              className={`flex h-6 items-center justify-center rounded-md text-[9px] font-bold ${bg}`}
                            >
                              {cell?.orders ?? 0}
                            </div>
                          );
                        })}
                      </div>
                    ))}
                  </div>
                </div>

                <p className="rounded-xl bg-muted/60 p-3 text-xs text-muted-foreground">
                  <strong className="text-foreground">Wawasan AI:</strong> Jam paling sepi berada
                  di <strong className="text-foreground">{snap.slowHoursLabel}</strong>. Gunakan
                  rentang waktu ini untuk promo Happy Hour agar kapasitas dapur tetap produktif.
                </p>
              </CardContent>
            </Card>

            {/* 3. Efektivitas Iklan & Promosi */}
            <Card>
              <CardContent className="space-y-3 p-4">
                <h2 className="flex items-center gap-2 text-sm font-extrabold">
                  <Megaphone className="h-4 w-4 text-[#0B6B4F]" />
                  Efektivitas Iklan & <GlossaryTerm term="roas" label="ROAS" />
                </h2>

                {!deepUnlocked ? (
                  <div className="flex items-center justify-between gap-3 rounded-2xl border border-dashed border-border p-4">
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <Lock className="h-4 w-4 shrink-0 text-amber-600" />
                      <span>Laporan ROAS detail per kanal iklan tersedia di paket Premium.</span>
                    </div>
                    <Link href="/profil?tab=paket">
                      <Button size="sm" variant="secondary">
                        Upgrade
                      </Button>
                    </Link>
                  </div>
                ) : snap.adEffectiveness.length === 0 ? (
                  <p className="text-xs text-muted-foreground">
                    Belum ada data biaya iklan. Catat biaya iklan di halaman Input Data.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {snap.adEffectiveness.map((ad) => (
                      <div
                        key={ad.platform}
                        className="flex items-center justify-between rounded-2xl border border-border/70 p-3 text-xs"
                      >
                        <div>
                          <p className="font-bold text-foreground">{ad.platformLabel}</p>
                          <p className="text-muted-foreground">
                            Biaya {formatIDR(ad.spend)} • Biaya/Pelanggan{' '}
                            {formatIDR(ad.costPerCustomer)}
                          </p>
                        </div>
                        <div className="text-right">
                          <Badge variant={ad.roas >= 3 ? 'success' : 'warning'}>
                            ROAS {ad.roas}x
                          </Badge>
                          <p className="mt-1 font-semibold text-foreground">
                            Omzet {formatCompactIDR(ad.attributedRevenue)}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* 4. Segmentasi Pelanggan */}
            <Card>
              <CardContent className="space-y-3 p-4">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="flex items-center gap-2 text-sm font-extrabold">
                    <Users className="h-4 w-4 text-[#0B6B4F]" />
                    Segmentasi Pelanggan & Kanal
                  </h2>
                  <span className="text-xs font-semibold text-emerald-700">
                    Repeat {snap.repeatRatioPct}% • Baru {snap.newCustomerPct}%
                  </span>
                </div>

                <div className="space-y-2.5">
                  {snap.customerSegments.map((seg) => (
                    <div
                      key={seg.channel}
                      className="space-y-1.5 rounded-2xl border border-border/70 p-3 text-xs"
                    >
                      <div className="flex items-center justify-between font-bold">
                        <span>{seg.channelLabel}</span>
                        <span>
                          {seg.sharePct}% ({seg.orders} order)
                        </span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-muted">
                        <div
                          className="h-full rounded-full bg-[#0B6B4F]"
                          style={{ width: `${Math.min(100, seg.sharePct)}%` }}
                        />
                      </div>
                      <p className="text-[11px] text-muted-foreground">{seg.strategy}</p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
      )}
    </AppShell>
  );
}
