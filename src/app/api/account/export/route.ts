import { NextResponse } from 'next/server';
import { requireAuthenticatedUser } from '@/lib/server/api-helpers';
import { appendAuditLog, listUserBusinesses, persistStore } from '@/lib/server/store';

export async function GET() {
  const auth = await requireAuthenticatedUser();
  if (auth.error || !auth.user || !auth.state) return auth.error!;

  const businesses = listUserBusinesses(auth.state, auth.user.id).filter(
    (b) => b.ownerId === auth.user!.id
  );
  const bizIds = new Set(businesses.map((b) => b.id));

  const exportPayload = {
    exportedAt: new Date().toISOString(),
    compliance: 'UU PDP Indonesia No. 27 Tahun 2022 - Portabilitas Data',
    user: {
      id: auth.user.id,
      email: auth.user.email,
      fullName: auth.user.fullName,
      phone: auth.user.phone,
      createdAt: auth.user.createdAt,
    },
    businesses,
    products: auth.state.products.filter((p) => bizIds.has(p.businessId)),
    transactions: auth.state.transactions.filter((t) => bizIds.has(t.businessId)),
    adSpends: auth.state.adSpends.filter((a) => bizIds.has(a.businessId)),
    recommendations: auth.state.recommendations.filter((r) => bizIds.has(r.businessId)),
  };

  appendAuditLog(auth.state, auth.user.id, 'DATA_EXPORTED', 'Ekspor portabilitas data pribadi (UU PDP)');
  persistStore(auth.state);

  return new NextResponse(JSON.stringify(exportPayload, null, 2), {
    status: 200,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Disposition': 'attachment; filename="ekspor-data-umkm-growth-ai.json"',
    },
  });
}
