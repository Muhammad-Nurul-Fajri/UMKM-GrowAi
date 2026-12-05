-- =============================================================================
-- UMKM Growth AI - Initial PostgreSQL Schema
-- All identifiers in snake_case, UUID primary keys, timestamps, soft delete
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Custom enums
CREATE TYPE plan_tier AS ENUM ('free', 'premium', 'premium_plus');
CREATE TYPE business_type AS ENUM ('warung', 'kopi', 'kafe', 'bakery', 'lainnya');
CREATE TYPE member_role AS ENUM ('owner', 'kasir', 'admin');
CREATE TYPE payment_method AS ENUM ('tunai', 'qris', 'transfer', 'ewallet');
CREATE TYPE sales_channel AS ENUM ('dine_in', 'takeaway', 'gofood', 'grabfood', 'shopeefood', 'whatsapp');
CREATE TYPE ad_platform AS ENUM ('instagram', 'tiktok', 'whatsapp', 'google', 'grab_ads');
CREATE TYPE recommendation_category AS ENUM ('bundling', 'promo', 'harga_hpp', 'stok', 'iklan');
CREATE TYPE recommendation_status AS ENUM ('baru', 'diterapkan', 'diukur', 'diabaikan');
CREATE TYPE confidence_level AS ENUM ('tinggi', 'sedang', 'rendah');

