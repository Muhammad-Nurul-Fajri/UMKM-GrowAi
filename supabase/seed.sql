-- =============================================================================
-- UMKM Growth AI - Realistic Demo Seed Script ("Kopi Kenangan Senja")
-- Generates ~90 days of transactions, 15 products (including rising matcha HPP),
-- peak hours (07-09, 16-19), slow hours (14-16), ad spends, and weekly digest.
-- =============================================================================

DO $$
DECLARE
  v_owner_id UUID := '11111111-1111-4111-8111-111111111111';
  v_biz_id UUID := '22222222-2222-4222-8222-222222222222';
  v_prod_kopi UUID := '22222222-0001-4000-8000-000000000001';
  v_prod_croissant UUID := '22222222-0001-4000-8000-000000000002';
  v_prod_matcha UUID := '22222222-0001-4000-8000-000000000003';
  v_prod_americano UUID := '22222222-0001-4000-8000-000000000004';
  v_prod_hazelnut UUID := '22222222-0001-4000-8000-000000000010';
  v_day INTEGER;
  v_i INTEGER;
  v_tx_id UUID;
  v_hour INTEGER;
  v_ts TIMESTAMPTZ;
  v_tx_count INTEGER;
  v_channel sales_channel;
  v_payment payment_method;
BEGIN
  -- Note: In hosted Supabase, create auth user first via Auth Admin API or Dashboard,
  -- then ensure profile exists. This block safely upserts if auth.users row exists.
  IF EXISTS (SELECT 1 FROM auth.users WHERE id = v_owner_id) THEN
    INSERT INTO public.profiles (id, email, full_name, phone, app_role, locale, consent_accepted_at)
    VALUES (v_owner_id, 'arya@kopisenja.id', 'Mas Arya', '+6281234567890', 'platform_admin', 'id', NOW())
    ON CONFLICT (id) DO NOTHING;

    INSERT INTO public.businesses (id, owner_id, name, type, city, open_hour, close_hour, plan, is_open)
    VALUES (v_biz_id, v_owner_id, 'Kopi Kenangan Senja', 'kopi', 'Bandung', '07:00', '21:00', 'premium_plus', TRUE)
    ON CONFLICT (id) DO NOTHING;

    INSERT INTO public.business_members (business_id, user_id, name, email, role, status)
    VALUES (v_biz_id, v_owner_id, 'Mas Arya', 'arya@kopisenja.id', 'owner', 'aktif')
    ON CONFLICT (business_id, email) DO NOTHING;

    -- 15 Realistic Coffee Shop Products
    INSERT INTO public.products (id, business_id, name, category, price, hpp, previous_hpp, hpp_updated_at, stock_qty, unit)
    VALUES
      (v_prod_kopi, v_biz_id, 'Kopi Susu Gula Aren', 'Kopi Signature', 22000, 8200, 7900, NOW(), 140, 'cup'),
      (v_prod_croissant, v_biz_id, 'Croissant Butter', 'Pastry & Snack', 24000, 11500, 11000, NOW(), 42, 'pcs'),
      (v_prod_matcha, v_biz_id, 'Matcha Latte', 'Non-Kopi', 25000, 18500, 14000, NOW(), 38, 'cup'),
      (v_prod_americano, v_biz_id, 'Iced Americano', 'Kopi Klasik', 18000, 5200, 5000, NOW(), 200, 'cup'),
      ('22222222-0001-4000-8000-000000000005', v_biz_id, 'Cappuccino Panas', 'Kopi Klasik', 23000, 8000, 7800, NOW(), 120, 'cup'),
      ('22222222-0001-4000-8000-000000000006', v_biz_id, 'Es Kopi Pandan', 'Kopi Signature', 24000, 9200, 9000, NOW(), 85, 'cup'),
      ('22222222-0001-4000-8000-000000000007', v_biz_id, 'Roti Bakar Coklat Keju', 'Pastry & Snack', 20000, 8800, 8500, NOW(), 30, 'porsi'),
      ('22222222-0001-4000-8000-000000000008', v_biz_id, 'Pisang Bakar Caramel', 'Pastry & Snack', 18000, 7900, 7800, NOW(), 28, 'porsi'),
      ('22222222-0001-4000-8000-000000000009', v_biz_id, 'Cold Brew Botol 250ml', 'Kopi Signature', 28000, 10500, 10200, NOW(), 25, 'botol'),
      (v_prod_hazelnut, v_biz_id, 'Hazelnut Latte (Sirup)', 'Kopi Signature', 26000, 13200, 12800, NOW(), 18, 'cup'),
      ('22222222-0001-4000-8000-000000000011', v_biz_id, 'Thai Tea Segar', 'Non-Kopi', 19000, 7200, 7000, NOW(), 60, 'cup'),
      ('22222222-0001-4000-8000-000000000012', v_biz_id, 'Lychee Tea', 'Non-Kopi', 21000, 8500, 8300, NOW(), 50, 'cup'),
      ('22222222-0001-4000-8000-000000000013', v_biz_id, 'Kentang Goreng Truffle', 'Pastry & Snack', 22000, 10800, 10500, NOW(), 35, 'porsi'),
      ('22222222-0001-4000-8000-000000000014', v_biz_id, 'Brownies Kukus Fudge', 'Pastry & Snack', 17000, 7600, 7500, NOW(), 26, 'slice'),
      ('22222222-0001-4000-8000-000000000015', v_biz_id, 'Air Mineral 600ml', 'Non-Kopi', 8000, 3200, 3100, NOW(), 96, 'botol')
    ON CONFLICT (id) DO NOTHING;

    -- Generate 90 days of transactions with peak hours 07-09 & 16-19, slow 14-16
    FOR v_day IN 0..89 LOOP
      v_tx_count := CASE WHEN EXTRACT(ISODOW FROM (NOW() - (v_day || ' days')::INTERVAL)) IN (6, 7) THEN 16 ELSE 10 END;
      FOR v_i IN 1..v_tx_count LOOP
        v_tx_id := gen_random_uuid();
        v_hour := CASE
          WHEN (v_i % 5) IN (0, 1) THEN 7 + (v_i % 3)
          WHEN (v_i % 5) IN (2, 3) THEN 16 + (v_i % 4)
          ELSE 14 + (v_i % 2)
        END;
        v_ts := DATE_TRUNC('day', NOW() AT TIME ZONE 'Asia/Jakarta') - (v_day || ' days')::INTERVAL + (v_hour || ' hours')::INTERVAL + ((v_i * 7 % 55) || ' minutes')::INTERVAL;
        v_channel := (ARRAY['dine_in', 'takeaway', 'gofood', 'grabfood', 'whatsapp']::sales_channel[])[1 + (v_i % 5)];
        v_payment := (ARRAY['qris', 'tunai', 'ewallet', 'transfer']::payment_method[])[1 + (v_i % 4)];

        INSERT INTO public.transactions (id, business_id, occurred_at, channel, payment_method, total, total_hpp, customer_key, is_new_customer, source)
        VALUES (
          v_tx_id,
          v_biz_id,
          v_ts,
          v_channel,
          v_payment,
          CASE WHEN v_i % 3 = 0 THEN 46000 ELSE 22000 END,
          CASE WHEN v_i % 3 = 0 THEN 19700 ELSE 8200 END,
          'cust-' || ((v_day * 13 + v_i) % 350 + 1),
          (v_i % 6 = 0),
          'seed'
        );

        INSERT INTO public.transaction_items (business_id, transaction_id, product_id, product_name, qty, unit_price, unit_hpp, subtotal)
        VALUES (v_biz_id, v_tx_id, v_prod_kopi, 'Kopi Susu Gula Aren', 1, 22000, 8200, 22000);

        IF v_i % 3 = 0 THEN
          INSERT INTO public.transaction_items (business_id, transaction_id, product_id, product_name, qty, unit_price, unit_hpp, subtotal)
          VALUES (v_biz_id, v_tx_id, v_prod_croissant, 'Croissant Butter', 1, 24000, 11500, 24000);
        END IF;
      END LOOP;
    END LOOP;

    INSERT INTO public.ad_spends (business_id, platform, amount, attributed_revenue, customers_acquired, period_start, period_end, notes)
    VALUES
      (v_biz_id, 'instagram', 450000, 2150000, 62, CURRENT_DATE - 30, CURRENT_DATE, 'Reels promo kopi pagi & croissant'),
      (v_biz_id, 'tiktok', 250000, 980000, 34, CURRENT_DATE - 30, CURRENT_DATE, 'Video es kopi pandan'),
      (v_biz_id, 'whatsapp', 150000, 440000, 16, CURRENT_DATE - 30, CURRENT_DATE, 'Broadcast pelanggan setia');
  END IF;
END $$;
