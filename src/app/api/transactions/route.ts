import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { requireBusinessContext } from '@/lib/server/api-helpers';
import { appendAuditLog, persistStore, refreshBusinessRecommendations } from '@/lib/server/store';
import { eodSummarySchema, transactionCreateSchema } from '@/lib/validation/schemas';
import type { Transaction, TransactionItem } from '@/types/domain';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const businessId = searchParams.get('businessId') ?? '';
  const limit = Math.min(200, Math.max(1, Number(searchParams.get('limit') ?? 50)));

  const ctx = await requireBusinessContext(businessId, ['owner', 'admin', 'kasir']);
  if (ctx.error || !ctx.state) return ctx.error!;

  const transactions = ctx.state.transactions
    .filter((t) => t.businessId === businessId)
    .slice(0, limit);

  return NextResponse.json({ transactions });
}

export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'Format JSON tidak valid.' }, { status: 400 });
  }

  const mode = body.mode === 'eod_summary' ? 'eod_summary' : 'kasir';
  const businessId = String(body.businessId ?? '');
  const ctx = await requireBusinessContext(businessId, ['owner', 'admin', 'kasir']);
  if (ctx.error || !ctx.state || !ctx.user) return ctx.error!;

  const products = ctx.state.products.filter((p) => p.businessId === businessId && p.active);
  const prodMap = new Map(products.map((p) => [p.id, p]));
  const now = new Date().toISOString();

  if (mode === 'eod_summary') {
    const parsed = eodSummarySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Ringkasan tutup hari tidak valid.' },
        { status: 400 }
      );
    }

    const topProduct = prodMap.get(parsed.data.topProductId);
    if (!topProduct) {
      return NextResponse.json({ error: 'Produk terlaris tidak ditemukan.' }, { status: 404 });
    }

    const avgRatio = topProduct.price > 0 ? topProduct.hpp / topProduct.price : 0.4;
    const estHpp = Math.round(parsed.data.totalRevenue * avgRatio);
    const txId = crypto.randomUUID();
    const tx: Transaction = {
      id: txId,
      businessId,
      occurredAt: `${parsed.data.date}T18:00:00+07:00`,
      channel: parsed.data.channel,
      paymentMethod: parsed.data.paymentMethod,
      total: parsed.data.totalRevenue,
      totalHpp: estHpp,
      customerKey: `eod-${parsed.data.date}`,
      isNewCustomer: false,
      source: 'eod_summary',
      items: [
        {
          id: crypto.randomUUID(),
          transactionId: txId,
          productId: topProduct.id,
          productName: topProduct.name,
          qty: parsed.data.orderCount,
          unitPrice: Math.round(parsed.data.totalRevenue / parsed.data.orderCount),
          unitHpp: Math.round(estHpp / parsed.data.orderCount),
          subtotal: parsed.data.totalRevenue,
        },
      ],
      createdAt: now,
    };

    ctx.state.transactions.unshift(tx);
    refreshBusinessRecommendations(ctx.state, businessId);
    appendAuditLog(
      ctx.state,
      ctx.user.id,
      'EOD_SUMMARY_ADDED',
      `Input ringkasan harian Rp ${parsed.data.totalRevenue}`,
      businessId
    );
    persistStore(ctx.state);
    return NextResponse.json({ transaction: tx }, { status: 201 });
  }

  // Standard 1-handed Kasir entry
  const parsed = transactionCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Data transaksi tidak valid.' },
      { status: 400 }
    );
  }

  const txId = crypto.randomUUID();
  const items: TransactionItem[] = [];
  for (const itemInput of parsed.data.items) {
    const product = prodMap.get(itemInput.productId);
    if (!product) {
      return NextResponse.json(
        { error: `Produk tidak ditemukan: ${itemInput.productId}` },
        { status: 404 }
      );
    }
    const unitPrice = itemInput.unitPrice ?? product.price;
    items.push({
      id: crypto.randomUUID(),
      transactionId: txId,
      productId: product.id,
      productName: product.name,
      qty: itemInput.qty,
      unitPrice,
      unitHpp: product.hpp,
      subtotal: unitPrice * itemInput.qty,
    });
  }

  const total = items.reduce((s, i) => s + i.subtotal, 0);
  const totalHpp = items.reduce((s, i) => s + i.unitHpp * i.qty, 0);

  const tx: Transaction = {
    id: txId,
    businessId,
    occurredAt: new Date(parsed.data.occurredAt).toISOString(),
    channel: parsed.data.channel,
    paymentMethod: parsed.data.paymentMethod,
    total,
    totalHpp,
    customerKey: `cust-manual-${Date.now() % 1000}`,
    isNewCustomer: parsed.data.isNewCustomer,
    source: 'kasir',
    items,
    createdAt: now,
  };

  ctx.state.transactions.unshift(tx);
  refreshBusinessRecommendations(ctx.state, businessId);
  persistStore(ctx.state);

  return NextResponse.json({ transaction: tx }, { status: 201 });
}
