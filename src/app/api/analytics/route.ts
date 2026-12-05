import { NextResponse } from 'next/server';
import { requireBusinessContext } from '@/lib/server/api-helpers';
import { computeAnalyticsSnapshot } from '@/lib/analytics/engine';
import { hasPlanFeature } from '@/lib/security/plans';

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

  return NextResponse.json({
    business: ctx.business,
    snapshot: {
      ...snapshot,
      // Server-side plan gating: mask deep ad & segment strategy details on Free plan
      adEffectiveness: canAccessDeep ? snapshot.adEffectiveness : [],
      customerSegments: canAccessDeep
        ? snapshot.customerSegments
        : snapshot.customerSegments.map((s) => ({
            ...s,
            strategy: 'Upgrade ke Premium untuk melihat strategi per segmen pelanggan.',
          })),
    },
    deepAnalyticsUnlocked: canAccessDeep,
  });
}
