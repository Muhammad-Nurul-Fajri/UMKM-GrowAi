'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { Activity, Building2, Lock, Shield, TrendingUp, Users } from 'lucide-react';
import { AppShell } from '@/components/layout/app-shell';
import { useApp } from '@/components/providers/app-provider';
import { Button } from '@/components/ui/button';
import { Badge, Card, CardContent, Skeleton } from '@/components/ui/primitives';

interface AdminMetrics {
  totalUsers: number;
  totalBusinesses: number;
  activeWeeklyUsers: number;
  totalRecommendations: number;
  appliedRecommendations: number;
  adoptionRatePct: number;
  avgMarginChangePct: number;
  planBreakdown: {
    free: number;
    premium: number;
    premium_plus: number;
  };
  roleBreakdown: {
    owner: number;
    admin: number;
    kasir: number;
  };
  businessesDirectory: Array<{
    id: string;
    name: string;
    type: string;
    city: string;
    plan: 'free' | 'premium' | 'premium_plus';
    isOpen: boolean;
    productCount: number;
    txCount: number;
    memberCount: number;
  }>;
  usersDirectory: Array<{
    id: string;
    fullName: string;
    email: string;
    role: 'user' | 'platform_admin';
    createdAt: string;
  }>;
  recentAuditLogs: Array<{
    id: string;
    action: string;
    details: string;
    createdAt: string;
  }>;
}

