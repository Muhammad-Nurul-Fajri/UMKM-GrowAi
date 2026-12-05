-- =============================================================================
-- UMKM Growth AI - Row Level Security (RLS) & Analytics SQL Views
-- =============================================================================

-- Membership helper functions (SECURITY DEFINER with search_path locked)
CREATE OR REPLACE FUNCTION public.is_business_member(target_business_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.businesses b
    WHERE b.id = target_business_id
      AND b.owner_id = auth.uid()
      AND b.deleted_at IS NULL
  )
  OR EXISTS (
    SELECT 1 FROM public.business_members bm
    WHERE bm.business_id = target_business_id
      AND bm.user_id = auth.uid()
      AND bm.status = 'aktif'
  );
$$;

CREATE OR REPLACE FUNCTION public.has_business_role(target_business_id UUID, allowed_roles member_role[])
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.businesses b
    WHERE b.id = target_business_id
      AND b.owner_id = auth.uid()
      AND b.deleted_at IS NULL
  )
  OR EXISTS (
    SELECT 1 FROM public.business_members bm
    WHERE bm.business_id = target_business_id
      AND bm.user_id = auth.uid()
      AND bm.status = 'aktif'
      AND bm.role = ANY(allowed_roles)
  );
$$;

-- Enable RLS on ALL tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.businesses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.business_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transaction_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ad_spends ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recommendations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.weekly_digests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_chat_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.import_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- Profiles policies
CREATE POLICY profiles_select_self ON public.profiles
  FOR SELECT USING (id = auth.uid());
CREATE POLICY profiles_update_self ON public.profiles
  FOR UPDATE USING (id = auth.uid()) WITH CHECK (id = auth.uid());
CREATE POLICY profiles_insert_self ON public.profiles
  FOR INSERT WITH CHECK (id = auth.uid());

-- Businesses policies
CREATE POLICY businesses_select_member ON public.businesses
  FOR SELECT USING (public.is_business_member(id));
CREATE POLICY businesses_insert_owner ON public.businesses
  FOR INSERT WITH CHECK (owner_id = auth.uid());
CREATE POLICY businesses_update_owner ON public.businesses
  FOR UPDATE USING (public.has_business_role(id, ARRAY['owner', 'admin']::member_role[]))
  WITH CHECK (public.has_business_role(id, ARRAY['owner', 'admin']::member_role[]));
CREATE POLICY businesses_delete_owner ON public.businesses
  FOR DELETE USING (owner_id = auth.uid());

-- Business members policies
CREATE POLICY members_select ON public.business_members
  FOR SELECT USING (public.is_business_member(business_id));
CREATE POLICY members_manage_owner ON public.business_members
  FOR ALL USING (public.has_business_role(business_id, ARRAY['owner', 'admin']::member_role[]))
  WITH CHECK (public.has_business_role(business_id, ARRAY['owner', 'admin']::member_role[]));

-- Products policies (Kasir can read; Owner/Admin can write)
CREATE POLICY products_select ON public.products
  FOR SELECT USING (public.is_business_member(business_id) AND deleted_at IS NULL);
CREATE POLICY products_write ON public.products
  FOR ALL USING (public.has_business_role(business_id, ARRAY['owner', 'admin']::member_role[]))
  WITH CHECK (public.has_business_role(business_id, ARRAY['owner', 'admin']::member_role[]));

-- Transactions & items (Kasir can read & insert; Owner/Admin can update/delete)
CREATE POLICY transactions_select ON public.transactions
  FOR SELECT USING (public.is_business_member(business_id) AND deleted_at IS NULL);
CREATE POLICY transactions_insert_kasir ON public.transactions
  FOR INSERT WITH CHECK (public.has_business_role(business_id, ARRAY['owner', 'admin', 'kasir']::member_role[]));
CREATE POLICY transactions_update_owner ON public.transactions
  FOR UPDATE USING (public.has_business_role(business_id, ARRAY['owner', 'admin']::member_role[]))
  WITH CHECK (public.has_business_role(business_id, ARRAY['owner', 'admin']::member_role[]));

CREATE POLICY tx_items_select ON public.transaction_items
  FOR SELECT USING (public.is_business_member(business_id));
CREATE POLICY tx_items_insert_kasir ON public.transaction_items
  FOR INSERT WITH CHECK (public.has_business_role(business_id, ARRAY['owner', 'admin', 'kasir']::member_role[]));

-- Ad spends, recommendations, digests, import jobs, subscriptions (Owner/Admin write, member read)
CREATE POLICY ad_spends_select ON public.ad_spends
  FOR SELECT USING (public.is_business_member(business_id));
