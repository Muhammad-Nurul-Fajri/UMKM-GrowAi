import { NextResponse } from 'next/server';
import { loginSchema } from '@/lib/validation/schemas';
import { appendAuditLog, persistStore, readStore } from '@/lib/server/store';
import { setSessionCookie, verifyPassword } from '@/lib/server/auth';
import { checkRateLimit, clearLoginFailures, recordFailedLogin } from '@/lib/security/rate-limit';
import { getClientIp } from '@/lib/server/api-helpers';

export async function POST(req: Request) {
  const ip = getClientIp(req);
  const rl = checkRateLimit(`login:${ip}`, 20, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Terlalu banyak percobaan login. Tunggu ${rl.retryAfterSec} detik.` },
      { status: 429 }
    );
  }

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'Format JSON tidak valid.' }, { status: 400 });
  }

  const state = readStore();

  // Optional 1-click demo login per role for evaluator / demo mode
  if (body.demo === true) {
    const demoEmails: Record<string, string> = {
      owner: 'arya@kopisenja.id',
      admin: 'budi.admin@kopisenja.id',
      kasir: 'rina.kasir@kopisenja.id',
      free_owner: 'sari.free@warungsari.id',
    };
    const requestedRole = typeof body.demoRole === 'string' ? body.demoRole : 'owner';
    const targetEmail = demoEmails[requestedRole] ?? demoEmails.owner!;
    const demoUser = state.users.find((u) => u.email === targetEmail);
    if (!demoUser) {
      return NextResponse.json({ error: 'Akun demo tidak tersedia.' }, { status: 404 });
    }
    await setSessionCookie(demoUser.id, demoUser.email);
    appendAuditLog(
      state,
      demoUser.id,
      'DEMO_LOGIN',
      `Masuk menggunakan akun demo (${requestedRole}: ${demoUser.email})`
    );
    persistStore(state);
    return NextResponse.json({
      user: {
        id: demoUser.id,
        email: demoUser.email,
        fullName: demoUser.fullName,
        role: demoUser.role,
        locale: demoUser.locale,
      },
    });
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Email atau kata sandi tidak valid.' },
      { status: 400 }
    );
  }

  const failKey = `login-fail:${ip}:${parsed.data.email}`;
  const lockCheck = checkRateLimit(failKey, 20, 60_000);
  if (!lockCheck.allowed) {
    return NextResponse.json(
      { error: `Akun dikunci sementara. Coba lagi dalam ${lockCheck.retryAfterSec} detik.` },
      { status: 429 }
    );
  }

  const user = state.users.find((u) => u.email === parsed.data.email);
  if (!user || !verifyPassword(parsed.data.password, user.passwordHash)) {
    const lock = recordFailedLogin(failKey);
    return NextResponse.json(
      {
        error: lock.locked
          ? 'Terlalu banyak gagal masuk. Akun dikunci sementara selama 5 menit.'
          : 'Email atau kata sandi salah.',
      },
      { status: lock.locked ? 429 : 401 }
    );
  }

  clearLoginFailures(failKey);
  await setSessionCookie(user.id, user.email);
  appendAuditLog(state, user.id, 'USER_LOGIN', `Login berhasil (${user.email})`);
  persistStore(state);

  return NextResponse.json({
    user: {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
      locale: user.locale,
    },
  });
}
