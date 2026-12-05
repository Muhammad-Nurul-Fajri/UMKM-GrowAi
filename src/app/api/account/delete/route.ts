import { NextResponse } from 'next/server';
import { requireAuthenticatedUser } from '@/lib/server/api-helpers';
import { clearSessionCookie } from '@/lib/server/auth';
import { appendAuditLog, persistStore } from '@/lib/server/store';

export async function DELETE() {
  const auth = await requireAuthenticatedUser();
  if (auth.error || !auth.user || !auth.state) return auth.error!;

  const protectedDemoEmails = new Set([
    'arya@kopisenja.id',
    'budi.admin@kopisenja.id',
    'rina.kasir@kopisenja.id',
    'sari.free@warungsari.id',
  ]);
  if (protectedDemoEmails.has(auth.user.email)) {
    return NextResponse.json(
      { error: 'Akun demo publik tidak dapat dihapus agar tetap bisa dicoba evaluator.' },
      { status: 400 }
    );
  }

  const ownedIds = new Set(
    auth.state.businesses.filter((b) => b.ownerId === auth.user!.id).map((b) => b.id)
  );

  auth.state.businesses = auth.state.businesses.filter((b) => !ownedIds.has(b.id));
  auth.state.members = auth.state.members.filter(
    (m) => !ownedIds.has(m.businessId) && m.userId !== auth.user!.id
  );
  auth.state.products = auth.state.products.filter((p) => !ownedIds.has(p.businessId));
  auth.state.transactions = auth.state.transactions.filter((t) => !ownedIds.has(t.businessId));
  auth.state.adSpends = auth.state.adSpends.filter((a) => !ownedIds.has(a.businessId));
  auth.state.recommendations = auth.state.recommendations.filter((r) => !ownedIds.has(r.businessId));
  auth.state.chatMessages = auth.state.chatMessages.filter((c) => c.userId !== auth.user!.id);
  auth.state.users = auth.state.users.filter((u) => u.id !== auth.user!.id);

  appendAuditLog(auth.state, auth.user.id, 'ACCOUNT_DELETED', 'Penghapusan akun dan data (UU PDP)');
  persistStore(auth.state);
  await clearSessionCookie();

  return NextResponse.json({ deleted: true });
}