export default function AdminPage() {
  const { roleCaps } = useApp();

  const metricsQuery = useQuery({
    queryKey: ['admin-metrics'],
    enabled: roleCaps.canViewPlatformAdmin,
    queryFn: async () => {
      const res = await fetch('/api/admin/metrics');
      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        throw new Error(data.error ?? 'Akses admin ditolak');
      }
      return (await res.json()) as { metrics: AdminMetrics };
    },
  });

  const m = metricsQuery.data?.metrics;

  return (
    <AppShell>
      {!roleCaps.canViewPlatformAdmin ? (
        <Card>
          <CardContent className="space-y-3 p-6 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-rose-50 text-rose-600">
              <Lock className="h-6 w-6" />
            </div>
            <h1 className="text-base font-extrabold">Khusus Admin Platform</h1>
            <p className="text-xs leading-relaxed text-muted-foreground">
              Halaman ini hanya tersedia untuk akun pengelola platform (Platform Admin) untuk
              memantau seluruh gerai terdaftar, pengguna aktif, &amp; log keamanan sistem.
            </p>
            <Link href="/ringkasan" className="inline-block">
              <Button>Kembali ke Ringkasan</Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h1 className="text-xl font-extrabold">Panel Admin Platform &amp; Metrik Dampak</h1>
              <p className="text-xs text-muted-foreground">
                Pengawasan lintas gerai, adopsi AI, distribusi peran, dan log audit keamanan.
              </p>
            </div>
            <Badge variant="success">
              <Shield className="h-3 w-3" />
              Platform Admin
            </Badge>
          </div>

          {metricsQuery.isLoading ? (
            <Skeleton className="h-44 w-full" />
          ) : metricsQuery.isError ? (
            <Card>
              <CardContent className="p-5 text-sm text-rose-700">
                {(metricsQuery.error as Error).message}
              </CardContent>
            </Card>
          ) : m ? (
            <>
              <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <Card>
                  <CardContent className="p-4">
                    <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <Users className="h-3.5 w-3.5" /> Total Pengguna / Gerai
                    </p>
                    <p className="mt-1 text-2xl font-extrabold">
                      {m.totalUsers}{' '}
                      <span className="text-sm font-semibold">/ {m.totalBusinesses}</span>
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="p-4">
                    <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <Activity className="h-3.5 w-3.5" /> Pengguna Aktif Mingguan
                    </p>
                    <p className="mt-1 text-2xl font-extrabold text-[#0B6B4F]">
                      {m.activeWeeklyUsers}
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="p-4">
                    <p className="text-xs text-muted-foreground">% Rekomendasi Diterapkan</p>
                    <p className="mt-1 text-2xl font-extrabold">{m.adoptionRatePct}%</p>
                    <p className="text-[11px] text-muted-foreground">
                      {m.appliedRecommendations} dari {m.totalRecommendations} saran
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="p-4">
                    <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <TrendingUp className="h-3.5 w-3.5" /> Perubahan Margin Pasca Aksi
                    </p>
                    <p className="mt-1 text-2xl font-extrabold text-emerald-600">
                      +{m.avgMarginChangePct}%
                    </p>
                  </CardContent>
                </Card>
              </div>

              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <Card>
                  <CardContent className="space-y-2.5 p-4 text-xs">
                    <h2 className="text-sm font-extrabold">Distribusi Paket Usaha</h2>
                    <div className="grid grid-cols-3 gap-2 text-center">
                      <div className="rounded-xl bg-muted/60 p-2.5">
                        <p className="text-lg font-extrabold">{m.planBreakdown.free}</p>
                        <p className="text-muted-foreground">Free</p>
                      </div>
                      <div className="rounded-xl bg-emerald-50 p-2.5 dark:bg-emerald-950/40">
                        <p className="text-lg font-extrabold text-[#0B6B4F]">
                          {m.planBreakdown.premium}
                        </p>
                        <p className="text-muted-foreground">Premium</p>
                      </div>
                      <div className="rounded-xl bg-emerald-100/70 p-2.5 dark:bg-emerald-900/40">
                        <p className="text-lg font-extrabold text-[#0B6B4F]">
                          {m.planBreakdown.premium_plus}
                        </p>
                        <p className="text-muted-foreground">Premium+</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="space-y-2.5 p-4 text-xs">
                    <h2 className="text-sm font-extrabold">Distribusi Peran Anggota</h2>
                    <div className="grid grid-cols-3 gap-2 text-center">
                      <div className="rounded-xl bg-emerald-50 p-2.5 dark:bg-emerald-950/40">
                        <p className="text-lg font-extrabold text-[#0B6B4F]">
                          {m.roleBreakdown.owner}
                        </p>
                        <p className="text-muted-foreground">Owner</p>
                      </div>
                      <div className="rounded-xl bg-sky-50 p-2.5 dark:bg-sky-950/40">
                        <p className="text-lg font-extrabold text-sky-700">
                          {m.roleBreakdown.admin}
                        </p>
                        <p className="text-muted-foreground">Admin Gerai</p>
                      </div>
                      <div className="rounded-xl bg-amber-50 p-2.5 dark:bg-amber-950/40">
                        <p className="text-lg font-extrabold text-amber-700">
                          {m.roleBreakdown.kasir}
                        </p>
                        <p className="text-muted-foreground">Kasir</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Multi-Tenant Oversight Directory */}
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <Card>
                  <CardContent className="space-y-3 p-4">
                    <h2 className="flex items-center gap-2 text-sm font-extrabold">
                      <Building2 className="h-4 w-4 text-[#0B6B4F]" />
                      Direktori Gerai Terdaftar ({m.businessesDirectory.length})
                    </h2>
                    <div className="space-y-2 text-xs">
                      {m.businessesDirectory.map((b) => (
                        <div
                          key={b.id}
                          className="flex items-center justify-between gap-2 rounded-xl border border-border/70 bg-muted/30 p-3"
                        >
                          <div className="min-w-0">
                            <p className="truncate font-bold text-foreground">{b.name}</p>
                            <p className="text-muted-foreground">
                              {b.city} • {b.productCount} menu • {b.txCount} tx • {b.memberCount} tim
                            </p>
                          </div>
                          <Badge
                            variant={
                              b.plan === 'premium_plus'
                                ? 'success'
                                : b.plan === 'premium'
                                  ? 'info'
                                  : 'muted'
                            }
                            className="shrink-0 uppercase"
                          >
                            {b.plan.replace('_', '+')}
                          </Badge>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="space-y-3 p-4">
                    <h2 className="flex items-center gap-2 text-sm font-extrabold">
                      <Users className="h-4 w-4 text-[#0B6B4F]" />
                      Akun Pengguna Terdaftar ({m.usersDirectory.length})
                    </h2>
                    <div className="space-y-2 text-xs">
                      {m.usersDirectory.map((u) => (
                        <div
                          key={u.id}
                          className="flex items-center justify-between gap-2 rounded-xl border border-border/70 bg-muted/30 p-3"
                        >
                          <div className="min-w-0">
                            <p className="truncate font-bold text-foreground">{u.fullName}</p>
                            <p className="truncate text-muted-foreground">{u.email}</p>
                          </div>
                          <Badge variant={u.role === 'platform_admin' ? 'success' : 'muted'}>
                            {u.role === 'platform_admin' ? 'PLATFORM ADMIN' : 'USER'}
                          </Badge>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </div>

              <Card>
                <CardContent className="space-y-2 p-4">
                  <h2 className="text-sm font-extrabold">Log Audit Keamanan Terbaru</h2>
                  {m.recentAuditLogs.map((log) => (
                    <div
                      key={log.id}
                      className="rounded-xl border border-border/70 bg-muted/30 p-2.5 text-xs"
                    >
                      <div className="flex justify-between font-bold">
                        <span>{log.action}</span>
                        <span className="text-[10px] text-muted-foreground">
                          {new Date(log.createdAt).toLocaleString('id-ID')}
                        </span>
                      </div>
                      <p className="mt-0.5 text-muted-foreground">{log.details}</p>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </>
          ) : null}
        </div>
      )}
    </AppShell>
  );
}
