import { NextResponse } from 'next/server';
import { getSessionFromCookies } from '@/lib/server/auth';
import { getUserBusinessRole, readStore } from '@/lib/server/store';
import type { MemberRole } from '@/types/domain';
import { hasPlanFeature, type FeatureKey, requiredPlanForFeature } from '@/lib/security/plans';

export async function requireAuthenticatedUser() {
  const session = await getSessionFromCookies();
  if (!session) {
    return {
      error: NextResponse.json(
        { error: 'Sesi Anda telah berakhir. Silakan masuk kembali.' },
        { status: 401 }
      ),
      user: null,
    };
  }
  const state = readStore();
  const user = state.users.find((u) => u.id === session.userId);
  if (!user) {
    return {
      error: NextResponse.json(
        { error: 'Akun tidak ditemukan. Silakan masuk kembali.' },
        { status: 401 }
      ),
      user: null,
    };
  }
  return { error: null, user, state };
}

export async function requireBusinessContext(
  businessId: string,
  allowedRoles: MemberRole[] = ['owner', 'admin', 'kasir'],
  requiredFeature?: FeatureKey
) {
  const auth = await requireAuthenticatedUser();
  if (auth.error || !auth.user || !auth.state) {
    return { error: auth.error!, user: null, business: null, role: null, state: null };
  }

  const role = getUserBusinessRole(auth.state, auth.user.id, businessId);
  if (!role) {
    return {
      error: NextResponse.json(
        { error: 'Akses ditolak: Anda tidak memiliki izin pada usaha ini.' },
        { status: 403 }
      ),
      user: null,
      business: null,
      role: null,
      state: null,
    };
  }

  if (!allowedRoles.includes(role)) {
    return {
      error: NextResponse.json(
        { error: 'Peran Anda tidak memiliki izin untuk aksi ini.' },
        { status: 403 }
      ),
      user: null,
      business: null,
      role: null,
      state: null,
    };
  }

  const business = auth.state.businesses.find((b) => b.id === businessId);
  if (!business) {
    return {
      error: NextResponse.json({ error: 'Usaha tidak ditemukan.' }, { status: 404 }),
      user: null,
      business: null,
      role: null,
      state: null,
    };
  }

  if (requiredFeature && !hasPlanFeature(business.plan, requiredFeature)) {
    const needed = requiredPlanForFeature(requiredFeature);
    return {
      error: NextResponse.json(
        {
          error: `Fitur ini membutuhkan paket ${needed === 'premium' ? 'Premium (Rp 49.000/bln)' : 'Premium+ (Rp 99.000/bln)'}.`,
          code: 'PLAN_UPGRADE_REQUIRED',
          requiredPlan: needed,
        },
        { status: 403 }
      ),
      user: null,
      business: null,
      role: null,
      state: null,
    };
  }

  return { error: null, user: auth.user, business, role, state: auth.state };
}

export function getClientIp(req: Request): string {
  const fwd = req.headers.get('x-forwarded-for');
  if (fwd) return fwd.split(',')[0]?.trim() ?? '127.0.0.1';
  return req.headers.get('x-real-ip') ?? '127.0.0.1';
}
