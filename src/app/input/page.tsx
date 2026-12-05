'use client';

import * as React from 'react';
import { useSearchParams } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Papa from 'papaparse';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Minus,
  Plus,
  Search,
  Upload,
} from 'lucide-react';
import { AppShell } from '@/components/layout/app-shell';
import { useApp } from '@/components/providers/app-provider';
import { Button } from '@/components/ui/button';
import { Badge, Card, CardContent, Input } from '@/components/ui/primitives';
import { GlossaryTerm } from '@/components/ui/feedback';
import { enqueueOfflineTransaction } from '@/lib/pwa/offline-queue';
import { calculateProductMarginPct } from '@/lib/analytics/engine';
import { formatIDR } from '@/lib/utils';
import type { AdPlatform, PaymentMethod, Product, SalesChannel } from '@/types/domain';

type InputTab = 'kasir' | 'eod' | 'hpp' | 'csv';

const PAYMENTS: Array<{ id: PaymentMethod; label: string }> = [
  { id: 'qris', label: 'QRIS' },
  { id: 'tunai', label: 'Tunai' },
  { id: 'ewallet', label: 'E-Wallet' },
  { id: 'transfer', label: 'Transfer' },
];

const CHANNELS: Array<{ id: SalesChannel; label: string }> = [
  { id: 'dine_in', label: 'Dine-in' },
  { id: 'takeaway', label: 'Takeaway' },
  { id: 'gofood', label: 'GoFood' },
  { id: 'grabfood', label: 'GrabFood' },
  { id: 'shopeefood', label: 'ShopeeFood' },
  { id: 'whatsapp', label: 'WhatsApp' },
];

