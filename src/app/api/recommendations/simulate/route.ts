import { NextResponse } from 'next/server';
import { requireBusinessContext } from '@/lib/server/api-helpers';
import { refreshBusinessRecommendations } from '@/lib/server/store';
import { simulationSchema } from '@/lib/validation/schemas';
import { calculateProductMarginPct } from '@/lib/analytics/engine';

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Format JSON tidak valid.' }, { status: 400 });
  }

  const parsed = simulationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Parameter simulasi tidak valid.' },
      { status: 400 }
    );
  }

  // Strictly enforce Premium+ on server-side for Simulasi Dampak
  const ctx = await requireBusinessContext(
    parsed.data.businessId,
    ['owner', 'admin'],
    'impact_simulation'
  );
  if (ctx.error || !ctx.state) return ctx.error!;

  const recs = refreshBusinessRecommendations(ctx.state, parsed.data.businessId);
  const rec = recs.find((r) => r.id === parsed.data.recommendationId);
  if (!rec) {
    return NextResponse.json({ error: 'Rekomendasi tidak ditemukan.' }, { status: 404 });
  }

  const basePrice = Number(rec.payload.basePrice ?? 25000);
  const baseHpp = Number(rec.payload.baseHpp ?? 10000);

  const adjustedPrice = Math.round(
    basePrice * (1 + parsed.data.priceChangePct / 100) * (1 - parsed.data.discountPct / 100)
  );
  const unitMargin = adjustedPrice - baseHpp;
  const projectedMarginPct = calculateProductMarginPct(adjustedPrice, baseHpp);
  const totalUnits = parsed.data.expectedDailyUnits * parsed.data.durationDays;
  const projectedRevenue = adjustedPrice * totalUnits;
  const projectedGrossProfit = unitMargin * totalUnits;
  const promoSetupCost = 150_000;
  const breakEvenUnits = unitMargin > 0 ? Math.ceil(promoSetupCost / unitMargin) : null;

  return NextResponse.json({
    simulation: {
      adjustedPrice,
      baseHpp,
      projectedMarginPct,
      projectedRevenue,
      projectedGrossProfit,
      breakEvenUnits,
      disclaimer:
        'Perkiraan, bukan jaminan. Hasil aktual bergantung pada daya beli pelanggan dan konsistensi eksekusi.',
    },
  });
}
