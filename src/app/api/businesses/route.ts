import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAuthenticatedUser, requireBusinessContext } from '@/lib/server/api-helpers';
import {
  appendAuditLog,
  listUserBusinesses,
  persistStore,
  seedBusinessWithDemoData,
} from '@/lib/server/store';
import { businessCreateSchema } from '@/lib/validation/schemas';
import type { Business } from '@/types/domain';

export async function GET() {
  const auth = await requireAuthenticatedUser();
  if (auth.error || !auth.user || !auth.state) return auth.error!;
  const businesses = listUserBusinesses(auth.state, auth.user.id);
  return NextResponse.json({ businesses });
}

export async function POST(req: Request) {
  const auth = await requireAuthenticatedUser();
  if (auth.error || !auth.user || !auth.state) return auth.error!;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Format JSON tidak valid.' }, { status: 400 });
  }

  const parsed = businessCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Data usaha tidak valid.' },
      { status: 400 }
    );
  }

  const now = new Date().toISOString();
  const business: Business = {
    id: crypto.randomUUID(),
    ownerId: auth.user.id,
    name: parsed.data.name,
    type: parsed.data.type,
    city: parsed.data.city,
    openHour: parsed.data.openHour,
    closeHour: parsed.data.closeHour,
    plan: 'free',
    isOpen: true,
    lowMarginThreshold: 30,
    createdAt: now,
    updatedAt: now,
  };

  auth.state.businesses.push(business);
  auth.state.members.push({
    id: crypto.randomUUID(),
    businessId: business.id,
    userId: auth.user.id,
    name: auth.user.fullName,
    email: auth.user.email,
    role: 'owner',
    status: 'aktif',
    createdAt: now,
  });

  if (parsed.data.seedDemoData) {
    seedBusinessWithDemoData(auth.state, business);
  }

  appendAuditLog(
    auth.state,
    auth.user.id,
    'BUSINESS_CREATED',
    `Membuat usaha "${business.name}" (demo=${parsed.data.seedDemoData})`,
    business.id
  );
  persistStore(auth.state);

  return NextResponse.json({ business }, { status: 201 });
}

const patchSchema = z.object({
  businessId: z.string().min(1),
  name: z.string().trim().min(2).max(120).optional(),
  city: z.string().trim().min(2).max(80).optional(),
  openHour: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  closeHour: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  isOpen: z.boolean().optional(),
  lowMarginThreshold: z.coerce.number().min(5).max(80).optional(),
  seedDemoData: z.boolean().optional(),
});

export async function PATCH(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Format JSON tidak valid.' }, { status: 400 });
  }

  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Data pembaruan tidak valid.' }, { status: 400 });
  }

  const ctx = await requireBusinessContext(parsed.data.businessId, ['owner', 'admin']);
  if (ctx.error || !ctx.business || !ctx.state || !ctx.user) return ctx.error!;

  const ownerOnlyRequested =
    parsed.data.name !== undefined ||
    parsed.data.city !== undefined ||
    parsed.data.lowMarginThreshold !== undefined ||
    parsed.data.seedDemoData !== undefined;

  if (ctx.role !== 'owner' && ownerOnlyRequested) {
    return NextResponse.json(
      {
        error:
          'Hanya Pemilik Usaha (Owner) yang dapat mengubah nama legal gerai, kota, atau batas margin.',
        code: 'ROLE_FORBIDDEN',
      },
      { status: 403 }
    );
  }

  if (parsed.data.name !== undefined) ctx.business.name = parsed.data.name;
  if (parsed.data.city !== undefined) ctx.business.city = parsed.data.city;
  if (parsed.data.openHour !== undefined) ctx.business.openHour = parsed.data.openHour;
  if (parsed.data.closeHour !== undefined) ctx.business.closeHour = parsed.data.closeHour;
  if (parsed.data.isOpen !== undefined) ctx.business.isOpen = parsed.data.isOpen;
  if (parsed.data.lowMarginThreshold !== undefined) {
    ctx.business.lowMarginThreshold = parsed.data.lowMarginThreshold;
  }
  if (parsed.data.seedDemoData) {
    const existingTx = ctx.state.transactions.filter((t) => t.businessId === ctx.business!.id);
    if (existingTx.length === 0) {
      seedBusinessWithDemoData(ctx.state, ctx.business);
    }
  }
  ctx.business.updatedAt = new Date().toISOString();
  appendAuditLog(
    ctx.state,
    ctx.user.id,
    'BUSINESS_UPDATED',
    `Memperbarui pengaturan usaha ${ctx.business.name}`,
    ctx.business.id
  );
  persistStore(ctx.state);

  return NextResponse.json({ business: ctx.business });
}
