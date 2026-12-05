import type { PlanTier } from '@/types/domain';

export type FeatureKey =
  | 'basic_dashboard'
  | 'manual_entry'
  | 'csv_import'
  | 'ai_recommendations'
  | 'ai_chat'
  | 'weekly_digest'
  | 'deep_analytics'
  | 'impact_simulation'
  | 'pos_integration'
  | 'multi_outlet';

export interface PlanDefinition {
  id: PlanTier;
  name: string;
  priceMonthly: number;
  priceLabel: string;
  tagline: string;
  features: FeatureKey[];
  bullets: string[];
}

export const PLAN_CATALOG: Record<PlanTier, PlanDefinition> = {
  free: {
    id: 'free',
    name: 'Free (Gratis)',
    priceMonthly: 0,
    priceLabel: 'Rp 0/bln',
    tagline: 'Mulai rapikan pencatatan dan pantau jam ramai dasar.',
    features: ['basic_dashboard', 'manual_entry', 'csv_import'],
    bullets: [
      'Dashboard ringkasan omzet & skor kesehatan dasar',
      'Analisis menu terlaris & jam ramai dasar',
      'Input kasir cepat, mode tutup hari, & impor CSV/Excel',
    ],
  },
  premium: {
    id: 'premium',
    name: 'Premium',
    priceMonthly: 49000,
    priceLabel: 'Rp 49.000/bln',
    tagline: 'Rekomendasi strategi AI & analisis margin mendalam.',
    features: [
      'basic_dashboard',
      'manual_entry',
      'csv_import',
      'ai_recommendations',
      'ai_chat',
      'weekly_digest',
      'deep_analytics',
    ],
    bullets: [
      'Semua fitur paket Free',
      'Aksi Rekomendasi AI mingguan (Bundling, Happy Hour, HPP)',
      'Asisten Chat "Tanya AI" berbasis data usaha Anda',
      'Ringkasan Senin pagi siap kirim ke WhatsApp',
    ],
  },
  premium_plus: {
    id: 'premium_plus',
    name: 'Premium+',
    priceMonthly: 99000,
    priceLabel: 'Rp 99.000/bln',
    tagline: 'Simulasi dampak harga, multi-outlet, & integrasi POS/QRIS.',
    features: [
      'basic_dashboard',
      'manual_entry',
      'csv_import',
      'ai_recommendations',
      'ai_chat',
      'weekly_digest',
      'deep_analytics',
      'impact_simulation',
      'pos_integration',
      'multi_outlet',
    ],
    bullets: [
      'Semua fitur paket Premium',
      'Simulasi Dampak interaktif sebelum ubah harga/promo',
      'Konektor POS & mutasi QRIS (Majoo, BukuWarung, QRIS)',
      'Multi-outlet & manajemen tim kasir tanpa batas',
    ],
  },
};

export function hasPlanFeature(plan: PlanTier, feature: FeatureKey): boolean {
  return PLAN_CATALOG[plan].features.includes(feature);
}

export function requiredPlanForFeature(feature: FeatureKey): PlanTier {
  if (PLAN_CATALOG.free.features.includes(feature)) return 'free';
  if (PLAN_CATALOG.premium.features.includes(feature)) return 'premium';
  return 'premium_plus';
}
