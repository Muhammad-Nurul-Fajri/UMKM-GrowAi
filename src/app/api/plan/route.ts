import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { requireBusinessContext } from '@/lib/server/api-helpers';
import { appendAuditLog, persistStore, updateBusinessPlan } from '@/lib/server/store';
import { planUpgradeSchema } from '@/lib/validation/schemas';
import { PLAN_CATALOG } from '@/lib/security/plans';

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Format JSON tidak valid.' }, { status: 400 });
  }

  const parsed = planUpgradeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Permintaan paket tidak valid.' },
      { status: 400 }
    );
  }

  const ctx = await requireBusinessContext(parsed.data.businessId, ['owner']);
  if (ctx.error || !ctx.state || !ctx.user) return ctx.error!;

  const planInfo = PLAN_CATALOG[parsed.data.targetPlan];
  // Structured checkout payload ready for Midtrans Snap / Xendit Invoice webhook replacement
  const mockPaymentInvoice = {
    invoiceId: `INV-UGAI-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
    provider: 'mock_checkout',
    paymentChannel: parsed.data.paymentChannel,
    amountIdr: planInfo.priceMonthly,
    status: 'SETTLED_MOCK',
    settledAt: new Date().toISOString(),
  };

  const updated = updateBusinessPlan(ctx.state, parsed.data.businessId, parsed.data.targetPlan);
  appendAuditLog(
    ctx.state,
    ctx.user.id,
    'PLAN_CHANGED',
    `Paket diubah ke ${planInfo.name} via ${parsed.data.paymentChannel} (${mockPaymentInvoice.invoiceId})`,
    parsed.data.businessId
  );
  persistStore(ctx.state);

  return NextResponse.json({
    business: updated,
    invoice: mockPaymentInvoice,
  });
}
