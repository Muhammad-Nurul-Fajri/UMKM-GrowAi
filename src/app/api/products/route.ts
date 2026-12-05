import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireBusinessContext } from '@/lib/server/api-helpers';
import { persistStore, refreshBusinessRecommendations } from '@/lib/server/store';
import { productSchema } from '@/lib/validation/schemas';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const businessId = searchParams.get('businessId') ?? '';
  const ctx = await requireBusinessContext(businessId, ['owner', 'admin', 'kasir']);
  if (ctx.error || !ctx.state) return ctx.error!;

  const products = ctx.state.products.filter((p) => p.businessId === businessId && p.active);
  return NextResponse.json({ products });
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

  const parsed = productSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Data produk tidak valid.' },
      { status: 400 }
    );
  }

  const now = new Date().toISOString();
  const product = {
    id: crypto.randomUUID(),
    businessId,
    name: parsed.data.name,
    category: parsed.data.category,
    price: parsed.data.price,
    hpp: parsed.data.hpp,
    previousHpp: parsed.data.hpp,
    hppUpdatedAt: now,
    stockQty: parsed.data.stockQty ?? 50,
    unit: parsed.data.unit,
    active: true,
    createdAt: now,
    updatedAt: now,
  };

  ctx.state.products.push(product);
  refreshBusinessRecommendations(ctx.state, businessId);
  persistStore(ctx.state);

  return NextResponse.json({ product }, { status: 201 });
}

const patchProductSchema = z.object({
  businessId: z.string().min(1),
  productId: z.string().min(1),
  price: z.coerce.number().min(0).max(100_000_000).optional(),
  hpp: z.coerce.number().min(0).max(100_000_000).optional(),
  stockQty: z.coerce.number().int().min(0).max(1_000_000).optional(),
  active: z.boolean().optional(),
});

export async function PATCH(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Format JSON tidak valid.' }, { status: 400 });
  }

  const parsed = patchProductSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Data produk tidak valid.' }, { status: 400 });
  }

  const ctx = await requireBusinessContext(parsed.data.businessId, ['owner', 'admin']);
  if (ctx.error || !ctx.state) return ctx.error!;

  const product = ctx.state.products.find(
    (p) => p.id === parsed.data.productId && p.businessId === parsed.data.businessId
  );
  if (!product) {
    return NextResponse.json({ error: 'Produk tidak ditemukan.' }, { status: 404 });
  }

  const now = new Date().toISOString();
  if (parsed.data.hpp !== undefined && parsed.data.hpp !== product.hpp) {
    product.previousHpp = product.hpp;
    product.hpp = parsed.data.hpp;
    product.hppUpdatedAt = now;
  }
  if (parsed.data.price !== undefined) product.price = parsed.data.price;
  if (parsed.data.stockQty !== undefined) product.stockQty = parsed.data.stockQty;
  if (parsed.data.active !== undefined) product.active = parsed.data.active;
  product.updatedAt = now;

  refreshBusinessRecommendations(ctx.state, parsed.data.businessId);
  persistStore(ctx.state);

  return NextResponse.json({ product });
}
