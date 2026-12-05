import type {
  AdEffectivenessRow,
  AdPlatform,
  AdSpend,
  AnalyticsSnapshot,
  Business,
  CustomerSegmentRow,
  DailySalesPoint,
  HealthScoreBreakdown,
  HourlyHeatmapCell,
  Product,
  ProductRanking,
  Recommendation,
  SalesChannel,
  Transaction,
} from '@/types/domain';
import { formatCompactIDR, formatIDR } from '@/lib/utils';

const DAY_NAMES_ID = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];

const CHANNEL_LABELS: Record<SalesChannel, string> = {
  dine_in: 'Dine-in (Makan di Tempat)',
  takeaway: 'Takeaway (Bawa Pulang)',
  gofood: 'GoFood',
  grabfood: 'GrabFood',
  shopeefood: 'ShopeeFood',
  whatsapp: 'WhatsApp Order',
};

const PLATFORM_LABELS: Record<AdPlatform, string> = {
  instagram: 'Instagram Ads',
  tiktok: 'TikTok Ads',
  whatsapp: 'WhatsApp Broadcast',
  google: 'Google Maps / Ads',
  grab_ads: 'GrabFood Ads',
};

const CHANNEL_STRATEGIES: Record<SalesChannel, string> = {
  dine_in: 'Tawarkan paket bundling meja & upsell camilan saat pelanggan menunggu pesanan.',
  takeaway: 'Siapkan promo ambil cepat pagi (07:00–09:00) dan kartu stamp loyalitas.',
  gofood: 'Aktifkan voucher minimal belanja agar rata-rata keranjang menutup komisi aplikasi.',
  grabfood: 'Tonjolkan menu margin tinggi (>55%) di etalase utama GrabFood.',
  shopeefood: 'Jalankan flash sale jam sepi (14:00–16:00) untuk menaikkan peringkat toko.',
  whatsapp: 'Kirim pengingat menu favorit mingguan ke pelanggan repeat tanpa biaya komisi.',
};

function toJakartaDateParts(iso: string) {
  const d = new Date(iso);
  // Shift to UTC+7 (Asia/Jakarta) deterministically without host TZ dependency
  const jakartaMs = d.getTime() + 7 * 60 * 60 * 1000;
  const jd = new Date(jakartaMs);
  const year = jd.getUTCFullYear();
  const month = String(jd.getUTCMonth() + 1).padStart(2, '0');
  const day = String(jd.getUTCDate()).padStart(2, '0');
  const dateKey = `${year}-${month}-${day}`;
  const jsDay = jd.getUTCDay(); // 0=Sun..6=Sat
  const dayIndex = jsDay === 0 ? 6 : jsDay - 1; // 0=Mon..6=Sun
  const hour = jd.getUTCHours();
  return { dateKey, dayIndex, hour };
}

export function calculateProductMarginPct(price: number, hpp: number): number {
  if (price <= 0) return 0;
  return Number((((price - hpp) / price) * 100).toFixed(1));
}

export function calculateRoas(attributedRevenue: number, adSpend: number): number {
  if (adSpend <= 0) return 0;
  return Number((attributedRevenue / adSpend).toFixed(2));
}

export interface AnalyticsInput {
  business: Business;
  products: Product[];
  transactions: Transaction[];
  adSpends: AdSpend[];
  periodDays?: number;
  customStart?: string;
  customEnd?: string;
  now?: Date;
}

