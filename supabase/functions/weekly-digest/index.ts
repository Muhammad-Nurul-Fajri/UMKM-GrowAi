// Supabase Edge Function: weekly-digest
// Generates Monday morning weekly digest & WhatsApp-ready summary per business
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.4';

Deno.serve(async (req) => {
  const authHeader = req.headers.get('Authorization');
  if (!authHeader) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 });
  }

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_ANON_KEY')!,
    { global: { headers: { Authorization: authHeader } } }
  );

  const { businessId } = (await req.json()) as { businessId?: string };
  if (!businessId) {
    return new Response(JSON.stringify({ error: 'businessId required' }), { status: 400 });
  }

  const { data: daily } = await supabase
    .from('v_daily_sales')
    .select('*')
    .eq('business_id', businessId)
    .order('sales_date', { ascending: false })
    .limit(7);

  const totalRev = (daily ?? []).reduce((s: number, r: { revenue: number }) => s + Number(r.revenue), 0);
  const totalOrders = (daily ?? []).reduce((s: number, r: { order_count: number }) => s + Number(r.order_count), 0);

  return new Response(
    JSON.stringify({
      weekRevenue: totalRev,
      weekOrders: totalOrders,
      whatsappText: `Ringkasan 7 Hari: ${totalOrders} transaksi dengan total omzet Rp ${Math.round(totalRev).toLocaleString('id-ID')}.`,
    }),
    { headers: { 'Content-Type': 'application/json' } }
  );
});
