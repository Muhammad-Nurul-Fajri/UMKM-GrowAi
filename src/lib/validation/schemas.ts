import { z } from 'zod';

export const passwordSchema = z
  .string()
  .min(8, 'Kata sandi minimal 8 karakter')
  .max(72, 'Kata sandi maksimal 72 karakter')
  .regex(/[A-Za-z]/, 'Kata sandi harus mengandung huruf')
  .regex(/[0-9]/, 'Kata sandi harus mengandung angka');

export const registerSchema = z.object({
  fullName: z.string().trim().min(2, 'Nama minimal 2 karakter').max(80),
  email: z.string().trim().email('Format email tidak valid').toLowerCase(),
  password: passwordSchema,
  consentAccepted: z.literal(true, {
    errorMap: () => ({ message: 'Anda harus menyetujui Kebijakan Privasi (UU PDP)' }),
  }),
});

export const loginSchema = z.object({
  email: z.string().trim().email('Format email tidak valid').toLowerCase(),
  password: z.string().min(1, 'Kata sandi wajib diisi').max(72),
});

export const businessCreateSchema = z.object({
  name: z.string().trim().min(2, 'Nama usaha minimal 2 karakter').max(120),
  type: z.enum(['warung', 'kopi', 'kafe', 'bakery', 'lainnya']),
  city: z.string().trim().min(2, 'Kota wajib diisi').max(80),
  openHour: z.string().regex(/^\d{2}:\d{2}$/, 'Format jam buka HH:MM'),
  closeHour: z.string().regex(/^\d{2}:\d{2}$/, 'Format jam tutup HH:MM'),
  seedDemoData: z.boolean().optional().default(false),
});

export const productSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(1, 'Nama menu wajib diisi').max(120),
  category: z.string().trim().min(1).max(60),
  price: z.coerce.number().min(0, 'Harga tidak boleh negatif').max(100_000_000),
  hpp: z.coerce.number().min(0, 'HPP tidak boleh negatif').max(100_000_000),
  stockQty: z.coerce.number().int().min(0).max(1_000_000).optional(),
  unit: z.string().trim().min(1).max(24).default('porsi'),
});

export const transactionCreateSchema = z.object({
  businessId: z.string().min(1),
  occurredAt: z.string().datetime({ offset: true }).or(z.string().min(8)),
  channel: z.enum(['dine_in', 'takeaway', 'gofood', 'grabfood', 'shopeefood', 'whatsapp']),
  paymentMethod: z.enum(['tunai', 'qris', 'transfer', 'ewallet']),
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        qty: z.coerce.number().int().min(1).max(500),
        unitPrice: z.coerce.number().min(0).max(100_000_000).optional(),
      })
    )
    .min(1, 'Pilih minimal 1 menu'),
  isNewCustomer: z.boolean().optional().default(false),
});

export const eodSummarySchema = z.object({
  businessId: z.string().min(1),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Format tanggal YYYY-MM-DD'),
  totalRevenue: z.coerce.number().min(1000, 'Total penjualan minimal Rp 1.000').max(500_000_000),
  orderCount: z.coerce.number().int().min(1).max(5000),
  channel: z.enum(['dine_in', 'takeaway', 'gofood', 'grabfood', 'shopeefood', 'whatsapp']),
  paymentMethod: z.enum(['tunai', 'qris', 'transfer', 'ewallet']),
  topProductId: z.string().min(1),
});

export const adSpendSchema = z.object({
  businessId: z.string().min(1),
  platform: z.enum(['instagram', 'tiktok', 'whatsapp', 'google', 'grab_ads']),
  amount: z.coerce.number().min(1000, 'Biaya iklan minimal Rp 1.000').max(500_000_000),
  attributedRevenue: z.coerce.number().min(0).max(1_000_000_000),
  customersAcquired: z.coerce.number().int().min(0).max(100_000),
  periodStart: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  periodEnd: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  notes: z.string().trim().max(240).optional(),
});

export const recommendationActionSchema = z.object({
  businessId: z.string().min(1),
  recommendationId: z.string().min(1),
  status: z.enum(['diterapkan', 'diukur', 'diabaikan', 'baru']),
  measuredNotes: z.string().trim().max(300).optional(),
});

export const simulationSchema = z.object({
  businessId: z.string().min(1),
  recommendationId: z.string().min(1),
  priceChangePct: z.coerce.number().min(-40).max(50),
  discountPct: z.coerce.number().min(0).max(50),
  durationDays: z.coerce.number().int().min(7).max(90),
  expectedDailyUnits: z.coerce.number().int().min(1).max(1000),
});

export const aiChatSchema = z.object({
  businessId: z.string().min(1),
  message: z
    .string()
    .trim()
    .min(2, 'Pertanyaan terlalu pendek')
    .max(500, 'Pertanyaan maksimal 500 karakter'),
});

export const planUpgradeSchema = z.object({
  businessId: z.string().min(1),
  targetPlan: z.enum(['free', 'premium', 'premium_plus']),
  paymentChannel: z.enum(['qris_mock', 'va_bca_mock', 'gopay_mock']).default('qris_mock'),
});

export const memberInviteSchema = z.object({
  businessId: z.string().min(1),
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email().toLowerCase(),
  role: z.enum(['owner', 'kasir', 'admin']),
});
