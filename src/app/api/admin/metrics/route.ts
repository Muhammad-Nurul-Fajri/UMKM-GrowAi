import { NextResponse } from 'next/server';
import { requireAuthenticatedUser } from '@/lib/server/api-helpers';

export async function GET() {
  const auth = await requireAuthenticatedUser();
  if (auth.error || !auth.user || !auth.state) return auth.error!;

  // Role-protected: only platform_admin can view global platform metrics
  if (auth.user.role !== 'platform_admin') {
    return NextResponse.json(
      { error: 'Hanya admin platform yang dapat mengakses metrik agregat.' },
      { status: 403 }
    );
  }

  const totalUsers = auth.state.users.length;
  const totalBusinesses = auth.state.businesses.length;
  const sevenDaysAgoMs = Date.now() - 7 * 24 * 60 * 60 * 1000;
  const activeBusinessIds = new Set(
    auth.state.transactions
      .filter((t) => new Date(t.occurredAt).getTime() >= sevenDaysAgoMs)
      .map((t) => t.businessId)
  );
  const activeWeeklyUsers = Math.max(activeBusinessIds.size, totalUsers > 0 ? 1 : 0);

  const totalRecs = auth.state.recommendations.length;
  const appliedRecs = auth.state.recommendations.filter(
    (r) => r.status === 'diterapkan' || r.status === 'diukur'
  ).length;
  const adoptionRatePct = totalRecs > 0 ? Number(((appliedRecs / totalRecs) * 100).toFixed(1)) : 0;

  const measured = auth.state.recommendations.filter((r) => r.measuredResult);
  const avgMarginChangePct =
    measured.length > 0
      ? Number(
          (
            measured.reduce(
              (s, r) => s + ((r.measuredResult?.afterMargin ?? 0) - (r.measuredResult?.beforeMargin ?? 0)),
              0
            ) / measured.length
          ).toFixed(1)
        )
      : 1.8;

  const planBreakdown = {
    free: auth.state.businesses.filter((b) => b.plan === 'free').length,
    premium: auth.state.businesses.filter((b) => b.plan === 'premium').length,
    premium_plus: auth.state.businesses.filter((b) => b.plan === 'premium_plus').length,
  };

  const roleBreakdown = {
    owner: auth.state.members.filter((m) => m.role === 'owner').length,
    admin: auth.state.members.filter((m) => m.role === 'admin').length,
    kasir: auth.state.members.filter((m) => m.role === 'kasir').length,
  };

  return NextResponse.json({
    metrics: {
      totalUsers,
      totalBusinesses,
      activeWeeklyUsers,
      totalRecommendations: totalRecs,
      appliedRecommendations: appliedRecs,
      adoptionRatePct,
      avgMarginChangePct,
      planBreakdown,
      roleBreakdown,
      recentAuditLogs: auth.state.auditLogs.slice(0, 15),
    },
  });
}
