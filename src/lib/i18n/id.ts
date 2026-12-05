export const idDictionary = {
  appName: 'UMKM Growth AI',
  tagline: 'Dari data transaksi menjadi keputusan bisnis.',
  nav: {
    ringkasan: 'Ringkasan',
    rekomendasi: 'Rekomendasi',
    analisis: 'Analisis',
    profil: 'Profil/Paket',
  },
  status: {
    aiReady: 'AI SIAGA',
    storeOpen: 'TOKO BUKA',
    storeClosed: 'TOKO TUTUP',
    offlineMode: 'Mode Offline — data akan tersinkron otomatis saat terhubung',
    comingSoon: 'Segera hadir',
  },
  glossary: {
    hpp: 'HPP (Harga Pokok Penjualan): total biaya bahan baku & kemasan untuk membuat 1 porsi menu.',
    margin: 'Margin Kotor: persentase keuntungan bersih dari harga jual sebelum biaya sewa/gaji.',
    roas: 'ROAS (Return on Ad Spend): berapa rupiah omzet yang kembali dari setiap Rp 1 biaya iklan.',
  },
  common: {
    save: 'Simpan',
    cancel: 'Batal',
    apply: 'Terapkan',
    simulate: 'Simulasikan',
    dismiss: 'Abaikan',
    loading: 'Memuat data...',
    retry: 'Coba Lagi',
    insufficientData: 'Data belum cukup',
  },
} as const;

export type TranslationDictionary = typeof idDictionary;
