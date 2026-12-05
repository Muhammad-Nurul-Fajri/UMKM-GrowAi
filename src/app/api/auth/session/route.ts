import { NextResponse } from 'next/server';
import { getSessionFromCookies } from '@/lib/server/auth';
import { getUserBusinessRole, listUserBusinesses, readStore } from '@/lib/server/store';
import type { MemberRole } from '@/types/domain';

export async function GET() {
  const session = await getSessionFromCookies();
  if (!session) {
    return NextResponse.json({ user: null, businesses: [], businessRoles: {} });
  }
  const state = readStore();
  const user = state.users.find((u) => u.id === session.userId);
  if (!user) {
    return NextResponse.json({ user: null, businesses: [], businessRoles: {} });
  }
  const businesses = listUserBusinesses(state, user.id);
  const businessRoles: Record<string, MemberRole> = {};
  for (const biz of businesses) {
    const r = getUserBusinessRole(state, user.id, biz.id);
    if (r) businessRoles[biz.id] = r;
  }
  return NextResponse.json({
    user: {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      phone: user.phone,
      role: user.role,
      locale: user.locale,
      createdAt: user.createdAt,
    },
    businesses,
    businessRoles,
  });
}