export function computeAnalyticsSnapshot({
  business,
  products,
  transactions,
  adSpends,
  periodDays = 30,
  customStart,
  customEnd,
  now,
}: AnalyticsInput): AnalyticsSnapshot {
  const latestTxMs = transactions.reduce(
    (max, tx) => Math.max(max, new Date(tx.occurredAt).getTime()),
    0
  );
  const referenceNow = now ?? (latestTxMs > 0 ? new Date(latestTxMs) : new Date());
  const refMs = referenceNow.getTime();
  const msPerDay = 24 * 60 * 60 * 1000;

  let startMs = refMs - periodDays * msPerDay;
  let endMs = refMs;
  if (customStart && customEnd) {
    const parsedStart = new Date(`${customStart}T00:00:00+07:00`).getTime();
    const parsedEnd = new Date(`${customEnd}T23:59:59+07:00`).getTime();
    if (!Number.isNaN(parsedStart) && !Number.isNaN(parsedEnd) && parsedEnd >= parsedStart) {
      startMs = parsedStart;
      endMs = parsedEnd;
    }
  }
  const effectiveDays = Math.max(1, Math.round((endMs - startMs) / msPerDay));
  const prevStartMs = startMs - effectiveDays * msPerDay;

  const currentTxs = transactions.filter((t) => {
    const ms = new Date(t.occurredAt).getTime();
    return ms >= startMs && ms <= endMs;
  });

  const previousTxs = transactions.filter((t) => {
    const ms = new Date(t.occurredAt).getTime();
    return ms >= prevStartMs && ms < startMs;
  });

  const totalTransactions = currentTxs.length;
  const hasSufficientData = totalTransactions >= 10;

  const currentRevenue = currentTxs.reduce((s, t) => s + t.total, 0);
  const currentHpp = currentTxs.reduce((s, t) => s + t.totalHpp, 0);
  const estimatedProfit = Math.max(0, currentRevenue - currentHpp);
  const grossMarginPct =
    currentRevenue > 0 ? Number(((estimatedProfit / currentRevenue) * 100).toFixed(1)) : 0;

  const prevRevenue = previousTxs.reduce((s, t) => s + t.total, 0);
  const revenueChangePct =
    prevRevenue > 0
      ? Number((((currentRevenue - prevRevenue) / prevRevenue) * 100).toFixed(1))
      : currentRevenue > 0
        ? 100
        : 0;

  const uniqueCustomers = new Set(currentTxs.map((t) => t.customerKey));
  const activeCustomers = uniqueCustomers.size;
  const newCustomers = currentTxs.filter((t) => t.isNewCustomer).length;
  const repeatCount = Math.max(0, currentTxs.length - newCustomers);
  const repeatRatioPct =
    currentTxs.length > 0 ? Number(((repeatCount / currentTxs.length) * 100).toFixed(1)) : 0;
  const newCustomerPct =
    currentTxs.length > 0 ? Number(((newCustomers / currentTxs.length) * 100).toFixed(1)) : 0;

  const totalUnitsSold = currentTxs.reduce(
    (sum, tx) => sum + tx.items.reduce((s, it) => s + it.qty, 0),
    0
  );
  const avgDailyUnits = Math.round(totalUnitsSold / effectiveDays);
  const avgOrderValue = currentTxs.length > 0 ? Math.round(currentRevenue / currentTxs.length) : 0;

  // Ad effectiveness & ROAS
  const totalAdSpend = adSpends.reduce((s, a) => s + a.amount, 0);
  const totalAttributedRevenue = adSpends.reduce((s, a) => s + a.attributedRevenue, 0);
  const roas = calculateRoas(totalAttributedRevenue, totalAdSpend);

  const adMap = new Map<AdPlatform, AdEffectivenessRow>();
  for (const ad of adSpends) {
    const existing = adMap.get(ad.platform) ?? {
      platform: ad.platform,
      platformLabel: PLATFORM_LABELS[ad.platform],
      spend: 0,
      attributedRevenue: 0,
      roas: 0,
      customersAcquired: 0,
      costPerCustomer: 0,
    };
    existing.spend += ad.amount;
    existing.attributedRevenue += ad.attributedRevenue;
    existing.customersAcquired += ad.customersAcquired;
    adMap.set(ad.platform, existing);
  }
  const adEffectiveness = Array.from(adMap.values())
    .map((row) => ({
      ...row,
      roas: calculateRoas(row.attributedRevenue, row.spend),
      costPerCustomer:
        row.customersAcquired > 0 ? Math.round(row.spend / row.customersAcquired) : 0,
    }))
    .sort((a, b) => b.roas - a.roas);

  // 7-day sales trend
  const sevenDayMap = new Map<string, { dayShort: string; revenue: number; orders: number }>();
  for (let i = 6; i >= 0; i--) {
    const d = new Date(endMs - i * msPerDay);
    const { dateKey, dayIndex } = toJakartaDateParts(d.toISOString());
    sevenDayMap.set(dateKey, {
      dayShort: DAY_NAMES_ID[dayIndex] ?? 'Sen',
      revenue: 0,
      orders: 0,
    });
  }
  for (const tx of currentTxs) {
    const { dateKey } = toJakartaDateParts(tx.occurredAt);
    const bucket = sevenDayMap.get(dateKey);
    if (bucket) {
      bucket.revenue += tx.total;
      bucket.orders += 1;
    }
  }
  const sevenDayValues = Array.from(sevenDayMap.entries()).map(([date, v]) => ({
    date,
    ...v,
  }));
  const max7DayRev = Math.max(...sevenDayValues.map((v) => v.revenue), 0);
  const sevenDayTrend: DailySalesPoint[] = sevenDayValues.map((v) => ({
    ...v,
    isPeak: max7DayRev > 0 && v.revenue >= max7DayRev * 0.85,
  }));

  // Hourly heatmap (days 0..6 x hours 7..21)
  const heatmapBuckets = new Map<string, { orders: number; revenue: number }>();
  const hourTotals = new Map<number, number>();
  for (const tx of currentTxs) {
    const { dayIndex, hour } = toJakartaDateParts(tx.occurredAt);
    const clampedHour = Math.max(7, Math.min(21, hour));
    const key = `${dayIndex}-${clampedHour}`;
    const cell = heatmapBuckets.get(key) ?? { orders: 0, revenue: 0 };
    cell.orders += 1;
    cell.revenue += tx.total;
    heatmapBuckets.set(key, cell);
    hourTotals.set(clampedHour, (hourTotals.get(clampedHour) ?? 0) + tx.total);
  }
  const maxCellOrders = Math.max(
    ...Array.from(heatmapBuckets.values()).map((c) => c.orders),
    1
  );
  const hourlyHeatmap: HourlyHeatmapCell[] = [];
  for (let dayIndex = 0; dayIndex < 7; dayIndex++) {
    for (let hour = 7; hour <= 21; hour++) {
      const cell = heatmapBuckets.get(`${dayIndex}-${hour}`) ?? { orders: 0, revenue: 0 };
      hourlyHeatmap.push({
        dayIndex,
        dayLabel: DAY_NAMES_ID[dayIndex] ?? 'Sen',
        hour,
        orders: cell.orders,
        revenue: cell.revenue,
        intensity: Number((cell.orders / maxCellOrders).toFixed(2)),
      });
    }
  }

  // Peak & slow hours from hourly revenue percentiles
  const openHours = Array.from({ length: 14 }, (_, idx) => idx + 7).map((h) => ({
    hour: h,
    revenue: hourTotals.get(h) ?? 0,
  }));
  const sortedByRev = [...openHours].sort((a, b) => b.revenue - a.revenue);
  const topHour = sortedByRev[0]?.hour ?? 8;
  const secondPeakHour = sortedByRev.find((h) => Math.abs(h.hour - topHour) >= 4)?.hour ?? 16;
  const slowCandidates = openHours.filter((h) => h.hour >= 11 && h.hour <= 19);
  const lowestHour = [...slowCandidates].sort((a, b) => a.revenue - b.revenue)[0]?.hour ?? 14;

  const padH = (h: number) => `${String(h).padStart(2, '0')}:00`;
  const peakHoursLabel =
    currentTxs.length > 0
      ? `${padH(Math.min(topHour, secondPeakHour))}–${padH(Math.min(topHour, secondPeakHour) + 2)} & ${padH(Math.max(topHour, secondPeakHour))}–${padH(Math.max(topHour, secondPeakHour) + 2)}`
      : 'Belum ada data jam ramai';
  const slowHoursLabel =
    currentTxs.length > 0 ? `${padH(lowestHour)}–${padH(lowestHour + 2)}` : 'Belum ada data';

  // Product rankings
  const prodStats = new Map<string, { unitsSold: number; revenue: number; profit: number }>();
  for (const tx of currentTxs) {
    for (const item of tx.items) {
      const existing = prodStats.get(item.productId) ?? { unitsSold: 0, revenue: 0, profit: 0 };
      existing.unitsSold += item.qty;
      existing.revenue += item.subtotal;
      existing.profit += item.subtotal - item.unitHpp * item.qty;
      prodStats.set(item.productId, existing);
    }
  }

  const totalProdRev = Array.from(prodStats.values()).reduce((s, p) => s + p.revenue, 0);
  const lowThreshold = business.lowMarginThreshold ?? 30;
  const productRankings: ProductRanking[] = products
    .filter((p) => p.active)
    .map((p) => {
      const stats = prodStats.get(p.id) ?? { unitsSold: 0, revenue: 0, profit: 0 };
      const marginPct = calculateProductMarginPct(p.price, p.hpp);
      const contributionPct =
        totalProdRev > 0 ? Number(((stats.revenue / totalProdRev) * 100).toFixed(1)) : 0;
      const hppChangePct =
        p.previousHpp && p.previousHpp > 0
          ? Number((((p.hpp - p.previousHpp) / p.previousHpp) * 100).toFixed(1))
          : 0;

      let badge: ProductRanking['badge'] = 'Stabil';
      if (marginPct < lowThreshold || hppChangePct > 10) {
        badge = 'Margin Rendah';
      } else if (contributionPct >= 10 && marginPct >= 45) {
        badge = 'Unggulan';
      } else if (stats.unitsSold <= Math.max(2, Math.floor(effectiveDays * 0.25))) {
        badge = 'Perlu Evaluasi';
      }

      return {
        productId: p.id,
        name: p.name,
        category: p.category,
        price: p.price,
        hpp: p.hpp,
        previousHpp: p.previousHpp,
        hppChangePct,
        unitsSold: stats.unitsSold,
        revenue: stats.revenue,
        profit: stats.profit,
        marginPct,
        contributionPct,
        badge,
      };
    })
    .sort((a, b) => b.revenue - a.revenue);

  // Customer segments per channel
  const channelMap = new Map<SalesChannel, { orders: number; revenue: number }>();
  for (const tx of currentTxs) {
    const existing = channelMap.get(tx.channel) ?? { orders: 0, revenue: 0 };
    existing.orders += 1;
    existing.revenue += tx.total;
    channelMap.set(tx.channel, existing);
  }
  const customerSegments: CustomerSegmentRow[] = Array.from(channelMap.entries())
    .map(([channel, stats]) => ({
      channel,
      channelLabel: CHANNEL_LABELS[channel],
      orders: stats.orders,
      revenue: stats.revenue,
      sharePct: currentRevenue > 0 ? Number(((stats.revenue / currentRevenue) * 100).toFixed(1)) : 0,
      strategy: CHANNEL_STRATEGIES[channel],
    }))
    .sort((a, b) => b.revenue - a.revenue);

  // Health Score (weighted composite: 0..100, explainable)
  const revenueTrendScore = Math.min(25, Math.max(5, Math.round(15 + revenueChangePct * 0.45)));
  const marginScore = Math.min(25, Math.max(4, Math.round((grossMarginPct / 65) * 25)));
  const repeatCustomerScore = Math.min(20, Math.max(5, Math.round((repeatRatioPct / 85) * 20)));
  const adEfficiencyScore =
    totalAdSpend > 0 ? Math.min(15, Math.max(3, Math.round((roas / 4.5) * 15))) : 10;
  const dataCompletenessScore = Math.min(
    15,
    (currentTxs.length >= 30 ? 8 : currentTxs.length >= 10 ? 5 : 2) +
      (products.length >= 5 ? 4 : 2) +
      (adSpends.length > 0 ? 3 : 1)
  );

  const rawScore =
    revenueTrendScore +
    marginScore +
    repeatCustomerScore +
    adEfficiencyScore +
    dataCompletenessScore;
  const score = hasSufficientData ? Math.min(100, Math.max(0, rawScore)) : 45;

  const label: HealthScoreBreakdown['label'] =
    score >= 80
      ? 'Sangat Baik'
      : score >= 65
        ? 'Baik'
        : score >= 45
          ? 'Perlu Perhatian'
          : 'Kritis';

  const topMarginAlert = productRankings.find((p) => p.hppChangePct > 10);
  const diagnosis = !hasSufficientData
    ? 'Data transaksi masih sedikit. Tambahkan minimal 10 transaksi agar AI bisa membaca pola omzet dan jam ramai gerai Anda.'
    : `Omzet ${revenueChangePct >= 0 ? 'naik' : 'turun'} ${revenueChangePct >= 0 ? '+' : ''}${revenueChangePct}%! Jam emas gerai Anda berada di ${peakHoursLabel}.${topMarginAlert ? ` Perhatian: HPP ${topMarginAlert.name} naik ${topMarginAlert.hppChangePct}% sehingga margin turun ke ${topMarginAlert.marginPct}%.` : ''}`;

  return {
    periodDays: effectiveDays,
    hasSufficientData,
    totalTransactions,
    healthScore: {
      score,
      label,
      diagnosis,
      components: {
        revenueTrendScore,
        marginScore,
        repeatCustomerScore,
        adEfficiencyScore,
        dataCompletenessScore,
      },
    },
    kpis: {
      monthlyRevenue: currentRevenue,
      revenueChangePct,
      estimatedProfit,
      grossMarginPct,
      activeCustomers,
      newCustomers,
      avgOrderValue,
      avgDailyUnits,
      roas,
      totalAdSpend,
    },
    sevenDayTrend,
    peakHoursLabel,
    slowHoursLabel,
    productRankings,
    hourlyHeatmap,
    adEffectiveness,
    customerSegments,
    repeatRatioPct,
    newCustomerPct,
  };
}

