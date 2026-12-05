'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Check,
  CreditCard,
  Download,
  LogOut,
  Moon,
  Plug,
  Shield,
  ShieldCheck,
  Sun,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import { AppShell } from '@/components/layout/app-shell';
import { useApp } from '@/components/providers/app-provider';
import { Button } from '@/components/ui/button';
import { Badge, Card, CardContent, Input } from '@/components/ui/primitives';
import { BottomSheet } from '@/components/ui/feedback';
import { PLAN_CATALOG } from '@/lib/security/plans';
import type { BusinessMember, PlanTier } from '@/types/domain';

type ProfilTab = 'profil' | 'paket' | 'integrasi';

const POS_CONNECTORS = [
  {
    id: 'majoo',
    name: 'Majoo POS',
    desc: 'Sinkronisasi transaksi harian & stok bahan baku otomatis.',
    status: 'Segera hadir',
  },
  {
    id: 'bukuwarung',
    name: 'BukuWarung',
    desc: 'Tarik catatan kas masuk & pengeluaran warung secara berkala.',
    status: 'Segera hadir',
  },
  {
    id: 'qris_statement',
    name: 'Impor Mutasi QRIS (CSV)',
    desc: 'Unggah mutasi QRIS bank/e-wallet Anda langsung lewat fitur Impor CSV.',
    status: 'Tersedia',
  },
];

function ProfilInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialTab = (searchParams.get('tab') as ProfilTab) || 'profil';
  const [tab, setTab] = React.useState<ProfilTab>(
    ['profil', 'paket', 'integrasi'].includes(initialTab) ? initialTab : 'profil'
  );

  const {
    user,
    activeBusiness,
    activeRole,
    roleCaps,
    refreshSession,
    darkMode,
    toggleDarkMode,
    showToast,
  } = useApp();
  const queryClient = useQueryClient();

  React.useEffect(() => {
    if (activeRole === 'kasir' && tab !== 'profil') {
      setTab('profil');
    } else if (!roleCaps.canManageBilling && tab === 'paket') {
      setTab('profil');
    }
  }, [activeRole, roleCaps.canManageBilling, tab]);

  const [bizName, setBizName] = React.useState(activeBusiness?.name ?? '');
  const [bizCity, setBizCity] = React.useState(activeBusiness?.city ?? '');
  const [openHour, setOpenHour] = React.useState(activeBusiness?.openHour ?? '07:00');
  const [closeHour, setCloseHour] = React.useState(activeBusiness?.closeHour ?? '21:00');
  const [isOpen, setIsOpen] = React.useState(activeBusiness?.isOpen ?? true);

  React.useEffect(() => {
    if (activeBusiness) {
      setBizName(activeBusiness.name);
      setBizCity(activeBusiness.city);
      setOpenHour(activeBusiness.openHour);
      setCloseHour(activeBusiness.closeHour);
      setIsOpen(activeBusiness.isOpen);
    }
  }, [activeBusiness]);

  const [inviteName, setInviteName] = React.useState('');
  const [inviteEmail, setInviteEmail] = React.useState('');
  const [inviteRole, setInviteRole] = React.useState<'kasir' | 'admin'>('kasir');

  const [checkoutPlan, setCheckoutPlan] = React.useState<PlanTier | null>(null);
  const [paymentChannel, setPaymentChannel] = React.useState<'qris_mock' | 'va_bca_mock' | 'gopay_mock'>('qris_mock');

  const membersQuery = useQuery({
    queryKey: ['members', activeBusiness?.id],
    enabled: Boolean(activeBusiness?.id) && roleCaps.canManageTeam,
    queryFn: async () => {
      const res = await fetch(`/api/members?businessId=${activeBusiness!.id}`);
      if (!res.ok) return { members: [] as BusinessMember[] };
      return (await res.json()) as { members: BusinessMember[] };
    },
  });

  const updateBizMutation = useMutation({
    mutationFn: async () => {
      const payload = roleCaps.canEditStoreIdentity
        ? {
            businessId: activeBusiness!.id,
            name: bizName,
            city: bizCity,
            openHour,
            closeHour,
            isOpen,
          }
        : {
            businessId: activeBusiness!.id,
            openHour,
            closeHour,
            isOpen,
          };

      const res = await fetch('/api/businesses', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error ?? 'Gagal menyimpan profil usaha');
      return data;
    },
    onSuccess: async () => {
      await refreshSession();
      showToast('Profil usaha diperbarui!', 'success');
    },
    onError: (err: Error) => showToast(err.message, 'error'),
  });

  const inviteMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch('/api/members', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          businessId: activeBusiness!.id,
          name: inviteName,
          email: inviteEmail,
          role: inviteRole,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error ?? 'Gagal menambah anggota');
      return data;
    },
    onSuccess: () => {
      setInviteName('');
      setInviteEmail('');
      queryClient.invalidateQueries({ queryKey: ['members', activeBusiness?.id] });
      showToast('Anggota tim berhasil ditambahkan!', 'success');
    },
    onError: (err: Error) => showToast(err.message, 'error'),
  });

  const planMutation = useMutation({
    mutationFn: async (targetPlan: PlanTier) => {
      const res = await fetch('/api/plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          businessId: activeBusiness!.id,
          targetPlan,
          paymentChannel,
        }),
      });
      const data = (await res.json()) as { error?: string; invoice?: { invoiceId: string } };
      if (!res.ok) throw new Error(data.error ?? 'Gagal mengubah paket');
      return data;
    },
    onSuccess: async (data) => {
      setCheckoutPlan(null);
      await refreshSession();
      queryClient.invalidateQueries();
      showToast(
        `Paket aktif! Referensi pembayaran: ${data.invoice?.invoiceId ?? 'OK'}`,
        'success'
      );
    },
    onError: (err: Error) => showToast(err.message, 'error'),
  });

  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    await refreshSession();
    router.replace('/auth');
  }

  async function handleDeleteAccount() {
    if (!window.confirm('Yakin ingin menghapus akun & seluruh data usaha Anda secara permanen?')) {
      return;
    }
    const res = await fetch('/api/account/delete', { method: 'DELETE' });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      showToast(data.error ?? 'Gagal menghapus akun', 'error');
      return;
    }
    await refreshSession();
    router.replace('/');
  }

  return (
    <AppShell>
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-extrabold">Profil & Paket Usaha</h1>
            <p className="text-xs text-muted-foreground">
              {user?.email} • Peran{' '}
              {activeRole === 'kasir'
                ? 'Kasir'
                : activeRole === 'admin'
                  ? 'Admin Gerai'
                  : 'Pemilik (Owner)'}
              {user?.role === 'platform_admin' ? ' • Admin Platform' : ''}
            </p>
          </div>
          <Button type="button" size="sm" variant="outline" onClick={toggleDarkMode}>
            {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            {darkMode ? 'Terang' : 'Gelap'}
          </Button>
        </div>

        {/* Role Capability Banner */}
        <Card className="border-emerald-200 bg-emerald-50/50 dark:border-emerald-900 dark:bg-emerald-950/30">
          <CardContent className="flex items-start justify-between gap-3 p-3.5 text-xs">
            <div>
              <p className="font-bold text-foreground">{roleCaps.label}</p>
              <p className="mt-0.5 text-muted-foreground">{roleCaps.summary}</p>
            </div>
            <Badge variant={roleCaps.badgeVariant} className="shrink-0">
              {roleCaps.shortLabel}
            </Badge>
          </CardContent>
        </Card>

        {roleCaps.canViewPlatformAdmin && (
          <Link href="/admin">
            <Card className="transition-colors hover:bg-muted/40">
              <CardContent className="flex items-center justify-between p-3.5 text-xs">
                <span className="flex items-center gap-2 font-bold text-[#0B6B4F]">
                  <Shield className="h-4 w-4" />
                  Buka Panel Admin Metrik Platform
                </span>
                <Badge variant="success">Admin</Badge>
              </CardContent>
            </Card>
          </Link>
        )}

        {/* Tabs (Hidden for Kasir; Paket tab reserved for Owner) */}
        {activeRole !== 'kasir' && (
          <div
            className={`grid gap-1 rounded-2xl bg-muted p-1 ${
              roleCaps.canManageBilling ? 'grid-cols-3' : 'grid-cols-2'
            }`}
          >
            {[
              { id: 'profil', label: 'Profil & Tim', allowed: true },
              { id: 'paket', label: 'Paket Harga', allowed: roleCaps.canManageBilling },
              { id: 'integrasi', label: 'Integrasi POS', allowed: true },
            ]
              .filter((item) => item.allowed)
              .map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id as ProfilTab)}
                  className={`min-h-[40px] rounded-xl text-xs font-bold ${
                    tab === item.id ? 'bg-card text-[#0B6B4F] shadow-sm' : 'text-muted-foreground'
                  }`}
                >
                  {item.label}
                </button>
              ))}
          </div>
        )}

        {tab === 'profil' && (
          <div className="space-y-4">
            {activeRole === 'kasir' && (
              <Card className="border-amber-200 bg-amber-50/40 dark:border-amber-900 dark:bg-amber-950/20">
                <CardContent className="space-y-2.5 p-4 text-xs">
                  <h2 className="text-sm font-extrabold text-foreground">
                    Hak Akses Peran Kasir
                  </h2>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <div className="rounded-xl bg-card p-3">
                      <p className="font-bold text-[#0B6B4F]">Tersedia untuk Shift Anda</p>
                      <ul className="mt-1 space-y-1 text-muted-foreground">
                        <li>• Input transaksi kasir &amp; tutup hari (mode offline siap)</li>
                        <li>• Rekonsiliasi laci shift QRIS vs Tunai</li>
                        <li>• Panduan promo counter &amp; Tanya AI jam ramai</li>
                      </ul>
                    </div>
                    <div className="rounded-xl bg-card p-3">
                      <p className="font-bold text-amber-800 dark:text-amber-300">
                        Dibatasi untuk Keamanan Keuangan
                      </p>
                      <ul className="mt-1 space-y-1 text-muted-foreground">
                        <li>• Biaya HPP, margin keuntungan, &amp; ROAS iklan</li>
                        <li>• Pengaturan profil gerai, tim, &amp; paket langganan</li>
                        <li>• Ekspor atau penghapusan data usaha</li>
                      </ul>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {activeRole !== 'kasir' && (
              <Card>
                <CardContent className="space-y-3 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-sm font-extrabold">
                      {roleCaps.canEditStoreIdentity
                        ? 'Identitas & Operasional Gerai'
                        : 'Jadwal & Status Operasional Gerai'}
                    </h2>
                    {!roleCaps.canEditStoreIdentity && (
                      <Badge variant="info">Nama &amp; Kota: Khusus Owner</Badge>
                    )}
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-semibold">Nama Gerai</label>
                      <Input
                        value={bizName}
                        onChange={(e) => setBizName(e.target.value)}
                        disabled={!roleCaps.canEditStoreIdentity}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold">Kota</label>
                      <Input
                        value={bizCity}
                        onChange={(e) => setBizCity(e.target.value)}
                        disabled={!roleCaps.canEditStoreIdentity}
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="mb-1 block text-xs font-semibold">Jam Buka</label>
                      <Input
                        type="time"
                        value={openHour}
                        onChange={(e) => setOpenHour(e.target.value)}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold">Jam Tutup</label>
                      <Input
                        type="time"
                        value={closeHour}
                        onChange={(e) => setCloseHour(e.target.value)}
                      />
                    </div>
                  </div>
                  <label className="flex items-center justify-between rounded-xl border border-border p-3 text-xs font-semibold">
                    <span>Status Operasional Gerai (Toko Buka)</span>
                    <input
                      type="checkbox"
                      checked={isOpen}
                      onChange={(e) => setIsOpen(e.target.checked)}
                      className="h-5 w-5 accent-[#0B6B4F]"
                    />
                  </label>
                  <Button
                    type="button"
                    className="w-full"
                    disabled={updateBizMutation.isPending}
                    onClick={() => updateBizMutation.mutate()}
                  >
                    {roleCaps.canEditStoreIdentity
                      ? 'Simpan Profil Usaha'
                      : 'Simpan Jadwal Operasional'}
                  </Button>
                </CardContent>
              </Card>
            )}

            {/* Team members (Owner & Admin Gerai only) */}
            {roleCaps.canManageTeam && (
              <Card>
                <CardContent className="space-y-3 p-4">
                  <h2 className="flex items-center gap-2 text-sm font-extrabold">
                    <Users className="h-4 w-4 text-[#0B6B4F]" />
                    Tim & Kasir
                  </h2>
                  <div className="space-y-2">
                    {(membersQuery.data?.members ?? []).map((m) => (
                      <div
                        key={m.id}
                        className="flex items-center justify-between rounded-xl bg-muted/50 px-3 py-2 text-xs"
                      >
                        <div>
                          <p className="font-bold">{m.name}</p>
                          <p className="text-muted-foreground">{m.email}</p>
                        </div>
                        <Badge variant="default" className="uppercase">
                          {m.role}
                        </Badge>
                      </div>
                    ))}
                  </div>

                  <div className="space-y-2 border-t border-border pt-3">
                    <p className="text-xs font-bold">Tambah Anggota (Paket Premium+)</p>
                    <div className="grid grid-cols-2 gap-2">
                      <Input
                        placeholder="Nama kasir"
                        value={inviteName}
                        onChange={(e) => setInviteName(e.target.value)}
                      />
                      <Input
                        placeholder="Email kasir"
                        value={inviteEmail}
                        onChange={(e) => setInviteEmail(e.target.value)}
                      />
                    </div>
                    <div className="flex gap-2">
                      <select
                        value={inviteRole}
                        onChange={(e) => setInviteRole(e.target.value as 'kasir' | 'admin')}
                        className="min-h-[42px] rounded-xl border border-input bg-background px-3 text-xs font-semibold"
                      >
                        <option value="kasir">Kasir</option>
                        {activeRole === 'owner' && <option value="admin">Admin Gerai</option>}
                      </select>
                      <Button
                        type="button"
                        variant="secondary"
                        className="flex-1"
                        disabled={!inviteName || !inviteEmail || inviteMutation.isPending}
                        onClick={() => inviteMutation.mutate()}
                      >
                        <UserPlus className="h-4 w-4" />
                        Tambah
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* UU PDP Privacy & Account actions (Export/Delete strictly Owner-only) */}
            <Card>
              <CardContent className="space-y-3 p-4">
                <h2 className="flex items-center gap-2 text-sm font-extrabold">
                  <ShieldCheck className="h-4 w-4 text-[#0B6B4F]" />
                  {roleCaps.canExportDeleteBusiness
                    ? 'Privasi & Keamanan Data (UU PDP)'
                    : 'Keamanan Sesi Akun'}
                </h2>
                <div className="flex flex-col gap-2">
                  {roleCaps.canExportDeleteBusiness && (
                    <a href="/api/account/export" className="w-full">
                      <Button type="button" variant="outline" className="w-full justify-start">
                        <Download className="h-4 w-4" />
                        Ekspor Semua Data Usaha (JSON)
                      </Button>
                    </a>
                  )}
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleLogout}
                    className="w-full justify-start"
                  >
                    <LogOut className="h-4 w-4" />
                    Keluar dari Akun
                  </Button>
                  {roleCaps.canExportDeleteBusiness && (
                    <Button
                      type="button"
                      variant="destructive"
                      onClick={handleDeleteAccount}
                      className="w-full justify-start"
                    >
                      <Trash2 className="h-4 w-4" />
                      Hapus Akun &amp; Data Permanen
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {tab === 'paket' && (
          <div className="space-y-3">
            {(['free', 'premium', 'premium_plus'] as PlanTier[]).map((tierId) => {
              const plan = PLAN_CATALOG[tierId];
              const isCurrent = activeBusiness?.plan === tierId;
              return (
                <Card
                  key={tierId}
                  className={isCurrent ? 'border-2 border-[#0B6B4F]' : ''}
                >
                  <CardContent className="space-y-3 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h2 className="text-base font-extrabold">{plan.name}</h2>
                        <p className="text-xs text-muted-foreground">{plan.tagline}</p>
                      </div>
                      <Badge variant={isCurrent ? 'success' : 'muted'}>
                        {isCurrent ? 'Paket Aktif' : plan.priceLabel}
                      </Badge>
                    </div>
                    <p className="text-xl font-extrabold text-[#0B6B4F] dark:text-emerald-300">
                      {plan.priceLabel}
                    </p>
                    <ul className="space-y-1.5 text-xs text-muted-foreground">
                      {plan.bullets.map((b, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                          <span>{b}</span>
                        </li>
                      ))}
                    </ul>
                    {!isCurrent && (
                      <Button
                        type="button"
                        className="w-full"
                        onClick={() => {
                          if (tierId === 'free') {
                            planMutation.mutate('free');
                          } else {
                            setCheckoutPlan(tierId);
                          }
                        }}
                      >
                        {tierId === 'free' ? 'Pindah ke Free' : `Pilih ${plan.name}`}
                      </Button>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}

        {tab === 'integrasi' && (
          <div className="space-y-3">
            {POS_CONNECTORS.map((item) => (
              <Card key={item.id}>
                <CardContent className="flex items-center justify-between gap-3 p-4">
                  <div className="flex items-start gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-[#0B6B4F]">
                      <Plug className="h-5 w-5" />
                    </span>
                    <div>
                      <p className="text-sm font-bold">{item.name}</p>
                      <p className="text-xs text-muted-foreground">{item.desc}</p>
                    </div>
                  </div>
                  {item.status === 'Tersedia' ? (
                    <Link href="/input?tab=csv">
                      <Button size="sm">Buka</Button>
                    </Link>
                  ) : (
                    <Badge variant="muted">{item.status}</Badge>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Mocked Checkout Bottom Sheet (Midtrans / Xendit ready) */}
      <BottomSheet
        open={Boolean(checkoutPlan)}
        onClose={() => setCheckoutPlan(null)}
        title={`Aktivasi ${checkoutPlan ? PLAN_CATALOG[checkoutPlan].name : ''}`}
        subtitle="Simulasi pembayaran (siap dihubungkan ke Midtrans / Xendit)"
      >
        <div className="space-y-4 text-sm">
          <div className="rounded-2xl bg-emerald-50/70 p-3.5 dark:bg-emerald-950/40">
            <p className="text-xs text-muted-foreground">Total Tagihan Bulanan</p>
            <p className="text-xl font-extrabold text-[#0B6B4F]">
              {checkoutPlan ? PLAN_CATALOG[checkoutPlan].priceLabel : ''}
            </p>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-bold uppercase text-muted-foreground">
              Metode Pembayaran
            </p>
            {[
              { id: 'qris_mock', label: 'QRIS Instan (Simulasi)' },
              { id: 'va_bca_mock', label: 'Virtual Account BCA (Simulasi)' },
              { id: 'gopay_mock', label: 'GoPay / E-Wallet (Simulasi)' },
            ].map((ch) => (
              <button
                key={ch.id}
                type="button"
                onClick={() => setPaymentChannel(ch.id as typeof paymentChannel)}
                className={`flex w-full items-center justify-between rounded-xl border p-3 text-xs font-bold ${
                  paymentChannel === ch.id
                    ? 'border-[#0B6B4F] bg-emerald-50/60'
                    : 'border-border'
                }`}
              >
                <span className="flex items-center gap-2">
                  <CreditCard className="h-4 w-4 text-[#0B6B4F]" />
                  {ch.label}
                </span>
                {paymentChannel === ch.id && <Check className="h-4 w-4 text-[#0B6B4F]" />}
              </button>
            ))}
          </div>

          <Button
            type="button"
            size="lg"
            className="w-full"
            disabled={planMutation.isPending || !checkoutPlan}
            onClick={() => checkoutPlan && planMutation.mutate(checkoutPlan)}
          >
            {planMutation.isPending ? 'Memproses...' : 'Bayar & Aktifkan Sekarang'}
          </Button>
        </div>
      </BottomSheet>
    </AppShell>
  );
}

export default function ProfilPage() {
  return (
    <React.Suspense fallback={<div className="p-6 text-sm">Memuat profil...</div>}>
      <ProfilInner />
    </React.Suspense>
  );
}