CREATE POLICY ad_spends_write ON public.ad_spends
  FOR ALL USING (public.has_business_role(business_id, ARRAY['owner', 'admin']::member_role[]))
  WITH CHECK (public.has_business_role(business_id, ARRAY['owner', 'admin']::member_role[]));

CREATE POLICY recommendations_select ON public.recommendations
  FOR SELECT USING (public.is_business_member(business_id));
CREATE POLICY recommendations_write ON public.recommendations
  FOR ALL USING (public.has_business_role(business_id, ARRAY['owner', 'admin']::member_role[]))
  WITH CHECK (public.has_business_role(business_id, ARRAY['owner', 'admin']::member_role[]));

CREATE POLICY weekly_digests_select ON public.weekly_digests
  FOR SELECT USING (public.is_business_member(business_id));

CREATE POLICY ai_chat_select ON public.ai_chat_messages
  FOR SELECT USING (public.is_business_member(business_id));
CREATE POLICY ai_chat_insert ON public.ai_chat_messages
  FOR INSERT WITH CHECK (public.is_business_member(business_id) AND user_id = auth.uid());

CREATE POLICY import_jobs_select ON public.import_jobs
  FOR SELECT USING (public.is_business_member(business_id));
CREATE POLICY import_jobs_insert ON public.import_jobs
  FOR INSERT WITH CHECK (public.has_business_role(business_id, ARRAY['owner', 'admin']::member_role[]));

CREATE POLICY subscriptions_select ON public.subscriptions
  FOR SELECT USING (public.is_business_member(business_id));

CREATE POLICY audit_logs_select ON public.audit_logs
  FOR SELECT USING (user_id = auth.uid() OR (business_id IS NOT NULL AND public.has_business_role(business_id, ARRAY['owner']::member_role[])));

-- =============================================================================
-- Deterministic Analytics SQL Views (invoker security respects RLS)
-- =============================================================================

CREATE OR REPLACE VIEW public.v_daily_sales
WITH (security_invoker = true) AS
SELECT
  t.business_id,
  DATE(t.occurred_at AT TIME ZONE 'Asia/Jakarta') AS sales_date,
  COUNT(*) AS order_count,
  SUM(t.total) AS revenue,
  SUM(t.total - t.total_hpp) AS gross_profit
FROM public.transactions t
WHERE t.deleted_at IS NULL
GROUP BY t.business_id, DATE(t.occurred_at AT TIME ZONE 'Asia/Jakarta');

CREATE OR REPLACE VIEW public.v_product_margins
WITH (security_invoker = true) AS
SELECT
  p.business_id,
  p.id AS product_id,
  p.name,
  p.category,
  p.price,
  p.hpp,
  p.previous_hpp,
  CASE WHEN p.price > 0 THEN ROUND(((p.price - p.hpp) / p.price) * 100, 2) ELSE 0 END AS margin_pct,
  COALESCE(SUM(ti.qty), 0) AS units_sold,
  COALESCE(SUM(ti.subtotal), 0) AS revenue,
  COALESCE(SUM(ti.subtotal - (ti.qty * ti.unit_hpp)), 0) AS gross_profit
FROM public.products p
LEFT JOIN public.transaction_items ti ON ti.product_id = p.id
LEFT JOIN public.transactions t ON t.id = ti.transaction_id AND t.deleted_at IS NULL
WHERE p.deleted_at IS NULL AND p.active = TRUE
GROUP BY p.business_id, p.id, p.name, p.category, p.price, p.hpp, p.previous_hpp;

CREATE OR REPLACE VIEW public.v_hourly_heatmap
WITH (security_invoker = true) AS
SELECT
  t.business_id,
  EXTRACT(ISODOW FROM (t.occurred_at AT TIME ZONE 'Asia/Jakarta'))::INT - 1 AS day_index,
  EXTRACT(HOUR FROM (t.occurred_at AT TIME ZONE 'Asia/Jakarta'))::INT AS hour_of_day,
  COUNT(*) AS orders,
  SUM(t.total) AS revenue
FROM public.transactions t
WHERE t.deleted_at IS NULL
GROUP BY t.business_id, day_index, hour_of_day;

CREATE OR REPLACE VIEW public.v_customer_segments
WITH (security_invoker = true) AS
SELECT
  t.business_id,
  t.channel,
  COUNT(*) AS orders,
  SUM(t.total) AS revenue,
  COUNT(*) FILTER (WHERE t.is_new_customer) AS new_customers,
  COUNT(*) FILTER (WHERE NOT t.is_new_customer) AS returning_customers
FROM public.transactions t
WHERE t.deleted_at IS NULL
GROUP BY t.business_id, t.channel;
