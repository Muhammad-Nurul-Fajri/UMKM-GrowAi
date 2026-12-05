import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { requireBusinessContext } from '@/lib/server/api-helpers';
import { appendAuditLog, persistStore } from '@/lib/server/store';
import { memberInviteSchema } from '@/lib/validation/schemas';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const businessId = searchParams.get('businessId') ?? '';
  const ctx = await requireBusinessContext(businessId, ['owner', 'admin', 'kasir']);
  if (ctx.error || !ctx.state) return ctx.error!;

  const members = ctx.state.members.filter((m) => m.businessId === businessId);
  return NextResponse.json({ members });
}

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Format JSON tidak valid.' }, { status: 400 });
  }

  const parsed = memberInviteSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Data anggota tim tidak valid.' },
      { status: 400 }
    );
  }

  const ctx = await requireBusinessContext(
    parsed.data.businessId,
    ['owner', 'admin'],
    'multi_outlet'
  );
  if (ctx.error || !ctx.state || !ctx.user) return ctx.error!;

  // Admin Gerai can only invite Kasir; only Owner can assign Admin Gerai or Owner roles
  if (ctx.role === 'admin' && parsed.data.role !== 'kasir') {
    return NextResponse.json(
      { error: 'Admin Gerai hanya dapat menambahkan anggota dengan peran Kasir.' },
      { status: 403 }
    );
  }

  const existing = ctx.state.members.find(
    (m) => m.businessId === parsed.data.businessId && m.email === parsed.data.email
  );
  if (existing) {
    return NextResponse.json({ error: 'Email tersebut sudah terdaftar di tim.' }, { status: 409 });
  }

  const matchedUser = ctx.state.users.find((u) => u.email === parsed.data.email);
  const member = {
    id: crypto.randomUUID(),
    businessId: parsed.data.businessId,
    userId: matchedUser?.id,
    name: parsed.data.name,
    email: parsed.data.email,
    role: parsed.data.role,
    status: matchedUser ? ('aktif' as const) : ('menunggu' as const),
    createdAt: new Date().toISOString(),
  };

  ctx.state.members.push(member);
  appendAuditLog(
    ctx.state,
    ctx.user.id,
    'TEAM_MEMBER_ADDED',
    `Menambahkan ${member.email} sebagai ${member.role}`,
    parsed.data.businessId
  );
  persistStore(ctx.state);

  return NextResponse.json({ member }, { status: 201 });
}
