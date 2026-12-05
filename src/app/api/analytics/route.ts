import { NextResponse } from 'next/server';
import { requireBusinessContext } from '@/lib/server/api-helpers';
import { computeAnalyticsSnapshot } from '@/lib/analytics/engine';
import { hasPlanFeature } from '@/lib/security/plans';
import type { AnalyticsSnapshot } from '@/types/domain';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const businessId = searchParams.get('businessId') ?? '';
  const periodDays = Math.min(365, Math.max(1, Number(searchParams.get('days') ?? 30)));
  const customStart = searchParams.get('start') ?? undefined;
  const customEnd = searchParams.get('end') ?? undefined;

  const ctx = await requireBusinessContext(businessId, ['owner', 'admin', 'kasir']);
  if (ctx.error || !ctx.state || !ctx.business) return ctx.error!;

  const products = ctx.state.products.filter((p) => p.businessId === businessId && p.active);
  const transactions = ctx.state.transactions.filter((t) => t.businessId === businessId);
  const adSpends = ctx.state.adSpends.filter((a) => a.businessId === businessId);

  const snapshot = computeAnalyticsSnapshot({
    business: ctx.business,
    products,
    transactions,
    adSpends,
    periodDays,
    customStart,
    customEnd,
  });

  const canAccessDeep = hasPlanFeature(ctx.business.plan, 'deep_analytics');
  const isKasir = ctx.role === 'kasir';

  const maskedSnapshot: AnalyticsSnapshot = isKasir
    ? {
        ...snapshot,
        kpis: {
          ...snapshot.kpis,
          estimatedProfit: 0,
          grossMarginPct: 0,
          roas: 0,
          totalAdSpend: 0,
        },
        productRankings: snapshot.productRankings.map((p) => ({
          ...p,
          hpp: 0,
          previousHpp: undefined,
          hppChangePct: 0,
          profit: 0,
          marginPct: 0,
        })),
        adEffectiveness: [],
        customerSegments: snapshot.customerSegments.map((s) => ({
          ...s,
          strategy: 'Strategi segmen dikelola oleh Admin Gerai & Pemilik.',
        })),
      }
    : {
        ...snapshot,
        // Server-side plan gating: mask deep ad & segment strategy details on Free plan
        adEffectiveness: canAccessDeep ? snapshot.adEffectiveness : [],
        customerSegments: canAccessDeep
          ? snapshot.customerSegments
          : snapshot.customerSegments.map((s) => ({
              ...s,
              strategy: 'Upgrade ke Premium untuk melihat strategi per segmen pelanggan.',
            })),
      };

  return NextResponse.json({
    business: ctx.business,
    role: ctx.role,
    snapshot: maskedSnapshot,
    deepAnalyticsUnlocked: !isKasir && canAccessDeep,
  });
}
