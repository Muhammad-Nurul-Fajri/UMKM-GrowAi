import type {
  AdSpend,
  AiChatMessage,
  Business,
  BusinessMember,
  Product,
  Recommendation,
  Transaction,
  TransactionItem,
  UserProfile,
  WeeklyDigest,
} from '@/types/domain';

// Deterministic PRNG so demo data is stable across reloads & tests
function createRng(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export const DEMO_USER_ID = '11111111-1111-4111-8111-111111111111';
export const DEMO_ADMIN_USER_ID = '11111111-2222-4111-8111-111111111112';
export const DEMO_KASIR_USER_ID = '11111111-3333-4111-8111-111111111113';
export const DEMO_FREE_USER_ID = '11111111-4444-4111-8111-111111111114';
export const DEMO_BUSINESS_ID = '22222222-2222-4222-8222-222222222222';
export const DEMO_SECOND_BUSINESS_ID = '33333333-3333-4333-8333-333333333333';
export const DEMO_FREE_BUSINESS_ID = '55555555-5555-4555-8555-555555555555';

export function buildDemoProfile(): UserProfile {
  return {
    id: DEMO_USER_ID,
    email: 'arya@kopisenja.id',
    fullName: 'Mas Arya',
    phone: '+6281234567890',
    role: 'platform_admin',
    locale: 'id',
    consentAcceptedAt: '2026-09-01T08:00:00.000Z',
    createdAt: '2026-09-01T08:00:00.000Z',
  };
}

export function buildDemoRoleProfiles(): UserProfile[] {
  return [
    buildDemoProfile(),
    {
      id: DEMO_ADMIN_USER_ID,
      email: 'budi.admin@kopisenja.id',
      fullName: 'Budi (Admin Gerai)',
      phone: '+6281234567891',
      role: 'user',
      locale: 'id',
      consentAcceptedAt: '2026-09-05T08:00:00.000Z',
      createdAt: '2026-09-05T08:00:00.000Z',
    },
    {
      id: DEMO_KASIR_USER_ID,
      email: 'rina.kasir@kopisenja.id',
      fullName: 'Rina Barista',
      phone: '+6281234567892',
      role: 'user',
      locale: 'id',
      consentAcceptedAt: '2026-09-10T08:00:00.000Z',
      createdAt: '2026-09-10T08:00:00.000Z',
    },
    {
      id: DEMO_FREE_USER_ID,
      email: 'sari.free@warungsari.id',
      fullName: 'Ibu Sari',
      phone: '+6281234567893',
      role: 'user',
      locale: 'id',
      consentAcceptedAt: '2026-10-01T08:00:00.000Z',
      createdAt: '2026-10-01T08:00:00.000Z',
    },
  ];
}

export function buildDemoBusinesses(): Business[] {
  return [
    {
      id: DEMO_BUSINESS_ID,
      ownerId: DEMO_USER_ID,
      name: 'Kopi Kenangan Senja',
      type: 'kopi',
      city: 'Bandung',
      openHour: '07:00',
      closeHour: '21:00',
      plan: 'premium_plus',
      isOpen: true,
      lowMarginThreshold: 30,
      createdAt: '2026-09-01T08:00:00.000Z',
      updatedAt: '2026-12-05T06:00:00.000Z',
    },
    {
      id: DEMO_SECOND_BUSINESS_ID,
      ownerId: DEMO_USER_ID,
      name: 'Kopi Titik Koma',
      type: 'kopi',
      city: 'Jakarta Selatan',
      openHour: '08:00',
      closeHour: '22:00',
      plan: 'premium',
      isOpen: true,
      lowMarginThreshold: 30,
      createdAt: '2026-10-15T08:00:00.000Z',
      updatedAt: '2026-12-05T06:00:00.000Z',
    },
    {
      id: DEMO_FREE_BUSINESS_ID,
      ownerId: DEMO_FREE_USER_ID,
      name: 'Warung Sari Rasa',
      type: 'warung',
      city: 'Yogyakarta',
      openHour: '08:00',
      closeHour: '20:00',
      plan: 'free',
      isOpen: true,
      lowMarginThreshold: 30,
      createdAt: '2026-10-01T08:00:00.000Z',
      updatedAt: '2026-12-05T06:00:00.000Z',
    },
  ];
}

export function buildDemoMembers(): BusinessMember[] {
  return [
    {
      id: '44444444-1111-4444-8444-111111111111',
      businessId: DEMO_BUSINESS_ID,
      userId: DEMO_USER_ID,
      name: 'Mas Arya',
      email: 'arya@kopisenja.id',
      role: 'owner',
      status: 'aktif',
      createdAt: '2026-09-01T08:00:00.000Z',
    },
    {
      id: '44444444-3333-4444-8444-333333333333',
      businessId: DEMO_BUSINESS_ID,
      userId: DEMO_ADMIN_USER_ID,
      name: 'Budi (Admin Gerai)',
      email: 'budi.admin@kopisenja.id',
      role: 'admin',
      status: 'aktif',
      createdAt: '2026-09-05T08:00:00.000Z',
    },
    {
      id: '44444444-2222-4444-8444-222222222222',
      businessId: DEMO_BUSINESS_ID,
      userId: DEMO_KASIR_USER_ID,
      name: 'Rina Barista',
      email: 'rina.kasir@kopisenja.id',
      role: 'kasir',
      status: 'aktif',
      createdAt: '2026-09-10T08:00:00.000Z',
    },
    {
      id: '44444444-4444-4444-8444-444444444444',
      businessId: DEMO_FREE_BUSINESS_ID,
      userId: DEMO_FREE_USER_ID,
      name: 'Ibu Sari',
      email: 'sari.free@warungsari.id',
      role: 'owner',
      status: 'aktif',
      createdAt: '2026-10-01T08:00:00.000Z',
    },
  ];
}

export function buildDemoProducts(businessId = DEMO_BUSINESS_ID): Product[] {
  const now = '2026-12-04T09:00:00.000Z';
  const catalog: Array<Omit<Product, 'businessId' | 'createdAt' | 'updatedAt'>> = [
    {
      id: `${businessId.slice(0, 8)}-0001-4000-8000-000000000001`,
      name: 'Kopi Susu Gula Aren',
      category: 'Kopi Signature',
      price: 22000,
      hpp: 8200,
      previousHpp: 7900,
      hppUpdatedAt: now,
      stockQty: 140,
      unit: 'cup',
      active: true,
    },
    {
      id: `${businessId.slice(0, 8)}-0001-4000-8000-000000000002`,
      name: 'Croissant Butter',
      category: 'Pastry & Snack',
      price: 24000,
      hpp: 11500,
      previousHpp: 11000,
      hppUpdatedAt: now,
      stockQty: 42,
      unit: 'pcs',
      active: true,
    },
    {
      id: `${businessId.slice(0, 8)}-0001-4000-8000-000000000003`,
      name: 'Matcha Latte',
      category: 'Non-Kopi',
      price: 25000,
      hpp: 18500, // Low margin 26% + HPP spiked +32.1% from 14000!
      previousHpp: 14000,
      hppUpdatedAt: now,
      stockQty: 38,
      unit: 'cup',
      active: true,
    },
    {
      id: `${businessId.slice(0, 8)}-0001-4000-8000-000000000004`,
      name: 'Iced Americano',
      category: 'Kopi Klasik',
      price: 18000,
      hpp: 5200,
      previousHpp: 5000,
      hppUpdatedAt: now,
      stockQty: 200,
      unit: 'cup',
      active: true,
    },
    {
      id: `${businessId.slice(0, 8)}-0001-4000-8000-000000000005`,
      name: 'Cappuccino Panas',
      category: 'Kopi Klasik',
      price: 23000,
      hpp: 8000,
      previousHpp: 7800,
      hppUpdatedAt: now,
      stockQty: 120,
      unit: 'cup',
      active: true,
    },
    {
      id: `${businessId.slice(0, 8)}-0001-4000-8000-000000000006`,
      name: 'Es Kopi Pandan',
      category: 'Kopi Signature',
      price: 24000,
      hpp: 9200,
      previousHpp: 9000,
      hppUpdatedAt: now,
      stockQty: 85,
      unit: 'cup',
      active: true,
    },
    {
      id: `${businessId.slice(0, 8)}-0001-4000-8000-000000000007`,
      name: 'Roti Bakar Coklat Keju',
      category: 'Pastry & Snack',
      price: 20000,
      hpp: 8800,
      previousHpp: 8500,
      hppUpdatedAt: now,
      stockQty: 30,
      unit: 'porsi',
      active: true,
    },
    {
      id: `${businessId.slice(0, 8)}-0001-4000-8000-000000000008`,
      name: 'Pisang Bakar Caramel',
      category: 'Pastry & Snack',
      price: 18000,
      hpp: 7900,
      previousHpp: 7800,
      hppUpdatedAt: now,
      stockQty: 28,
      unit: 'porsi',
      active: true,
    },
    {
      id: `${businessId.slice(0, 8)}-0001-4000-8000-000000000009`,
      name: 'Cold Brew Botol 250ml',
      category: 'Kopi Signature',
      price: 28000,
      hpp: 10500,
      previousHpp: 10200,
      hppUpdatedAt: now,
      stockQty: 25,
      unit: 'botol',
      active: true,
    },
    {
      id: `${businessId.slice(0, 8)}-0001-4000-8000-000000000010`,
      name: 'Hazelnut Latte (Sirup)',
      category: 'Kopi Signature',
      price: 26000,
      hpp: 13200,
      previousHpp: 12800,
      hppUpdatedAt: now,
      stockQty: 18,
      unit: 'cup',
      active: true,
    },
    {
      id: `${businessId.slice(0, 8)}-0001-4000-8000-000000000011`,
      name: 'Thai Tea Segar',
      category: 'Non-Kopi',
      price: 19000,
      hpp: 7200,
      previousHpp: 7000,
      hppUpdatedAt: now,
      stockQty: 60,
      unit: 'cup',
      active: true,
    },
    {
      id: `${businessId.slice(0, 8)}-0001-4000-8000-000000000012`,
      name: 'Lychee Tea',
      category: 'Non-Kopi',
      price: 21000,
      hpp: 8500,
      previousHpp: 8300,
      hppUpdatedAt: now,
      stockQty: 50,
      unit: 'cup',
      active: true,
    },
    {
      id: `${businessId.slice(0, 8)}-0001-4000-8000-000000000013`,
      name: 'Kentang Goreng Truffle',
      category: 'Pastry & Snack',
      price: 22000,
      hpp: 10800,
      previousHpp: 10500,
      hppUpdatedAt: now,
      stockQty: 35,
      unit: 'porsi',
      active: true,
    },
    {
      id: `${businessId.slice(0, 8)}-0001-4000-8000-000000000014`,
      name: 'Brownies Kukus Fudge',
      category: 'Pastry & Snack',
      price: 17000,
      hpp: 7600,
      previousHpp: 7500,
      hppUpdatedAt: now,
      stockQty: 26,
      unit: 'slice',
      active: true,
    },
    {
      id: `${businessId.slice(0, 8)}-0001-4000-8000-000000000015`,
      name: 'Air Mineral 600ml',
      category: 'Non-Kopi',
      price: 8000,
      hpp: 3200,
      previousHpp: 3100,
      hppUpdatedAt: now,
      stockQty: 96,
      unit: 'botol',
      active: true,
    },
  ];

  return catalog.map((item) => ({
    ...item,
    businessId,
    createdAt: '2026-09-01T08:00:00.000Z',
    updatedAt: now,
  }));
}

export function buildDemoTransactions(
  businessId: string,
  products: Product[],
  referenceDate = new Date('2026-12-05T12:00:00+07:00'),
  days = 90
): Transaction[] {
  const rng = createRng(businessId === DEMO_BUSINESS_ID ? 20261205 : 20260915);
  const transactions: Transaction[] = [];

  const channels: Transaction['channel'][] = [
    'dine_in',
    'dine_in',
    'dine_in',
    'takeaway',
    'takeaway',
    'gofood',
    'grabfood',
    'shopeefood',
    'whatsapp',
  ];
  const payments: Transaction['paymentMethod'][] = [
    'qris',
    'qris',
    'qris',
    'tunai',
    'tunai',
    'ewallet',
    'transfer',
  ];

  // Hour weights: peaks at 07-09 and 16-19; slow at 14-16
  const hourBuckets = [
    { hour: 7, weight: 0.14 },
    { hour: 8, weight: 0.17 },
    { hour: 9, weight: 0.1 },
    { hour: 10, weight: 0.06 },
    { hour: 11, weight: 0.06 },
    { hour: 12, weight: 0.07 },
    { hour: 13, weight: 0.05 },
    { hour: 14, weight: 0.02 },
    { hour: 15, weight: 0.03 },
    { hour: 16, weight: 0.1 },
    { hour: 17, weight: 0.09 },
    { hour: 18, weight: 0.06 },
    { hour: 19, weight: 0.03 },
    { hour: 20, weight: 0.02 },
  ];

  const pickHour = () => {
    const r = rng();
    let acc = 0;
    for (const b of hourBuckets) {
      acc += b.weight;
      if (r <= acc) return b.hour;
    }
    return 8;
  };

  let txSeq = 1;
  for (let d = days - 1; d >= 0; d--) {
    const dayDate = new Date(referenceDate);
    dayDate.setDate(referenceDate.getDate() - d);
    const dow = dayDate.getDay(); // 0=Sun, 6=Sat
    const isWeekend = dow === 0 || dow === 6;
    // Slight upward trend over 90 days (+18% recent month)
    const growthMultiplier = d < 30 ? 1.18 : d < 60 ? 1.0 : 0.92;
    const baseCount = isWeekend ? 18 : 11;
    const txCount = Math.max(5, Math.round(baseCount * growthMultiplier * (0.85 + rng() * 0.35)));

    for (let i = 0; i < txCount; i++) {
      const hour = pickHour();
      const minute = Math.floor(rng() * 60);
      const occurred = new Date(dayDate);
      occurred.setHours(hour, minute, Math.floor(rng() * 60), 0);
      if (occurred > referenceDate) continue;

      const channel = channels[Math.floor(rng() * channels.length)] ?? 'dine_in';
      const paymentMethod =
        channel === 'gofood' || channel === 'grabfood' || channel === 'shopeefood'
          ? 'ewallet'
          : (payments[Math.floor(rng() * payments.length)] ?? 'qris');

      const items: TransactionItem[] = [];
      const txId = `${businessId.slice(0, 8)}-tx-${String(txSeq).padStart(5, '0')}`;
      txSeq++;

      // Pick primary product with realistic popularity weights
      const rProd = rng();
      let primaryIndex = 0;
      if (rProd < 0.30) primaryIndex = 0; // Kopi Susu Gula Aren
      else if (rProd < 0.42) primaryIndex = 3; // Iced Americano
      else if (rProd < 0.52) primaryIndex = 5; // Es Kopi Pandan
      else if (rProd < 0.62) primaryIndex = 2; // Matcha Latte
      else if (rProd < 0.70) primaryIndex = 4; // Cappuccino
      else if (rProd < 0.78) primaryIndex = 1; // Croissant Butter
      else if (rProd < 0.85) primaryIndex = 6; // Roti Bakar
      else if (rProd < 0.90) primaryIndex = 10; // Thai Tea
      else if (rProd < 0.94) primaryIndex = 11; // Lychee Tea
      else if (rProd < 0.97) primaryIndex = 12; // Kentang Goreng
      else if (rProd < 0.985) primaryIndex = 9; // Hazelnut Latte (slow moving!)
      else primaryIndex = Math.floor(rng() * products.length);

      const primary = products[primaryIndex] ?? products[0]!;
      const qty1 = rng() < 0.25 ? 2 : 1;
      items.push({
        id: `${txId}-1`,
        transactionId: txId,
        productId: primary.id,
        productName: primary.name,
        qty: qty1,
        unitPrice: primary.price,
        unitHpp: primary.hpp,
        subtotal: primary.price * qty1,
      });

      // Co-occurrence boost: Kopi Susu Gula Aren + Croissant Butter (or Roti Bakar)
      if (primaryIndex === 0 && rng() < 0.38) {
        const snack = products[rng() < 0.72 ? 1 : 6]!;
        items.push({
          id: `${txId}-2`,
          transactionId: txId,
          productId: snack.id,
          productName: snack.name,
          qty: 1,
          unitPrice: snack.price,
          unitHpp: snack.hpp,
          subtotal: snack.price,
        });
      } else if (rng() < 0.26) {
        const secondaryIndex = Math.floor(rng() * products.length);
        const secondary = products[secondaryIndex]!;
        if (secondary.id !== primary.id) {
          items.push({
            id: `${txId}-2`,
            transactionId: txId,
            productId: secondary.id,
            productName: secondary.name,
            qty: 1,
            unitPrice: secondary.price,
            unitHpp: secondary.hpp,
            subtotal: secondary.price,
          });
        }
      }

      const total = items.reduce((sum, it) => sum + it.subtotal, 0);
      const totalHpp = items.reduce((sum, it) => sum + it.unitHpp * it.qty, 0);
      const customerNum = Math.floor(rng() * 480) + 1;
      const isNewCustomer = rng() < 0.16;

      transactions.push({
        id: txId,
        businessId,
        occurredAt: occurred.toISOString(),
        channel,
        paymentMethod,
        total,
        totalHpp,
        customerKey: `cust-${customerNum}`,
        isNewCustomer,
        source: 'seed',
        items,
        createdAt: occurred.toISOString(),
      });
    }
  }

  return transactions.sort((a, b) => b.occurredAt.localeCompare(a.occurredAt));
}

export function buildDemoAdSpends(businessId = DEMO_BUSINESS_ID): AdSpend[] {
  return [
    {
      id: `${businessId.slice(0, 8)}-ad-01`,
      businessId,
      platform: 'instagram',
      amount: 450000,
      attributedRevenue: 2150000,
      customersAcquired: 62,
      periodStart: '2026-11-05',
      periodEnd: '2026-12-05',
      notes: 'Reels promo kopi pagi & paket croissant',
      createdAt: '2026-11-05T09:00:00.000Z',
    },
    {
      id: `${businessId.slice(0, 8)}-ad-02`,
      businessId,
      platform: 'tiktok',
      amount: 250000,
      attributedRevenue: 980000,
      customersAcquired: 34,
      periodStart: '2026-11-05',
      periodEnd: '2026-12-05',
      notes: 'Video pendek es kopi pandan',
      createdAt: '2026-11-10T09:00:00.000Z',
    },
    {
      id: `${businessId.slice(0, 8)}-ad-03`,
      businessId,
      platform: 'whatsapp',
      amount: 150000,
      attributedRevenue: 440000,
      customersAcquired: 16,
      periodStart: '2026-11-05',
      periodEnd: '2026-12-05',
      notes: 'Broadcast pelanggan setia Jumat sore',
      createdAt: '2026-11-15T09:00:00.000Z',
    },
  ];
}

export function buildDemoWeeklyDigest(businessId = DEMO_BUSINESS_ID): WeeklyDigest {
  return {
    id: `${businessId.slice(0, 8)}-digest-01`,
    businessId,
    weekLabel: 'Minggu 1 Des 2026',
    generatedAt: '2026-12-01T07:00:00.000Z',
    summaryText:
      'Omzet minggu ini naik +18,4% didorong penjualan akhir pekan. Bundling Kopi Susu + Croissant dan penyesuaian harga Matcha Latte jadi prioritas utama.',
    whatsappText:
      '*Ringkasan Mingguan Kopi Kenangan Senja*\n' +
      '• Tren Omzet: +18,4% vs periode lalu\n' +
      '• Jam Paling Ramai: 07:00–09:00 & 16:00–19:00\n' +
      '• Jam Sepi: 14:00–16:00 (cocok untuk Happy Hour)\n' +
      '• Aksi Prioritas: Paket Kopi Susu + Croissant Rp40.000 & evaluasi HPP Matcha Latte (+32,1%)',
    highlights: [
      'Akhir pekan menyumbang porsi omzet tertinggi (Sabtu & Minggu).',
      'HPP Matcha Latte naik Rp 4.500 (+32,1%) dalam 30 hari terakhir.',
      'Kopi Susu Gula Aren + Croissant Butter sering dibeli bersamaan.',
    ],
  };
}

export function buildDemoInitialRecommendations(): Recommendation[] {
  return [];
}

export function buildDemoInitialChat(businessId = DEMO_BUSINESS_ID): AiChatMessage[] {
  return [
    {
      id: `${businessId.slice(0, 8)}-chat-welcome`,
      businessId,
      userId: DEMO_USER_ID,
      role: 'assistant',
      content:
        'Halo! Saya asisten bisnis Kopi Kenangan Senja. Tanyakan apa saja tentang omzet, menu paling untung, jam ramai/sepi, atau efisiensi iklan Anda.',
      sources: ['Ringkasan transaksi 90 hari', 'Data HPP 15 menu'],
      createdAt: '2026-12-05T07:00:00.000Z',
    },
  ];
}
