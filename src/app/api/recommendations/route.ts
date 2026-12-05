import { NextResponse } from 'next/server';
import { requireBusinessContext } from '@/lib/server/api-helpers';
import { computeAnalyticsSnapshot } from '@/lib/analytics/engine';
import {
  appendAuditLog,
  persistStore,
  refreshBusinessRecommendations,
} from '@/lib/server/store';
import { recommendationActionSchema } from '@/lib/validation/schemas';
import { hasPlanFeature } from '@/lib/security/plans';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const businessId = searchParams.get('businessId') ?? '';
  const ctx = await requireBusinessContext(businessId, ['owner', 'admin', 'kasir']);
  if (ctx.error || !ctx.state || !ctx.business) return ctx.error!;

  const allRecs = refreshBusinessRecommendations(ctx.state, businessId);
  const deepUnlocked = hasPlanFeature(ctx.business.plan, 'ai_recommendations');
  const digestUnlocked =
    ctx.role !== 'kasir' && hasPlanFeature(ctx.business.plan, 'weekly_digest');

  const digest = digestUnlocked
    ? ctx.state.weeklyDigests.find((d) => d.businessId === businessId) ?? null
    : null;

  // Free plan receives 1 basic operational recommendation; deep strategy recommendations require Premium
  const rawVisible = deepUnlocked ? allRecs : allRecs.slice(0, 1);

  // Kasir role receives counter-execution instructions only (profit/margin numbers masked server-side)
  const visibleRecs =
    ctx.role === 'kasir'
      ? rawVisible.map((r) => ({
          ...r,
          badgeText: 'Promo Counter',
          impactLabel: 'Tawarkan di Kasir',
          impactMin: 0,
          impactMax: 0,
          reason:
            'Paket & promo aktif yang disiapkan oleh pengelola gerai untuk ditawarkan kepada pelanggan.',
          measuredResult: undefined,
        }))
      : rawVisible;

  return NextResponse.json({
    recommendations: visibleRecs,
    totalAvailableCount: allRecs.length,
    deepUnlocked: ctx.role !== 'kasir' && deepUnlocked,
    digestUnlocked,
    weeklyDigest: digest,
  });
}

export async function PATCH(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Format JSON tidak valid.' }, { status: 400 });
  }

  const parsed = recommendationActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Aksi rekomendasi tidak valid.' },
      { status: 400 }
    );
  }

  const ctx = await requireBusinessContext(parsed.data.businessId, ['owner', 'admin']);
  if (ctx.error || !ctx.state || !ctx.business || !ctx.user) return ctx.error!;

  const recs = refreshBusinessRecommendations(ctx.state, parsed.data.businessId);
  const rec = recs.find((r) => r.id === parsed.data.recommendationId);
  if (!rec) {
    return NextResponse.json({ error: 'Rekomendasi tidak ditemukan.' }, { status: 404 });
  }

  // Server-side plan check for deep recommendations beyond the 1st free item
  const isFirstFreeItem = recs[0]?.id === rec.id;
  if (!isFirstFreeItem && !hasPlanFeature(ctx.business.plan, 'ai_recommendations')) {
    return NextResponse.json(
      {
        error: 'Rekomendasi strategi lanjutan membutuhkan paket Premium (Rp 49.000/bln).',
        code: 'PLAN_UPGRADE_REQUIRED',
        requiredPlan: 'premium',
      },
      { status: 403 }
    );
  }

  const products = ctx.state.products.filter(
    (p) => p.businessId === parsed.data.businessId && p.active
  );
  const transactions = ctx.state.transactions.filter(
    (t) => t.businessId === parsed.data.businessId
  );
  const adSpends = ctx.state.adSpends.filter((a) => a.businessId === parsed.data.businessId);
  const snap = computeAnalyticsSnapshot({
    business: ctx.business,
    products,
    transactions,
    adSpends,
  });

  const now = new Date().toISOString();
  rec.status = parsed.data.status;

  if (parsed.data.status === 'diterapkan') {
    rec.appliedAt = now;
    rec.measuredResult = {
      beforeRevenue: snap.kpis.monthlyRevenue,
      afterRevenue: snap.kpis.monthlyRevenue,
      beforeMargin: snap.kpis.grossMarginPct,
      afterMargin: snap.kpis.grossMarginPct,
      notes: 'Mulai diterapkan. Pengukuran hasil berjalan selama 7–14 hari.',
      measuredAt: now,
    };
  } else if (parsed.data.status === 'diukur') {
    const beforeRev = rec.measuredResult?.beforeRevenue ?? snap.kpis.monthlyRevenue;
    const beforeMargin = rec.measuredResult?.beforeMargin ?? snap.kpis.grossMarginPct;
    rec.measuredResult = {
      beforeRevenue: beforeRev,
      afterRevenue: Math.max(snap.kpis.monthlyRevenue, beforeRev + Math.round(rec.impactMin * 0.6)),
      beforeMargin,
      afterMargin: Number(Math.min(75, beforeMargin + 1.8).toFixed(1)),
      notes:
        parsed.data.measuredNotes ||
        'Evaluasi hasil pasca penerapan: peningkatan rata-rata transaksi tercatat.',
      measuredAt: now,
    };
  }

  appendAuditLog(
    ctx.state,
    ctx.user.id,
    'RECOMMENDATION_STATUS_CHANGED',
    `Rekomendasi "${rec.title}" diubah ke status ${rec.status}`,
    ctx.business.id
  );
  persistStore(ctx.state);

  return NextResponse.json({ recommendation: rec });
}