-- Trigger helper to automatically update updated_at
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 1. User profiles (extends Supabase auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  phone TEXT,
  avatar_url TEXT,
  app_role TEXT NOT NULL DEFAULT 'user' CHECK (app_role IN ('user', 'platform_admin')),
  locale TEXT NOT NULL DEFAULT 'id' CHECK (locale IN ('id', 'en')),
  consent_accepted_at TIMESTAMPTZ,
  deleted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Businesses
CREATE TABLE IF NOT EXISTS public.businesses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL CHECK (char_length(name) BETWEEN 2 AND 120),
  type business_type NOT NULL DEFAULT 'kopi',
  city TEXT NOT NULL DEFAULT 'Jakarta',
  open_hour TEXT NOT NULL DEFAULT '07:00',
  close_hour TEXT NOT NULL DEFAULT '21:00',
  plan plan_tier NOT NULL DEFAULT 'free',
  is_open BOOLEAN NOT NULL DEFAULT TRUE,
  low_margin_threshold NUMERIC(5,2) NOT NULL DEFAULT 30.00,
  deleted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Business members (multi-user RBAC per outlet)
CREATE TABLE IF NOT EXISTS public.business_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  role member_role NOT NULL DEFAULT 'kasir',
  status TEXT NOT NULL DEFAULT 'aktif' CHECK (status IN ('aktif', 'menunggu')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (business_id, email)
);

-- 4. Products (menu items + HPP tracking)
CREATE TABLE IF NOT EXISTS public.products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  name TEXT NOT NULL CHECK (char_length(name) BETWEEN 1 AND 120),
  category TEXT NOT NULL DEFAULT 'Minuman',
  price NUMERIC(14,2) NOT NULL CHECK (price >= 0),
  hpp NUMERIC(14,2) NOT NULL CHECK (hpp >= 0),
  previous_hpp NUMERIC(14,2),
  hpp_updated_at TIMESTAMPTZ,
  stock_qty INTEGER,
  unit TEXT NOT NULL DEFAULT 'porsi',
  active BOOLEAN NOT NULL DEFAULT TRUE,
  deleted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Transactions
CREATE TABLE IF NOT EXISTS public.transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  occurred_at TIMESTAMPTZ NOT NULL,
  channel sales_channel NOT NULL DEFAULT 'dine_in',
  payment_method payment_method NOT NULL DEFAULT 'qris',
  total NUMERIC(14,2) NOT NULL CHECK (total >= 0),
  total_hpp NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (total_hpp >= 0),
  customer_key TEXT NOT NULL DEFAULT 'anon',
  is_new_customer BOOLEAN NOT NULL DEFAULT FALSE,
  source TEXT NOT NULL DEFAULT 'kasir' CHECK (source IN ('kasir', 'eod_summary', 'csv_import', 'seed')),
  external_ref TEXT,
  deleted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_transactions_business_occurred
  ON public.transactions (business_id, occurred_at DESC)
  WHERE deleted_at IS NULL;

-- 6. Transaction items
CREATE TABLE IF NOT EXISTS public.transaction_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  transaction_id UUID NOT NULL REFERENCES public.transactions(id) ON DELETE CASCADE,
  product_id UUID REFERENCES public.products(id) ON DELETE SET NULL,
  product_name TEXT NOT NULL,
  qty INTEGER NOT NULL CHECK (qty > 0),
  unit_price NUMERIC(14,2) NOT NULL CHECK (unit_price >= 0),
  unit_hpp NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (unit_hpp >= 0),
  subtotal NUMERIC(14,2) NOT NULL CHECK (subtotal >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_transaction_items_business_tx
  ON public.transaction_items (business_id, transaction_id);

-- 7. Ad spends
CREATE TABLE IF NOT EXISTS public.ad_spends (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  platform ad_platform NOT NULL,
  amount NUMERIC(14,2) NOT NULL CHECK (amount >= 0),
  attributed_revenue NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (attributed_revenue >= 0),
  customers_acquired INTEGER NOT NULL DEFAULT 0 CHECK (customers_acquired >= 0),
  period_start DATE NOT NULL,
  period_end DATE NOT NULL,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ad_spends_business_period
  ON public.ad_spends (business_id, period_end DESC);

-- 8. Recommendations (AI Action Engine)
CREATE TABLE IF NOT EXISTS public.recommendations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  type recommendation_category NOT NULL,
  title TEXT NOT NULL,
  reason TEXT NOT NULL,
  steps JSONB NOT NULL DEFAULT '[]'::jsonb,
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  impact_min NUMERIC(14,2) NOT NULL DEFAULT 0,
  impact_max NUMERIC(14,2) NOT NULL DEFAULT 0,
  impact_label TEXT NOT NULL,
  badge_text TEXT NOT NULL,
  confidence confidence_level NOT NULL DEFAULT 'sedang',
  status recommendation_status NOT NULL DEFAULT 'baru',
  priority_score INTEGER NOT NULL DEFAULT 50,
  applied_at TIMESTAMPTZ,
  measured_result JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_recommendations_business_status
  ON public.recommendations (business_id, status, priority_score DESC);

-- 9. Weekly digests
CREATE TABLE IF NOT EXISTS public.weekly_digests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  week_label TEXT NOT NULL,
  summary_text TEXT NOT NULL,
  whatsapp_text TEXT NOT NULL,
  highlights JSONB NOT NULL DEFAULT '[]'::jsonb,
  generated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 10. AI Chat messages
CREATE TABLE IF NOT EXISTS public.ai_chat_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
  content TEXT NOT NULL,
  sources JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ai_chat_business_created
  ON public.ai_chat_messages (business_id, created_at DESC);

-- 11. Import jobs
CREATE TABLE IF NOT EXISTS public.import_jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  file_name TEXT NOT NULL,
  total_rows INTEGER NOT NULL DEFAULT 0,
  imported_rows INTEGER NOT NULL DEFAULT 0,
  skipped_duplicates INTEGER NOT NULL DEFAULT 0,
  error_count INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL CHECK (status IN ('selesai', 'gagal')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 12. Subscriptions (ready for Midtrans / Xendit integration)
CREATE TABLE IF NOT EXISTS public.subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  plan plan_tier NOT NULL,
  provider TEXT NOT NULL DEFAULT 'mock_checkout',
  external_reference TEXT,
  amount_idr NUMERIC(14,2) NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'pending', 'cancelled', 'expired')),
  valid_until TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 13. Audit logs (UU PDP compliance & security trail)
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID REFERENCES public.businesses(id) ON DELETE SET NULL,
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  details TEXT NOT NULL,
  ip_hash TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Attach updated_at triggers
CREATE TRIGGER trg_profiles_updated BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_businesses_updated BEFORE UPDATE ON public.businesses FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_business_members_updated BEFORE UPDATE ON public.business_members FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_products_updated BEFORE UPDATE ON public.products FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_transactions_updated BEFORE UPDATE ON public.transactions FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_transaction_items_updated BEFORE UPDATE ON public.transaction_items FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_ad_spends_updated BEFORE UPDATE ON public.ad_spends FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_recommendations_updated BEFORE UPDATE ON public.recommendations FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_weekly_digests_updated BEFORE UPDATE ON public.weekly_digests FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_ai_chat_messages_updated BEFORE UPDATE ON public.ai_chat_messages FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_import_jobs_updated BEFORE UPDATE ON public.import_jobs FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_subscriptions_updated BEFORE UPDATE ON public.subscriptions FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_audit_logs_updated BEFORE UPDATE ON public.audit_logs FOR EACH ROW EXECUTE FUNCTION set_updated_at();