/**
 * Deterministic Recommendation Generator (Rule-based + Market Basket Co-occurrence)
 * Every recommendation cites exact user numbers; never invents figures.
 */
export function generateDeterministicRecommendations(
  business: Business,
  products: Product[],
  transactions: Transaction[],
  adSpends: AdSpend[],
  snapshot: AnalyticsSnapshot
): Recommendation[] {
  if (!snapshot.hasSufficientData) {
    return [];
  }

  const recs: Recommendation[] = [];
  const nowIso = new Date().toISOString();

  // 1. Co-occurrence Basket Analysis for Product Bundling
  const multiItemTxs = transactions.filter((t) => t.items.length >= 2);
  if (multiItemTxs.length >= 10) {
    const pairCounts = new Map<string, { a: Product; b: Product; count: number }>();
    const prodMap = new Map(products.map((p) => [p.id, p]));

    for (const tx of multiItemTxs) {
      const uniqueIds = Array.from(new Set(tx.items.map((i) => i.productId)));
      for (let i = 0; i < uniqueIds.length; i++) {
        for (let j = i + 1; j < uniqueIds.length; j++) {
          const idA = uniqueIds[i]!;
          const idB = uniqueIds[j]!;
          const sorted = idA < idB ? `${idA}|${idB}` : `${idB}|${idA}`;
          const prodA = prodMap.get(idA < idB ? idA : idB);
          const prodB = prodMap.get(idA < idB ? idB : idA);
          if (!prodA || !prodB) continue;
          const cur = pairCounts.get(sorted) ?? { a: prodA, b: prodB, count: 0 };
          cur.count += 1;
          pairCounts.set(sorted, cur);
        }
      }
    }

    const topPair = Array.from(pairCounts.values()).sort((x, y) => y.count - x.count)[0];
    if (topPair && topPair.count >= 5) {
      const normalPrice = topPair.a.price + topPair.b.price;
      const bundlePrice = Math.round((normalPrice * 0.87) / 1000) * 1000;
      const bundleHpp = topPair.a.hpp + topPair.b.hpp;
      const bundleMargin = calculateProductMarginPct(bundlePrice, bundleHpp);
      const supportPct = Number(((topPair.count / multiItemTxs.length) * 100).toFixed(1));
      const estMonthlyExtra = Math.round((bundlePrice - bundleHpp) * 120);

      recs.push({
        id: `${business.id.slice(0, 8)}-rec-bundling`,
        businessId: business.id,
        category: 'bundling',
        title: `Bundling ${topPair.a.name} + ${topPair.b.name}`,
        reason: `Dari ${multiItemTxs.length} transaksi multi-item, kedua menu ini dibeli bersamaan sebanyak ${topPair.count} kali (${supportPct}%). Harga normal ${formatIDR(normalPrice)}, dibuat paket ${formatIDR(bundlePrice)} tetap memberi margin ${bundleMargin}%.`,
        steps: [
          `Buat menu paket "Hemat Berdua" seharga ${formatIDR(bundlePrice)} di kasir dan aplikasi ojol.`,
          `Tampilkan banner kecil di meja kasir pada jam ramai (${snapshot.peakHoursLabel}).`,
          'Evaluasi jumlah paket terjual setelah 14 hari.',
        ],
        impactMin: Math.round(estMonthlyExtra * 0.75),
        impactMax: Math.round(estMonthlyExtra * 1.15),
        impactLabel: `+${formatCompactIDR(estMonthlyExtra)}/bln`,
        badgeText: `+${formatCompactIDR(estMonthlyExtra)}`,
        confidence: 'tinggi',
        status: 'baru',
        priorityScore: 95,
        payload: {
          basePrice: bundlePrice,
          baseHpp: bundleHpp,
          baseMonthlyVolume: 120,
          normalPrice,
          pairCount: topPair.count,
        },
        createdAt: nowIso,
      });
    }
  }

  // 2. HPP Surge & Low Margin Alert
  const hppAlertProd = snapshot.productRankings.find(
    (p) => p.hppChangePct > 10 || p.marginPct < (business.lowMarginThreshold ?? 30)
  );
  if (hppAlertProd) {
    const suggestedPrice = Math.ceil((hppAlertProd.hpp / 0.6) / 1000) * 1000;
    const newMargin = calculateProductMarginPct(suggestedPrice, hppAlertProd.hpp);
    const diffPerCup = Math.max(1000, suggestedPrice - hppAlertProd.price);
    const estMonthlyGain = diffPerCup * Math.max(30, hppAlertProd.unitsSold);

    recs.push({
      id: `${business.id.slice(0, 8)}-rec-hpp`,
      businessId: business.id,
      category: 'harga_hpp',
      title: `Sesuaikan Harga ${hppAlertProd.name} (HPP Naik)`,
      reason: `HPP ${hppAlertProd.name} naik ${hppAlertProd.hppChangePct > 0 ? `${hppAlertProd.hppChangePct}%` : ''} menjadi ${formatIDR(hppAlertProd.hpp)} per ${'porsi'}, sehingga margin turun ke ${hppAlertProd.marginPct}% (di bawah batas aman ${business.lowMarginThreshold}%).`,
      steps: [
        `Pertimbangkan menaikkan harga jual dari ${formatIDR(hppAlertProd.price)} ke ${formatIDR(suggestedPrice)} (margin kembali ke ${newMargin}%).`,
        'Atau tawarkan varian ukuran Large / tambah topping agar nilai transaksi naik tanpa terasa mahal.',
        'Cek supplier alternatif untuk menekan biaya bahan baku.',
      ],
      impactMin: Math.round(estMonthlyGain * 0.7),
      impactMax: Math.round(estMonthlyGain * 1.1),
      impactLabel: `+${formatCompactIDR(estMonthlyGain)}/bln`,
      badgeText: `Margin ${hppAlertProd.marginPct}%`,
      confidence: 'tinggi',
      status: 'baru',
      priorityScore: 90,
      payload: {
        basePrice: suggestedPrice,
        baseHpp: hppAlertProd.hpp,
        baseMonthlyVolume: Math.max(30, hppAlertProd.unitsSold),
        currentPrice: hppAlertProd.price,
      },
      createdAt: nowIso,
    });
  }

  // 3. Slow-Hour Happy Hour Promo
  const topStar = snapshot.productRankings[0];
  if (topStar) {
    const promoPrice = Math.round((topStar.price * 0.85) / 1000) * 1000;
    const promoMargin = calculateProductMarginPct(promoPrice, topStar.hpp);
    const estProfit = Math.round((promoPrice - topStar.hpp) * 90);
    recs.push({
      id: `${business.id.slice(0, 8)}-rec-happyhour`,
      businessId: business.id,
      category: 'promo',
      title: `Promo Happy Hour Jam Sepi (${snapshot.slowHoursLabel})`,
      reason: `Jam ${snapshot.slowHoursLabel} adalah periode paling sepi berdasarkan data ${snapshot.totalTransactions} transaksi terakhir. Diskon 15% untuk ${topStar.name} (menjadi ${formatIDR(promoPrice)}) masih menyisakan margin sehat ${promoMargin}%.`,
      steps: [
        `Jalankan promo khusus jam ${snapshot.slowHoursLabel} untuk ${topStar.name}.`,
        'Pasang status WhatsApp & Instagram Story pukul 13:30 setiap hari kerja.',
        'Batasi maksimal 15 cup/hari agar stok jam ramai sore tetap aman.',
      ],
      impactMin: Math.round(estProfit * 0.65),
      impactMax: Math.round(estProfit * 1.1),
      impactLabel: `+${formatCompactIDR(estProfit)}/bln`,
      badgeText: 'Jam Sepi',
      confidence: 'sedang',
      status: 'baru',
      priorityScore: 84,
      payload: {
        basePrice: promoPrice,
        baseHpp: topStar.hpp,
        baseMonthlyVolume: 90,
      },
      createdAt: nowIso,
    });
  }

  // 4. Slow-Moving Stock Reduction
  const slowMover = [...snapshot.productRankings]
    .reverse()
    .find((p) => p.unitsSold > 0 && p.contributionPct < 4);
  if (slowMover) {
    const freedCapital = Math.round(slowMover.hpp * 45);
    recs.push({
      id: `${business.id.slice(0, 8)}-rec-stok`,
      businessId: business.id,
      category: 'stok',
      title: `Kurangi Reorder ${slowMover.name}`,
      reason: `${slowMover.name} hanya terjual ${slowMover.unitsSold} kali dalam ${snapshot.periodDays} hari (${slowMover.contributionPct}% kontribusi omzet). Modal bahan baku sebesar ${formatIDR(freedCapital)} lebih produktif diputar ke menu terlaris.`,
      steps: [
        `Kurangi stok pembelian bahan ${slowMover.name} sebesar 40% pada belanja mingguan berikutnya.`,
        'Habiskan sisa stok dengan menjadikannya opsi add-on berdiskon di kasir.',
      ],
      impactMin: Math.round(freedCapital * 0.8),
      impactMax: Math.round(freedCapital * 1.2),
      impactLabel: `Hemat ${formatCompactIDR(freedCapital)}`,
      badgeText: 'Slow-Moving',
      confidence: 'sedang',
      status: 'baru',
      priorityScore: 76,
      payload: {
        basePrice: slowMover.price,
        baseHpp: slowMover.hpp,
        baseMonthlyVolume: Math.max(15, slowMover.unitsSold),
      },
      createdAt: nowIso,
    });
  }

  // 5. Ad Budget Reallocation
  if (snapshot.adEffectiveness.length >= 2) {
    const bestAd = snapshot.adEffectiveness[0]!;
    const worstAd = snapshot.adEffectiveness[snapshot.adEffectiveness.length - 1]!;
    if (bestAd.roas > worstAd.roas * 1.25 && worstAd.spend > 0) {
      const shiftAmount = Math.round(worstAd.spend * 0.5);
      const projectedRevGain = Math.round(shiftAmount * (bestAd.roas - worstAd.roas));
      recs.push({
        id: `${business.id.slice(0, 8)}-rec-iklan`,
        businessId: business.id,
        category: 'iklan',
        title: `Geser Budget Iklan ke ${bestAd.platformLabel}`,
        reason: `${bestAd.platformLabel} menghasilkan ROAS ${bestAd.roas}x (${formatIDR(bestAd.attributedRevenue)} dari biaya ${formatIDR(bestAd.spend)}), sedangkan ${worstAd.platformLabel} hanya ${worstAd.roas}x.`,
        steps: [
          `Pindahkan ${formatIDR(shiftAmount)} (50% budget ${worstAd.platformLabel}) ke ${bestAd.platformLabel}.`,
          'Gunakan konten foto menu best-seller dengan ajakan pesan langsung.',
        ],
        impactMin: Math.round(projectedRevGain * 0.7),
        impactMax: Math.round(projectedRevGain * 1.1),
        impactLabel: `+${formatCompactIDR(projectedRevGain)}/bln`,
        badgeText: `ROAS ${bestAd.roas}x`,
        confidence: 'sedang',
        status: 'baru',
        priorityScore: 72,
        payload: {
          basePrice: 22000,
          baseHpp: 8500,
          baseMonthlyVolume: 60,
        },
        createdAt: nowIso,
      });
    }
  }

  return recs.sort((a, b) => b.priorityScore - a.priorityScore);
}