function InputDataInner() {
  const searchParams = useSearchParams();
  const initialTab = (searchParams.get('tab') as InputTab) || 'kasir';
  const [activeTab, setActiveTab] = React.useState<InputTab>(
    ['kasir', 'eod', 'hpp', 'csv'].includes(initialTab) ? initialTab : 'kasir'
  );

  const { activeBusiness, activeRole, roleCaps, isOffline, refreshQueueCount, showToast } = useApp();
  const queryClient = useQueryClient();

  React.useEffect(() => {
    if (activeRole === 'kasir' && (activeTab === 'hpp' || activeTab === 'csv')) {
      setActiveTab('kasir');
    }
  }, [activeRole, activeTab]);

  const productsQuery = useQuery({
    queryKey: ['products', activeBusiness?.id],
    enabled: Boolean(activeBusiness?.id),
    queryFn: async () => {
      const res = await fetch(`/api/products?businessId=${activeBusiness!.id}`);
      if (!res.ok) throw new Error('Gagal memuat daftar menu');
      return (await res.json()) as { products: Product[] };
    },
  });

  const products = React.useMemo(() => productsQuery.data?.products ?? [], [productsQuery.data]);

  // --- Tab 1: Kasir ---
  const [searchMenu, setSearchMenu] = React.useState('');
  const [selectedProdId, setSelectedProdId] = React.useState('');
  const [qty, setQty] = React.useState(1);
  const [paymentMethod, setPaymentMethod] = React.useState<PaymentMethod>('qris');
  const [channel, setChannel] = React.useState<SalesChannel>('dine_in');
  const [txDate, setTxDate] = React.useState(() => new Date().toISOString().slice(0, 16));

  React.useEffect(() => {
    if (!selectedProdId && products[0]) {
      setSelectedProdId(products[0].id);
    }
  }, [products, selectedProdId]);

  const filteredProducts = products.filter((p) =>
    p.name.toLowerCase().includes(searchMenu.toLowerCase())
  );
  const selectedProduct = products.find((p) => p.id === selectedProdId) ?? products[0];

  const txMutation = useMutation({
    mutationFn: async () => {
      if (!activeBusiness || !selectedProduct) throw new Error('Pilih produk terlebih dahulu');
      const payload = {
        businessId: activeBusiness.id,
        occurredAt: new Date(txDate).toISOString(),
        channel,
        paymentMethod,
        items: [{ productId: selectedProduct.id, qty, unitPrice: selectedProduct.price }],
      };

      if (isOffline) {
        enqueueOfflineTransaction(activeBusiness.id, payload);
        refreshQueueCount();
        return { offlineQueued: true };
      }

      const res = await fetch('/api/transactions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error ?? 'Gagal menyimpan transaksi');
      return { offlineQueued: false };
    },
    onSuccess: (res) => {
      if (res.offlineQueued) {
        showToast('Tersimpan di antrean offline. Akan dikirim saat terhubung.', 'info');
      } else {
        queryClient.invalidateQueries({ queryKey: ['analytics', activeBusiness?.id] });
        queryClient.invalidateQueries({ queryKey: ['recommendations', activeBusiness?.id] });
        showToast('Transaksi berhasil dicatat!', 'success');
      }
      setQty(1);
    },
    onError: (err: Error) => showToast(err.message, 'error'),
  });

  // --- Tab 2: EOD Summary ---
  const [eodDate, setEodDate] = React.useState(() => new Date().toISOString().slice(0, 10));
  const [eodRevenue, setEodRevenue] = React.useState('850000');
  const [eodOrders, setEodOrders] = React.useState('32');
  const [eodTopProductId, setEodTopProductId] = React.useState('');

  React.useEffect(() => {
    if (!eodTopProductId && products[0]) setEodTopProductId(products[0].id);
  }, [products, eodTopProductId]);

  const eodMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch('/api/transactions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'eod_summary',
          businessId: activeBusiness!.id,
          date: eodDate,
          totalRevenue: Number(eodRevenue),
          orderCount: Number(eodOrders),
          channel,
          paymentMethod,
          topProductId: eodTopProductId || products[0]?.id,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error ?? 'Gagal menyimpan ringkasan harian');
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['analytics', activeBusiness?.id] });
      showToast('Ringkasan tutup hari berhasil disimpan!', 'success');
    },
    onError: (err: Error) => showToast(err.message, 'error'),
  });

  // --- Tab 3: HPP & Ad Spend ---
  const [newMenuName, setNewMenuName] = React.useState('');
  const [newMenuCategory] = React.useState('Kopi Signature');
  const [newMenuPrice, setNewMenuPrice] = React.useState('22000');
  const [newMenuHpp, setNewMenuHpp] = React.useState('8500');

  const [adPlatform, setAdPlatform] = React.useState<AdPlatform>('instagram');
  const [adAmount, setAdAmount] = React.useState('200000');
  const [adRevenue, setAdRevenue] = React.useState('780000');
  const [adCustomers, setAdCustomers] = React.useState('28');
  const [editingHppMap, setEditingHppMap] = React.useState<Record<string, { price: string; hpp: string }>>({});

  const updateProductMutation = useMutation({
    mutationFn: async (vars: { productId: string; price: number; hpp: number }) => {
      const res = await fetch('/api/products', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          businessId: activeBusiness!.id,
          productId: vars.productId,
          price: vars.price,
          hpp: vars.hpp,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error ?? 'Gagal memperbarui harga/HPP');
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products', activeBusiness?.id] });
      queryClient.invalidateQueries({ queryKey: ['analytics', activeBusiness?.id] });
      queryClient.invalidateQueries({ queryKey: ['recommendations', activeBusiness?.id] });
      showToast('Harga & HPP menu berhasil diperbarui!', 'success');
    },
    onError: (err: Error) => showToast(err.message, 'error'),
  });

  const addProductMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch('/api/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          businessId: activeBusiness!.id,
          name: newMenuName,
          category: newMenuCategory,
          price: Number(newMenuPrice),
          hpp: Number(newMenuHpp),
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error ?? 'Gagal menambah menu');
      return data;
    },
    onSuccess: () => {
      setNewMenuName('');
      queryClient.invalidateQueries({ queryKey: ['products', activeBusiness?.id] });
      queryClient.invalidateQueries({ queryKey: ['analytics', activeBusiness?.id] });
      showToast('Menu & HPP berhasil disimpan!', 'success');
    },
    onError: (err: Error) => showToast(err.message, 'error'),
  });

  const addAdMutation = useMutation({
    mutationFn: async () => {
      const today = new Date().toISOString().slice(0, 10);
      const res = await fetch('/api/ad-spends', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          businessId: activeBusiness!.id,
          platform: adPlatform,
          amount: Number(adAmount),
          attributedRevenue: Number(adRevenue),
          customersAcquired: Number(adCustomers),
          periodStart: today,
          periodEnd: today,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error ?? 'Gagal menyimpan biaya iklan');
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['analytics', activeBusiness?.id] });
      showToast('Data biaya iklan berhasil dicatat!', 'success');
    },
    onError: (err: Error) => showToast(err.message, 'error'),
  });

  // --- Tab 4: CSV / XLSX Import ---
  const [fileName, setFileName] = React.useState('');
  const [fileSizeBytes, setFileSizeBytes] = React.useState(0);
  const [rawHeaders, setRawHeaders] = React.useState<string[]>([]);
  const [rawRows, setRawRows] = React.useState<Array<Record<string, unknown>>>([]);
  const [colMap, setColMap] = React.useState({
    tanggal: 'tanggal',
    produk: 'produk',
    qty: 'qty',
    harga: 'harga',
    metode_bayar: 'metode_bayar',
    channel: 'channel',
  });
  const [importError, setImportError] = React.useState('');
  const [importReport, setImportReport] = React.useState<{
    importedCount: number;
    duplicateCount: number;
    errors: Array<{ row: number; message: string }>;
  } | null>(null);

  async function handleFileSelected(e: React.ChangeEvent<HTMLInputElement>) {
    setImportError('');
    setImportReport(null);
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      setImportError('Ukuran berkas melebihi batas maksimal 5MB.');
      return;
    }

    const lower = file.name.toLowerCase();
    if (!lower.endsWith('.csv') && !lower.endsWith('.xlsx')) {
      setImportError('Format berkas tidak didukung. Unggah .csv atau .xlsx.');
      return;
    }

    setFileName(file.name);
    setFileSizeBytes(file.size);

    try {
      if (lower.endsWith('.csv')) {
        const text = await file.text();
        const parsed = Papa.parse<Record<string, unknown>>(text, {
          header: true,
          skipEmptyLines: true,
        });
        const headers = parsed.meta.fields ?? [];
        setRawHeaders(headers);
        setRawRows(parsed.data);
        autoDetectColumns(headers);
      } else {
        const buffer = await file.arrayBuffer();
        const { default: ExcelJS } = await import('exceljs');
        const workbook = new ExcelJS.Workbook();
        await workbook.xlsx.load(buffer);
        const sheet = workbook.worksheets[0];
        if (!sheet) throw new Error('Lembar kerja Excel kosong.');
        const headers: string[] = [];
        const rows: Array<Record<string, unknown>> = [];
        sheet.eachRow((row, rowNumber) => {
          const vals = (row.values as unknown[]).slice(1);
          if (rowNumber === 1) {
            vals.forEach((v) => headers.push(String(v ?? '').trim()));
          } else {
            const obj: Record<string, unknown> = {};
            headers.forEach((h, idx) => {
              obj[h] = vals[idx] ?? '';
            });
            rows.push(obj);
          }
        });
        setRawHeaders(headers);
        setRawRows(rows);
        autoDetectColumns(headers);
      }
    } catch (err) {
      setImportError(`Gagal membaca berkas: ${(err as Error).message}`);
    }
  }

  function autoDetectColumns(headers: string[]) {
    const find = (candidates: string[]) =>
      headers.find((h) => candidates.some((c) => h.toLowerCase().includes(c))) ?? headers[0] ?? '';
    setColMap({
      tanggal: find(['tanggal', 'date', 'waktu']),
      produk: find(['produk', 'menu', 'item']),
      qty: find(['qty', 'jumlah']),
      harga: find(['harga', 'price', 'total']),
      metode_bayar: find(['metode', 'bayar', 'payment']),
      channel: find(['channel', 'kanal']),
    });
  }

  const importMutation = useMutation({
    mutationFn: async () => {
      const mappedRows = rawRows.map((r) => ({
        tanggal: r[colMap.tanggal],
        produk: r[colMap.produk],
        qty: r[colMap.qty],
        harga: r[colMap.harga],
        metode_bayar: r[colMap.metode_bayar] ?? 'qris',
        channel: r[colMap.channel] ?? 'dine_in',
      }));

      const res = await fetch('/api/import/csv', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          businessId: activeBusiness!.id,
          fileName,
          fileSizeBytes,
          rows: mappedRows,
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        importedCount?: number;
        duplicateCount?: number;
        errors?: Array<{ row: number; message: string }>;
      };
      if (!res.ok) {
        setImportReport({
          importedCount: 0,
          duplicateCount: data.duplicateCount ?? 0,
          errors: data.errors ?? [{ row: 0, message: data.error ?? 'Impor gagal' }],
        });
        throw new Error(data.error ?? 'Impor gagal');
      }
      return {
        importedCount: data.importedCount ?? 0,
        duplicateCount: data.duplicateCount ?? 0,
        errors: data.errors ?? [],
      };
    },
    onSuccess: (report) => {
      setImportReport(report);
      queryClient.invalidateQueries({ queryKey: ['analytics', activeBusiness?.id] });
      queryClient.invalidateQueries({ queryKey: ['products', activeBusiness?.id] });
      queryClient.invalidateQueries({ queryKey: ['recommendations', activeBusiness?.id] });
      showToast(`${report.importedCount} baris transaksi berhasil diimpor!`, 'success');
    },
    onError: (err: Error) => showToast(err.message, 'error'),
  });

  const liveNewMargin = calculateProductMarginPct(Number(newMenuPrice), Number(newMenuHpp));

  return (
    <AppShell>
      <div className="space-y-4">
        <div>
          <h1 className="text-xl font-extrabold text-foreground">
            {activeRole === 'kasir' ? 'Input Kasir & Tutup Hari' : 'Input Data Penjualan & HPP'}
          </h1>
          <p className="text-xs text-muted-foreground">
            {activeRole === 'kasir'
              ? 'Catat transaksi shift Anda cepat pakai satu tangan atau ringkasan tutup hari.'
              : 'Catat cepat pakai satu tangan, ringkasan tutup hari, atau impor dari kasir/Excel.'}
          </p>
        </div>

        {/* Segmented Tabs */}
        <div
          className={`grid gap-1 rounded-2xl bg-muted p-1 ${
            roleCaps.canManageProductsHpp ? 'grid-cols-4' : 'grid-cols-2'
          }`}
        >
          {[
            { id: 'kasir', label: 'Kasir', allowed: true },
            { id: 'eod', label: 'Tutup Hari', allowed: true },
            { id: 'hpp', label: 'HPP & Iklan', allowed: roleCaps.canManageProductsHpp },
            { id: 'csv', label: 'Impor CSV', allowed: roleCaps.canImportCsv },
          ]
            .filter((t) => t.allowed)
            .map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id as InputTab)}
              className={`min-h-[42px] rounded-xl px-1 text-xs font-bold transition-colors ${
                activeTab === t.id
                  ? 'bg-card text-[#0B6B4F] shadow-sm dark:text-emerald-300'
                  : 'text-muted-foreground'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {activeTab === 'kasir' && (
          <Card>
            <CardContent className="space-y-4 p-4">
              {products.length > 0 && (
                <div>
                  <span className="mb-1.5 block text-xs font-bold uppercase text-muted-foreground">
                    Menu Favorit Cepat (1-Ketuk)
                  </span>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {products.slice(0, 4).map((p) => {
                      const active = p.id === selectedProdId;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => setSelectedProdId(p.id)}
                          className={`rounded-xl border px-3 py-2 text-left text-xs transition-colors ${
                            active
                              ? 'border-[#0B6B4F] bg-emerald-50 text-[#0B6B4F] dark:bg-emerald-950/60 dark:text-emerald-300'
                              : 'border-border bg-muted/40 hover:bg-muted'
                          }`}
                        >
                          <p className="truncate font-bold">{p.name}</p>
                          <p className="text-[11px] opacity-80">{formatIDR(p.price)}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase text-muted-foreground">
                  Cari Menu
                </label>
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Ketik nama menu..."
                    value={searchMenu}
                    onChange={(e) => setSearchMenu(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="kasirProduct" className="mb-1.5 block text-xs font-bold uppercase text-muted-foreground">
                  Pilih Produk
                </label>
                <select
                  id="kasirProduct"
                  value={selectedProdId}
                  onChange={(e) => setSelectedProdId(e.target.value)}
                  className="min-h-[46px] w-full rounded-xl border border-input bg-background px-3 text-sm font-semibold"
                >
                  {filteredProducts.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} — {formatIDR(p.price)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <span className="mb-1.5 block text-xs font-bold uppercase text-muted-foreground">
                    Jumlah
                  </span>
                  <div className="flex items-center justify-between rounded-xl border border-input bg-background p-1">
                    <button
                      type="button"
                      aria-label="Kurangi jumlah"
                      onClick={() => setQty((q) => Math.max(1, q - 1))}
                      className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted"
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <span className="text-base font-extrabold">{qty}</span>
                    <button
                      type="button"
                      aria-label="Tambah jumlah"
                      onClick={() => setQty((q) => q + 1)}
                      className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50 text-[#0B6B4F]"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div>
                  <label htmlFor="txDate" className="mb-1.5 block text-xs font-bold uppercase text-muted-foreground">
                    Waktu
                  </label>
                  <Input
                    id="txDate"
                    type="datetime-local"
                    value={txDate}
                    onChange={(e) => setTxDate(e.target.value)}
                    className="text-xs"
                  />
                </div>
              </div>

              <div>
                <p className="mb-1.5 text-xs font-bold uppercase text-muted-foreground">
                  Metode Bayar
                </p>
                <div className="grid grid-cols-4 gap-1.5">
                  {PAYMENTS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setPaymentMethod(p.id)}
                      className={`min-h-[42px] rounded-xl border text-xs font-bold ${
                        paymentMethod === p.id
                          ? 'border-[#0B6B4F] bg-emerald-50 text-[#0B6B4F]'
                          : 'border-border bg-background text-muted-foreground'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="mb-1.5 text-xs font-bold uppercase text-muted-foreground">
                  Channel Penjualan
                </p>
                <div className="grid grid-cols-3 gap-1.5">
                  {CHANNELS.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setChannel(c.id)}
                      className={`min-h-[42px] rounded-xl border text-xs font-bold ${
                        channel === c.id
                          ? 'border-[#0B6B4F] bg-emerald-50 text-[#0B6B4F]'
                          : 'border-border bg-background text-muted-foreground'
                      }`}
                    >
                      {c.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between rounded-2xl bg-emerald-50/70 p-3.5 dark:bg-emerald-950/40">
                <span className="text-xs font-semibold text-muted-foreground">Total Transaksi</span>
                <span className="text-lg font-extrabold text-[#0B6B4F] dark:text-emerald-300">
                  {formatIDR((selectedProduct?.price ?? 0) * qty)}
                </span>
              </div>

              <Button
                type="button"
                size="lg"
                className="w-full"
                disabled={txMutation.isPending || !selectedProduct}
                onClick={() => txMutation.mutate()}
              >
                {txMutation.isPending ? 'Menyimpan...' : 'Simpan Transaksi'}
              </Button>
            </CardContent>
          </Card>
        )}

        {activeTab === 'eod' && (
          <Card>
            <CardContent className="space-y-4 p-4">
              <div>
                <h2 className="text-sm font-bold">Mode Ringkasan Tutup Hari</h2>
                <p className="text-xs text-muted-foreground">
                  Cocok jika Anda hanya ingin mencatat total penjualan harian tanpa input per struk.
                </p>
              </div>
              <div>
                <label htmlFor="eodDate" className="mb-1 block text-xs font-semibold">
                  Tanggal Penjualan
                </label>
                <Input
                  id="eodDate"
                  type="date"
                  value={eodDate}
                  onChange={(e) => setEodDate(e.target.value)}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="eodRev" className="mb-1 block text-xs font-semibold">
                    Total Omzet (Rp)
                  </label>
                  <Input
                    id="eodRev"
                    type="number"
                    value={eodRevenue}
                    onChange={(e) => setEodRevenue(e.target.value)}
                  />
                </div>
                <div>
                  <label htmlFor="eodOrders" className="mb-1 block text-xs font-semibold">
                    Jumlah Order
                  </label>
                  <Input
                    id="eodOrders"
                    type="number"
                    value={eodOrders}
                    onChange={(e) => setEodOrders(e.target.value)}
                  />
                </div>
              </div>
              <div>
                <label htmlFor="eodTopProd" className="mb-1 block text-xs font-semibold">
                  Menu Terlaris Hari Ini
                </label>
                <select
                  id="eodTopProd"
                  value={eodTopProductId}
                  onChange={(e) => setEodTopProductId(e.target.value)}
                  className="min-h-[44px] w-full rounded-xl border border-input bg-background px-3 text-sm"
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
              <Button
                type="button"
                size="lg"
                className="w-full"
                disabled={eodMutation.isPending}
                onClick={() => eodMutation.mutate()}
              >
                {eodMutation.isPending ? 'Menyimpan...' : 'Simpan Ringkasan Harian'}
              </Button>
            </CardContent>
          </Card>
        )}

        {activeTab === 'hpp' && roleCaps.canManageProductsHpp && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <Card>
                <CardContent className="space-y-3 p-4">
                  <h2 className="flex items-center gap-2 text-sm font-bold">
                    Tambah Menu &amp; Hitung <GlossaryTerm term="hpp" />
                  </h2>
                  <Input
                    placeholder="Nama menu (contoh: Es Kopi Susu)"
                    value={newMenuName}
                    onChange={(e) => setNewMenuName(e.target.value)}
                  />
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="mb-1 block text-xs font-semibold">Harga Jual (Rp)</label>
                      <Input
                        type="number"
                        value={newMenuPrice}
                        onChange={(e) => setNewMenuPrice(e.target.value)}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold">Modal / HPP (Rp)</label>
                      <Input
                        type="number"
                        value={newMenuHpp}
                        onChange={(e) => setNewMenuHpp(e.target.value)}
                      />
                    </div>
                  </div>
                  <div className="flex items-center justify-between rounded-xl bg-muted/60 px-3 py-2 text-xs">
                    <span>Perkiraan Margin Kotor:</span>
                    <Badge variant={liveNewMargin < 30 ? 'warning' : 'success'}>
                      {liveNewMargin}%
                    </Badge>
                  </div>
                  <Button
                    type="button"
                    className="w-full"
                    disabled={!newMenuName.trim() || addProductMutation.isPending}
                    onClick={() => addProductMutation.mutate()}
                  >
                    Simpan Menu &amp; HPP
                  </Button>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="space-y-3 p-4">
                  <h2 className="text-sm font-bold">Catat Biaya Iklan &amp; Promosi</h2>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="mb-1 block text-xs font-semibold">Platform</label>
                      <select
                        value={adPlatform}
                        onChange={(e) => setAdPlatform(e.target.value as AdPlatform)}
                        className="min-h-[44px] w-full rounded-xl border border-input bg-background px-3 text-sm"
                      >
                        <option value="instagram">Instagram Ads</option>
                        <option value="tiktok">TikTok Ads</option>
                        <option value="whatsapp">WhatsApp Broadcast</option>
                        <option value="google">Google Ads</option>
                        <option value="grab_ads">GrabFood Ads</option>
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold">Biaya Iklan (Rp)</label>
                      <Input
                        type="number"
                        value={adAmount}
                        onChange={(e) => setAdAmount(e.target.value)}
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="mb-1 block text-xs font-semibold">Omzet Terkait (Rp)</label>
                      <Input
                        type="number"
                        value={adRevenue}
                        onChange={(e) => setAdRevenue(e.target.value)}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold">Pelanggan Baru</label>
                      <Input
                        type="number"
                        value={adCustomers}
                        onChange={(e) => setAdCustomers(e.target.value)}
                      />
                    </div>
                  </div>
                  <Button
                    type="button"
                    variant="secondary"
                    className="w-full"
                    disabled={addAdMutation.isPending}
                    onClick={() => addAdMutation.mutate()}
                  >
                    Simpan Data Iklan
                  </Button>
                </CardContent>
              </Card>
            </div>

            {/* Inline HPP & Price Editor for Existing Catalog */}
            <Card>
              <CardContent className="space-y-3 p-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-extrabold">Kelola Harga &amp; HPP Menu Aktif</h2>
                  <Badge variant="muted">{products.length} Menu</Badge>
                </div>
                <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
                  {products.slice(0, 8).map((prod) => {
                    const draft = editingHppMap[prod.id] ?? {
                      price: String(prod.price),
                      hpp: String(prod.hpp),
                    };
                    const margin = calculateProductMarginPct(Number(draft.price), Number(draft.hpp));
                    return (
                      <div
                        key={prod.id}
                        className="space-y-2 rounded-2xl border border-border/80 bg-muted/30 p-3 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate font-bold text-foreground">{prod.name}</span>
                          <Badge variant={margin < 30 ? 'danger' : 'success'}>
                            Margin {margin}%
                          </Badge>
                        </div>
                        <div className="grid grid-cols-3 items-end gap-2">
                          <div>
                            <span className="mb-1 block text-[10px] text-muted-foreground">
                              Harga
                            </span>
                            <Input
                              type="number"
                              value={draft.price}
                              onChange={(e) =>
                                setEditingHppMap((m) => ({
                                  ...m,
                                  [prod.id]: { ...draft, price: e.target.value },
                                }))
                              }
                              className="min-h-[36px] px-2 text-xs"
                            />
                          </div>
                          <div>
                            <span className="mb-1 block text-[10px] text-muted-foreground">HPP</span>
                            <Input
                              type="number"
                              value={draft.hpp}
                              onChange={(e) =>
                                setEditingHppMap((m) => ({
                                  ...m,
                                  [prod.id]: { ...draft, hpp: e.target.value },
                                }))
                              }
                              className="min-h-[36px] px-2 text-xs"
                            />
                          </div>
                          <Button
                            type="button"
                            size="sm"
                            variant="secondary"
                            disabled={updateProductMutation.isPending}
                            onClick={() =>
                              updateProductMutation.mutate({
                                productId: prod.id,
                                price: Number(draft.price),
                                hpp: Number(draft.hpp),
                              })
                            }
                          >
                            Simpan
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {activeTab === 'csv' && (
          <Card>
            <CardContent className="space-y-4 p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="flex items-center gap-2 text-sm font-bold">
                    <FileSpreadsheet className="h-4 w-4 text-[#0B6B4F]" />
                    Impor Transaksi CSV / Excel
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Maksimal 5MB & 2.000 baris. Duplikat dan karakter berbahaya disaring otomatis.
                  </p>
                </div>
                <a
                  href="/api/import/template"
                  className="inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-xl border border-border px-2.5 text-xs font-bold text-[#0B6B4F] hover:bg-muted"
                >
                  <Download className="h-3.5 w-3.5" />
                  Template
                </a>
              </div>

              <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-emerald-300 bg-emerald-50/40 p-6 text-center hover:bg-emerald-50/80 dark:border-emerald-800 dark:bg-emerald-950/20">
                <Upload className="h-7 w-7 text-[#0B6B4F]" />
                <span className="mt-2 text-sm font-bold text-foreground">
                  {fileName || 'Pilih file .CSV atau .XLSX'}
                </span>
                <span className="mt-0.5 text-xs text-muted-foreground">
                  {rawRows.length > 0 ? `${rawRows.length} baris terbaca` : 'Ketuk untuk memilih berkas'}
                </span>
                <input
                  type="file"
                  accept=".csv,.xlsx"
                  onChange={handleFileSelected}
                  className="sr-only"
                />
              </label>

              {importError && (
                <div
                  role="alert"
                  className="flex items-center gap-2 rounded-xl bg-rose-50 p-3 text-xs font-semibold text-rose-800"
                >
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  <span>{importError}</span>
                </div>
              )}

              {rawHeaders.length > 0 && (
                <div className="space-y-3 rounded-2xl border border-border p-3.5">
                  <p className="text-xs font-bold uppercase text-muted-foreground">
                    Pemetaan Kolom
                  </p>
                  <div className="grid grid-cols-2 gap-2.5 text-xs">
                    {(['tanggal', 'produk', 'qty', 'harga'] as const).map((field) => (
                      <div key={field}>
                        <label className="mb-1 block font-semibold capitalize">{field}</label>
                        <select
                          value={colMap[field]}
                          onChange={(e) =>
                            setColMap((m) => ({ ...m, [field]: e.target.value }))
                          }
                          className="min-h-[38px] w-full rounded-lg border border-input bg-background px-2"
                        >
                          {rawHeaders.map((h) => (
                            <option key={h} value={h}>
                              {h}
                            </option>
                          ))}
                        </select>
                      </div>
                    ))}
                  </div>

                  <Button
                    type="button"
                    size="lg"
                    className="w-full"
                    disabled={importMutation.isPending}
                    onClick={() => importMutation.mutate()}
                  >
                    {importMutation.isPending
                      ? 'Memvalidasi & Mengimpor...'
                      : `Impor ${rawRows.length} Baris Sekarang`}
                  </Button>
                </div>
              )}

              {importReport && (
                <div className="space-y-2 rounded-2xl border border-border bg-muted/40 p-3.5 text-xs">
                  <div className="flex items-center gap-2 font-bold text-foreground">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    <span>
                      Berhasil: {importReport.importedCount} • Duplikat dilewati:{' '}
                      {importReport.duplicateCount} • Error: {importReport.errors.length}
                    </span>
                  </div>
                  {importReport.errors.slice(0, 5).map((err, i) => (
                    <p key={i} className="text-rose-700">
                      Baris {err.row}: {err.message}
                    </p>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </AppShell>
  );
}

export default function InputDataPage() {
  return (
    <React.Suspense fallback={<div className="p-6 text-sm">Memuat halaman input...</div>}>
      <InputDataInner />
    </React.Suspense>
  );
}
