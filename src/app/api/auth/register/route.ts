import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { registerSchema } from '@/lib/validation/schemas';
import { appendAuditLog, persistStore, readStore } from '@/lib/server/store';
import { hashPassword, setSessionCookie } from '@/lib/server/auth';
import { checkRateLimit } from '@/lib/security/rate-limit';
import { getClientIp } from '@/lib/server/api-helpers';

export async function POST(req: Request) {
  const ip = getClientIp(req);
  const rl = checkRateLimit(`register:${ip}`, 10, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Terlalu banyak percobaan. Coba lagi dalam ${rl.retryAfterSec} detik.` },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Format JSON tidak valid.' }, { status: 400 });
  }

  const parsed = registerSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Data pendaftaran tidak valid.' },
      { status: 400 }
    );
  }

  const state = readStore();
  const exists = state.users.some((u) => u.email === parsed.data.email);
  if (exists) {
    return NextResponse.json({ error: 'Email sudah terdaftar. Silakan masuk.' }, { status: 409 });
  }

  const userId = crypto.randomUUID();
  const now = new Date().toISOString();
  const newUser = {
    id: userId,
    email: parsed.data.email,
    fullName: parsed.data.fullName,
    role: 'user' as const,
    locale: 'id' as const,
    consentAcceptedAt: now,
    createdAt: now,
    passwordHash: hashPassword(parsed.data.password),
  };

  state.users.push(newUser);
  appendAuditLog(state, userId, 'USER_REGISTERED', `Registrasi akun baru (${parsed.data.email})`);
  persistStore(state);

  await setSessionCookie(userId, newUser.email);

  return NextResponse.json(
    {
      user: {
        id: newUser.id,
        email: newUser.email,
        fullName: newUser.fullName,
        role: newUser.role,
        locale: newUser.locale,
      },
    },
    { status: 201 }
  );
}
