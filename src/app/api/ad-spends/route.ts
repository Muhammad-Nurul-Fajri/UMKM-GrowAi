import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { requireBusinessContext } from '@/lib/server/api-helpers';
import { persistStore, refreshBusinessRecommendations } from '@/lib/server/store';
import { adSpendSchema } from '@/lib/validation/schemas';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const businessId = searchParams.get('businessId') ?? '';
  const ctx = await requireBusinessContext(businessId, ['owner', 'admin']);
  if (ctx.error || !ctx.state) return ctx.error!;

  const adSpends = ctx.state.adSpends.filter((a) => a.businessId === businessId);
  return NextResponse.json({ adSpends });
}

export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'Format JSON tidak valid.' }, { status: 400 });
  }

  const businessId = String(body.businessId ?? '');
  const ctx = await requireBusinessContext(businessId, ['owner', 'admin']);
  if (ctx.error || !ctx.state) return ctx.error!;

  const parsed = adSpendSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Data biaya iklan tidak valid.' },
      { status: 400 }
    );
  }

  const adSpend = {
    id: crypto.randomUUID(),
    businessId,
    platform: parsed.data.platform,
    amount: parsed.data.amount,
    attributedRevenue: parsed.data.attributedRevenue,
    customersAcquired: parsed.data.customersAcquired,
    periodStart: parsed.data.periodStart,
    periodEnd: parsed.data.periodEnd,
    notes: parsed.data.notes,
    createdAt: new Date().toISOString(),
  };

  ctx.state.adSpends.unshift(adSpend);
  refreshBusinessRecommendations(ctx.state, businessId);
  persistStore(ctx.state);

  return NextResponse.json({ adSpend }, { status: 201 });
}
