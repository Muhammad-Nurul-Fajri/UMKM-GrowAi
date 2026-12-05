export type PlanTier = 'free' | 'premium' | 'premium_plus';
export type BusinessType = 'warung' | 'kopi' | 'kafe' | 'bakery' | 'lainnya';
export type MemberRole = 'owner' | 'kasir' | 'admin';
export type PaymentMethod = 'tunai' | 'qris' | 'transfer' | 'ewallet';
export type SalesChannel = 'dine_in' | 'takeaway' | 'gofood' | 'grabfood' | 'shopeefood' | 'whatsapp';
export type AdPlatform = 'instagram' | 'tiktok' | 'whatsapp' | 'google' | 'grab_ads';
export type RecommendationCategory = 'bundling' | 'promo' | 'harga_hpp' | 'stok' | 'iklan';
export type RecommendationStatus = 'baru' | 'diterapkan' | 'diukur' | 'diabaikan';
export type ConfidenceLevel = 'tinggi' | 'sedang' | 'rendah';

export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  phone?: string;
  avatarUrl?: string;
  role: 'user' | 'platform_admin';
  locale: 'id' | 'en';
  consentAcceptedAt?: string;
  createdAt: string;
}

export interface Business {
  id: string;
  ownerId: string;
  name: string;
  type: BusinessType;
  city: string;
  openHour: string;
  closeHour: string;
  plan: PlanTier;
  isOpen: boolean;
  lowMarginThreshold: number; // default 30%
  createdAt: string;
  updatedAt: string;
}

export interface BusinessMember {
  id: string;
  businessId: string;
  userId?: string;
  name: string;
  email: string;
  role: MemberRole;
  status: 'aktif' | 'menunggu';
  createdAt: string;
}

export interface Product {
  id: string;
  businessId: string;
  name: string;
  category: string;
  price: number;
  hpp: number;
  previousHpp?: number;
  hppUpdatedAt?: string;
  stockQty?: number;
  unit: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface TransactionItem {
  id: string;
  transactionId: string;
  productId: string;
  productName: string;
  qty: number;
  unitPrice: number;
  unitHpp: number;
  subtotal: number;
}

export interface Transaction {
  id: string;
  businessId: string;
  occurredAt: string;
  channel: SalesChannel;
  paymentMethod: PaymentMethod;
  total: number;
  totalHpp: number;
  customerKey: string;
  isNewCustomer: boolean;
  source: 'kasir' | 'eod_summary' | 'csv_import' | 'seed';
  items: TransactionItem[];
  createdAt: string;
}

export interface AdSpend {
  id: string;
  businessId: string;
  platform: AdPlatform;
  amount: number;
  attributedRevenue: number;
  customersAcquired: number;
  periodStart: string;
  periodEnd: string;
  notes?: string;
  createdAt: string;
}

export interface Recommendation {
  id: string;
  businessId: string;
  category: RecommendationCategory;
  title: string;
  reason: string;
  steps: string[];
  impactMin: number;
  impactMax: number;
  impactLabel: string;
  badgeText: string;
  confidence: ConfidenceLevel;
  status: RecommendationStatus;
  priorityScore: number;
  payload: Record<string, unknown>;
  appliedAt?: string;
  measuredResult?: {
    beforeRevenue: number;
    afterRevenue: number;
    beforeMargin: number;
    afterMargin: number;
    notes: string;
    measuredAt: string;
  };
  createdAt: string;
}

export interface WeeklyDigest {
  id: string;
  businessId: string;
  weekLabel: string;
  generatedAt: string;
  summaryText: string;
  whatsappText: string;
  highlights: string[];
}

export interface AiChatMessage {
  id: string;
  businessId: string;
  userId: string;
  role: 'user' | 'assistant';
  content: string;
  sources: string[];
  createdAt: string;
}

export interface ImportJob {
  id: string;
  businessId: string;
  fileName: string;
  totalRows: number;
  importedRows: number;
  skippedDuplicates: number;
  errorCount: number;
  status: 'selesai' | 'gagal';
  createdAt: string;
}

export interface AuditLog {
  id: string;
  businessId?: string;
  userId: string;
  action: string;
  details: string;
  createdAt: string;
}

// Analytics output structures
export interface HealthScoreBreakdown {
  score: number;
  label: 'Sangat Baik' | 'Baik' | 'Perlu Perhatian' | 'Kritis';
  diagnosis: string;
  components: {
    revenueTrendScore: number;
    marginScore: number;
    repeatCustomerScore: number;
    adEfficiencyScore: number;
    dataCompletenessScore: number;
  };
}

export interface DailySalesPoint {
  date: string;
  dayShort: string;
  revenue: number;
  orders: number;
  isPeak: boolean;
}

export interface ProductRanking {
  productId: string;
  name: string;
  category: string;
  price: number;
  hpp: number;
  previousHpp?: number;
  hppChangePct: number;
  unitsSold: number;
  revenue: number;
  profit: number;
  marginPct: number;
  contributionPct: number;
  badge: 'Unggulan' | 'Margin Rendah' | 'Perlu Evaluasi' | 'Stabil';
}

export interface HourlyHeatmapCell {
  dayIndex: number; // 0 = Sen ... 6 = Min
  dayLabel: string;
  hour: number; // 7..21
  orders: number;
  revenue: number;
  intensity: number; // 0..1
}

export interface AdEffectivenessRow {
  platform: AdPlatform;
  platformLabel: string;
  spend: number;
  attributedRevenue: number;
  roas: number;
  customersAcquired: number;
  costPerCustomer: number;
}

export interface CustomerSegmentRow {
  channel: SalesChannel;
  channelLabel: string;
  orders: number;
  revenue: number;
  sharePct: number;
  strategy: string;
}

export interface AnalyticsSnapshot {
  periodDays: number;
  hasSufficientData: boolean;
  totalTransactions: number;
  healthScore: HealthScoreBreakdown;
  kpis: {
    monthlyRevenue: number;
    revenueChangePct: number;
    estimatedProfit: number;
    grossMarginPct: number;
    activeCustomers: number;
    newCustomers: number;
    avgOrderValue: number;
    avgDailyUnits: number;
    roas: number;
    totalAdSpend: number;
  };
  sevenDayTrend: DailySalesPoint[];
  peakHoursLabel: string;
  slowHoursLabel: string;
  productRankings: ProductRanking[];
  hourlyHeatmap: HourlyHeatmapCell[];
  adEffectiveness: AdEffectivenessRow[];
  customerSegments: CustomerSegmentRow[];
  repeatRatioPct: number;
  newCustomerPct: number;
}
