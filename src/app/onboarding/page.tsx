'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { Check, Coffee, FileSpreadsheet, PenSquare, Sparkles, Store } from 'lucide-react';
import { useApp } from '@/components/providers/app-provider';
import { Button } from '@/components/ui/button';
import { Card, CardContent, Input } from '@/components/ui/primitives';
import type { BusinessType } from '@/types/domain';

const BUSINESS_TYPES: Array<{ id: BusinessType; label: string; desc: string }> = [
  { id: 'kopi', label: 'Kedai Kopi / Coffee Shop', desc: 'Minuman kopi, non-kopi, & snack' },
  { id: 'warung', label: 'Warung Makan / Warteg', desc: 'Lauk harian, nasi kotak, & minuman' },
  { id: 'kafe', label: 'Kafe & Resto Kecil', desc: 'Menu makanan berat & nongkrong' },
  { id: 'bakery', label: 'Bakery / Kue & Roti', desc: 'Roti, kue basah, & pre-order' },
  { id: 'lainnya', label: 'Kuliner Lainnya', desc: 'Camilan, minuman kekinian, dll.' },
];

export default function OnboardingPage() {
  const router = useRouter();
  const { user, isLoadingSession, refreshSession, setActiveBusinessId, showToast } = useApp();

  const [step, setStep] = React.useState<1 | 2 | 3>(1);
  const [name, setName] = React.useState('');
  const [type, setType] = React.useState<BusinessType>('kopi');
  const [city, setCity] = React.useState('Bandung');
  const [openHour, setOpenHour] = React.useState('07:00');
  const [closeHour, setCloseHour] = React.useState('21:00');
  const [dataChoice, setDataChoice] = React.useState<'demo' | 'csv' | 'manual'>('demo');
  const [submitting, setSubmitting] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState('');

  React.useEffect(() => {
    if (!isLoadingSession && !user) {
      router.replace('/auth?mode=register');
    }
  }, [isLoadingSession, user, router]);

  async function handleFinish() {
    setErrorMsg('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/businesses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          type,
          city: city.trim(),
          openHour,
          closeHour,
          seedDemoData: dataChoice === 'demo',
        }),
      });
      const data = (await res.json()) as { business?: { id: string }; error?: string };
      if (!res.ok || !data.business) {
        setErrorMsg(data.error ?? 'Gagal menyimpan profil usaha.');
        return;
      }

      await refreshSession();
      setActiveBusinessId(data.business.id);
      showToast('Usaha Anda siap! Selamat datang di UMKM Growth AI.', 'success');

      if (dataChoice === 'csv') {
        router.push('/input?tab=csv');
      } else if (dataChoice === 'manual') {
        router.push('/input');
      } else {
        router.push('/ringkasan');
      }
    } catch {
      setErrorMsg('Gagal terhubung ke server.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-background px-4 py-6">
      <div className="mx-auto max-w-md space-y-5">
        {/* Progress bar */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs font-bold text-[#0B6B4F]">
            <span>Penyiapan Usaha</span>
            <span>Langkah {step} dari 3</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-[#0B6B4F] transition-all duration-300"
              style={{ width: `${(step / 3) * 100}%` }}
            />
          </div>
        </div>

        {step === 1 && (
          <Card>
            <CardContent className="space-y-4 p-5">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-50 text-[#0B6B4F]">
                  <Store className="h-5 w-5" />
                </div>
                <div>
                  <h1 className="text-lg font-extrabold">Profil Usaha Anda</h1>
                  <p className="text-xs text-muted-foreground">
                    Agar saran AI cocok dengan jenis kuliner Anda.
                  </p>
                </div>
              </div>

              <div>
                <label htmlFor="bizName" className="mb-1.5 block text-sm font-semibold">
                  Nama Usaha / Gerai
                </label>
                <Input
                  id="bizName"
                  placeholder="Contoh: Warung Mbak Yanti / Kopi Senja"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <p className="text-sm font-semibold">Jenis Usaha</p>
                {BUSINESS_TYPES.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setType(item.id)}
                    className={`flex w-full items-center justify-between rounded-2xl border p-3.5 text-left transition-colors ${
                      type === item.id
                        ? 'border-[#0B6B4F] bg-emerald-50/70 dark:bg-emerald-950/50'
                        : 'border-border hover:bg-muted'
                    }`}
                  >
                    <div>
                      <p className="text-sm font-bold">{item.label}</p>
                      <p className="text-xs text-muted-foreground">{item.desc}</p>
                    </div>
                    {type === item.id && <Check className="h-5 w-5 text-[#0B6B4F]" />}
                  </button>
                ))}
              </div>

              <Button
                type="button"
                size="lg"
                className="w-full"
                disabled={name.trim().length < 2}
                onClick={() => setStep(2)}
              >
                Lanjut →
              </Button>
            </CardContent>
          </Card>
        )}

        {step === 2 && (
          <Card>
            <CardContent className="space-y-4 p-5">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-50 text-[#0B6B4F]">
                  <Coffee className="h-5 w-5" />
                </div>
                <div>
                  <h1 className="text-lg font-extrabold">Lokasi & Jam Operasional</h1>
                  <p className="text-xs text-muted-foreground">
                    Membantu AI mendeteksi jam ramai & jam sepi gerai.
                  </p>
                </div>
              </div>

              <div>
                <label htmlFor="bizCity" className="mb-1.5 block text-sm font-semibold">
                  Kota / Kabupaten
                </label>
                <Input
                  id="bizCity"
                  placeholder="Contoh: Bandung, Surabaya, Jakarta"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="openHour" className="mb-1.5 block text-sm font-semibold">
                    Jam Buka
                  </label>
                  <Input
                    id="openHour"
                    type="time"
                    value={openHour}
                    onChange={(e) => setOpenHour(e.target.value)}
                  />
                </div>
                <div>
                  <label htmlFor="closeHour" className="mb-1.5 block text-sm font-semibold">
                    Jam Tutup
                  </label>
                  <Input
                    id="closeHour"
                    type="time"
                    value={closeHour}
                    onChange={(e) => setCloseHour(e.target.value)}
                  />
                </div>
              </div>

              <div className="flex gap-2.5 pt-2">
                <Button type="button" variant="outline" onClick={() => setStep(1)}>
                  ← Kembali
                </Button>
                <Button
                  type="button"
                  size="lg"
                  className="flex-1"
                  disabled={city.trim().length < 2}
                  onClick={() => setStep(3)}
                >
                  Lanjut →
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {step === 3 && (
          <Card>
            <CardContent className="space-y-4 p-5">
              <div>
                <h1 className="text-lg font-extrabold">Pilih Cara Mulai Mengisi Data</h1>
                <p className="text-xs text-muted-foreground">
                  Anda bisa langsung melihat dashboard terisi dengan data contoh, atau unggah file
                  penjualan Anda sendiri.
                </p>
              </div>

              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={() => setDataChoice('demo')}
                  className={`flex w-full items-start gap-3 rounded-2xl border p-4 text-left ${
                    dataChoice === 'demo'
                      ? 'border-[#0B6B4F] bg-emerald-50/70 dark:bg-emerald-950/40'
                      : 'border-border hover:bg-muted'
                  }`}
                >
                  <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-[#0B6B4F]" />
                  <div>
                    <p className="text-sm font-bold">Coba dengan data contoh (Disarankan)</p>
                    <p className="text-xs text-muted-foreground">
                      Langsung muat 15 menu & 60 hari transaksi realistis agar dashboard langsung
                      hidup.
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setDataChoice('csv')}
                  className={`flex w-full items-start gap-3 rounded-2xl border p-4 text-left ${
                    dataChoice === 'csv'
                      ? 'border-[#0B6B4F] bg-emerald-50/70 dark:bg-emerald-950/40'
                      : 'border-border hover:bg-muted'
                  }`}
                >
                  <FileSpreadsheet className="mt-0.5 h-5 w-5 shrink-0 text-[#0B6B4F]" />
                  <div>
                    <p className="text-sm font-bold">Impor file CSV / Excel</p>
                    <p className="text-xs text-muted-foreground">
                      Unggah ekspor dari kasir atau catatan Excel Anda.
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setDataChoice('manual')}
                  className={`flex w-full items-start gap-3 rounded-2xl border p-4 text-left ${
                    dataChoice === 'manual'
                      ? 'border-[#0B6B4F] bg-emerald-50/70 dark:bg-emerald-950/40'
                      : 'border-border hover:bg-muted'
                  }`}
                >
                  <PenSquare className="mt-0.5 h-5 w-5 shrink-0 text-[#0B6B4F]" />
                  <div>
                    <p className="text-sm font-bold">Input manual dari nol</p>
                    <p className="text-xs text-muted-foreground">
                      Catat transaksi harian atau ringkasan tutup hari secara bertahap.
                    </p>
                  </div>
                </button>
              </div>

              {errorMsg && (
                <div className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-800">
                  {errorMsg}
                </div>
              )}

              <div className="flex gap-2.5 pt-2">
                <Button type="button" variant="outline" onClick={() => setStep(2)}>
                  ← Kembali
                </Button>
                <Button
                  type="button"
                  size="lg"
                  className="flex-1"
                  disabled={submitting}
                  onClick={handleFinish}
                >
                  {submitting ? 'Menyiapkan...' : 'Buka Dashboard'}
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
