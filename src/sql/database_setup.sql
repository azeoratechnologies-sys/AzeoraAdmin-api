-- ==========================================
-- AZEORA CRM MASTER DATABASE SETUP
-- Optimized for Performance (100k+ records)
-- Supporting Multi-National Operations
-- ==========================================

-- 1. TABLES & SCHEMA
--------------------------------------------

-- Countries Table (Multi-National Support)
CREATE TABLE IF NOT EXISTS public.countries (
    id SERIAL PRIMARY KEY, 
    name TEXT UNIQUE NOT NULL, 
    currency_symbol TEXT NOT NULL, 
    phone_prefix TEXT, 
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Notifications Table (Real-time Alerts)
CREATE TABLE IF NOT EXISTS public.notifications (
    id SERIAL PRIMARY KEY, 
    title TEXT NOT NULL, 
    message TEXT NOT NULL, 
    type TEXT DEFAULT 'INFO', 
    is_read BOOLEAN DEFAULT FALSE, 
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- User Permissions (added to admin_users table)
ALTER TABLE public.admin_users 
    ADD COLUMN IF NOT EXISTS permissions TEXT[] DEFAULT ARRAY['subscriptions','crm'],
    ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT TRUE;

-- Add Unique Constraint to Client Subscriptions (for UPSERT support)
-- Note: Run this if not already present
-- ALTER TABLE public.client_subscriptions ADD CONSTRAINT client_subscriptions_client_id_key UNIQUE (client_id);

-- Payment Gateway Configuration (PhonePe, etc.)
CREATE TABLE IF NOT EXISTS public.payment_gateway_configs (
    id SERIAL PRIMARY KEY,
    gateway_name TEXT UNIQUE NOT NULL, -- e.g., 'PHONEPE'
    merchant_id TEXT NOT NULL,
    salt_key TEXT NOT NULL,
    salt_index TEXT DEFAULT '1', -- OtEndPoint in user's code
    base_url TEXT NOT NULL,
    security_token TEXT,
    store_id TEXT,
    terminal_id TEXT,
    provider_id TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Disable RLS for new table
ALTER TABLE public.payment_gateway_configs DISABLE ROW LEVEL SECURITY;
GRANT ALL ON public.payment_gateway_configs TO postgres, anon, authenticated, service_role;

-- Client Suggestions Table (Feedback & Suggestions)
CREATE TABLE IF NOT EXISTS public.client_suggestions (
    id SERIAL PRIMARY KEY,
    client_id INT REFERENCES public.clients(client_id),
    suggestion_text TEXT NOT NULL,
    reply_text TEXT,
    status TEXT DEFAULT 'PENDING', -- PENDING, READ, REPLIED
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    replied_at TIMESTAMP WITH TIME ZONE
);

-- Disable RLS for suggestions
ALTER TABLE public.client_suggestions DISABLE ROW LEVEL SECURITY;
GRANT ALL ON public.client_suggestions TO postgres, anon, authenticated, service_role;
GRANT USAGE, SELECT ON SEQUENCE public.client_suggestions_id_seq TO postgres, anon, authenticated, service_role;


-- 2. PERFORMANCE INDEXES
--------------------------------------------
CREATE INDEX IF NOT EXISTS idx_clients_expiry ON public.clients(expiry_date);
CREATE INDEX IF NOT EXISTS idx_client_subs_expiry ON public.client_subscriptions(expiry_date);
CREATE INDEX IF NOT EXISTS idx_payments_created ON public.payments(created_at);
CREATE INDEX IF NOT EXISTS idx_leads_status ON public.leads(status);
CREATE INDEX IF NOT EXISTS idx_suggestions_client ON public.client_suggestions(client_id);

-- Force schema reload for PostgREST/Supabase
NOTIFY pgrst, 'reload schema';
CREATE INDEX IF NOT EXISTS idx_leads_created ON public.leads(created_at);
CREATE INDEX IF NOT EXISTS idx_notifications_unread ON public.notifications(is_read) WHERE is_read = FALSE;


-- 3. STORED PROCEDURES (FUNCTIONS)
--------------------------------------------
DROP FUNCTION IF EXISTS get_dashboard_stats();
DROP FUNCTION IF EXISTS get_all_subscriptions_v2();
DROP FUNCTION IF EXISTS get_leads_v2();
DROP FUNCTION IF EXISTS register_client(text,text,text,text,text,text,text,text,text,text);
DROP FUNCTION IF EXISTS register_client(text,text,text,text,text,text,text,text,text,text,text,text);
DROP FUNCTION IF EXISTS client_login(text,text,text);

-- A. Optimized Dashboard Stats (High Speed)
CREATE OR REPLACE FUNCTION get_dashboard_stats()
RETURNS JSON AS $$
DECLARE
    v_total_clients INT;
    v_tailoring_count INT;
    v_boutique_count INT;
    v_laundry_count INT;
    v_trial_count INT;
    v_expiring_count INT;
    v_mrr NUMERIC;
    v_recent_payments JSON;
    v_expiry_alerts JSON;
BEGIN
    SELECT COUNT(*) INTO v_total_clients FROM clients WHERE deleted_at IS NULL;
    SELECT COUNT(*) INTO v_tailoring_count FROM clients WHERE business_type = 'Tailoring' AND deleted_at IS NULL;
    SELECT COUNT(*) INTO v_boutique_count FROM clients WHERE business_type = 'Boutique' AND deleted_at IS NULL;
    SELECT COUNT(*) INTO v_laundry_count FROM clients WHERE business_type = 'Laundry' AND deleted_at IS NULL;

    SELECT COUNT(*) INTO v_trial_count FROM clients c
    LEFT JOIN client_subscriptions s ON c.client_id = s.client_id
    WHERE (s.is_trial = TRUE OR s.client_id IS NULL) AND c.deleted_at IS NULL;

    SELECT COALESCE(SUM(amount), 0) INTO v_mrr FROM payments 
    WHERE payment_status = 'SUCCESS' AND created_at >= NOW() - INTERVAL '30 days';

    SELECT json_agg(t) INTO v_recent_payments FROM (
        SELECT p.payment_id, p.amount, p.payment_mode, p.payment_status, 
               (p.created_at AT TIME ZONE 'UTC' AT TIME ZONE 'Asia/Kolkata') as created_at,
               c.business_name, c.mobile_no, c.country,
               pl.plan_name
        FROM payments p
        JOIN clients c ON p.client_id = c.client_id
        LEFT JOIN subscription_plans pl ON p.plan_id = pl.plan_id
        ORDER BY p.created_at DESC LIMIT 5
    ) t;

    SELECT json_agg(t) INTO v_expiry_alerts FROM (
        SELECT c.client_id, c.business_name, c.business_code, c.address, c.business_type,
               (COALESCE(s.expiry_date, c.expiry_date) AT TIME ZONE 'UTC' AT TIME ZONE 'Asia/Kolkata') as expiry_date,
               COALESCE(pl.plan_name, 'Legacy/Trial') as plan_name
        FROM clients c
        LEFT JOIN client_subscriptions s ON c.client_id = s.client_id
        LEFT JOIN subscription_plans pl ON s.plan_id = pl.plan_id
        WHERE c.deleted_at IS NULL 
          AND COALESCE(s.expiry_date, c.expiry_date) BETWEEN NOW() AND NOW() + INTERVAL '7 days'
        ORDER BY COALESCE(s.expiry_date, c.expiry_date) ASC LIMIT 5
    ) t;

    SELECT COUNT(*) INTO v_expiring_count FROM clients c
    LEFT JOIN client_subscriptions s ON c.client_id = s.client_id
    WHERE c.deleted_at IS NULL 
      AND COALESCE(s.expiry_date, c.expiry_date) BETWEEN NOW() AND NOW() + INTERVAL '7 days';

    RETURN json_build_object(
        'total_clients', v_total_clients,
        'breakdown', json_build_object('tailoring', v_tailoring_count, 'boutique', v_boutique_count, 'laundry', v_laundry_count),
        'trial_count', v_trial_count,
        'expiring_count', v_expiring_count,
        'mrr', v_mrr,
        'recent_payments', COALESCE(v_recent_payments, '[]'::json),
        'expiry_alerts', COALESCE(v_expiry_alerts, '[]'::json)
    );
END;
$$ LANGUAGE plpgsql;

-- B. Optimized Subscriptions List
CREATE OR REPLACE FUNCTION get_all_subscriptions_v2()
RETURNS TABLE (
    client_id INT,
    business_code TEXT,
    business_name TEXT,
    business_type TEXT,
    address TEXT,
    country TEXT,
    plan_name TEXT,
    plan_price NUMERIC,
    duration_days INT,
    start_date TIMESTAMP,
    expiry_date TIMESTAMP,
    register_date TIMESTAMP,
    is_active BOOLEAN,
    is_trial BOOLEAN,
    wallet_balance NUMERIC,
    mobile_no TEXT
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        c.client_id, 
        c.business_code::TEXT, 
        c.business_name::TEXT, 
        c.business_type::TEXT, 
        c.address::TEXT, 
        c.country::TEXT,
        COALESCE(pl.plan_name, 'Legacy/Trial')::TEXT,
        COALESCE(pl.price, 0)::NUMERIC,
        COALESCE(pl.duration_days, 0)::INT,
        COALESCE(s.start_date, c.register_date)::TIMESTAMP,
        COALESCE(s.expiry_date, c.expiry_date)::TIMESTAMP,
        c.register_date::TIMESTAMP,
        COALESCE(s.is_active, TRUE)::BOOLEAN,
        COALESCE(s.is_trial, TRUE)::BOOLEAN,
        c.wallet_balance::NUMERIC,
        c.mobile_no::TEXT
    FROM clients c
    LEFT JOIN client_subscriptions s ON c.client_id = s.client_id
    LEFT JOIN subscription_plans pl ON s.plan_id = pl.plan_id
    WHERE c.deleted_at IS NULL
    ORDER BY COALESCE(s.expiry_date, c.expiry_date) ASC;
END;
$$ LANGUAGE plpgsql;

-- C. Optimized Leads List
CREATE OR REPLACE FUNCTION get_leads_v2()
RETURNS TABLE (
    lead_id INT,
    lead_name TEXT,
    business_name TEXT,
    business_type TEXT,
    city TEXT,
    state TEXT,
    phone TEXT,
    country_code TEXT,
    email TEXT,
    estimated_value NUMERIC,
    notes TEXT,
    source TEXT,
    status TEXT,
    created_at TIMESTAMP
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        l.lead_id, 
        l.lead_name::TEXT, 
        l.business_name::TEXT, 
        l.business_type::TEXT, 
        l.city::TEXT, 
        l.state::TEXT,
        l.phone::TEXT, 
        l.country_code::TEXT, 
        l.email::TEXT, 
        l.estimated_value::NUMERIC, 
        l.notes::TEXT, 
        l.source::TEXT, 
        l.status::TEXT, 
        l.created_at::TIMESTAMP
    FROM leads l
    WHERE l.deleted_at IS NULL
    ORDER BY l.created_at DESC;
END;
$$ LANGUAGE plpgsql;

-- D. Renew Subscription with UPSERT and start_date fix
CREATE OR REPLACE FUNCTION renew_subscription(
    p_client_id INT,
    p_plan_id INT,
    p_coupon_id INT DEFAULT NULL,
    p_payment_mode TEXT DEFAULT 'UPI',
    p_transaction_ref TEXT DEFAULT NULL
) RETURNS TIMESTAMP AS $$
DECLARE
  v_plan   RECORD;
  v_current_exp TIMESTAMP;
  v_new_exp TIMESTAMP;
BEGIN
  SELECT * INTO v_plan FROM subscription_plans WHERE plan_id = p_plan_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Plan not found'; END IF;

  SELECT COALESCE(MAX(expiry_date), NOW()) INTO v_current_exp FROM client_subscriptions
    WHERE client_id = p_client_id;
    
  IF v_current_exp < NOW() THEN v_current_exp := NOW(); END IF;
  v_new_exp := v_current_exp + (v_plan.duration_days || ' days')::INTERVAL;

  INSERT INTO client_subscriptions (client_id, plan_id, start_date, expiry_date, is_active, is_trial, coupon_id)
  VALUES (p_client_id, p_plan_id, NOW(), v_new_exp, TRUE, FALSE, p_coupon_id)
  ON CONFLICT (client_id) DO UPDATE 
  SET plan_id = EXCLUDED.plan_id, 
      expiry_date = EXCLUDED.expiry_date, 
      is_active = TRUE, 
      is_trial = FALSE, 
      coupon_id = EXCLUDED.coupon_id,
      start_date = CASE 
        WHEN client_subscriptions.expiry_date < NOW() THEN NOW() 
        ELSE client_subscriptions.start_date 
      END;

  INSERT INTO payments (client_id, plan_id, amount, payment_mode, transaction_ref, payment_status)
  VALUES (p_client_id, p_plan_id, v_plan.price, p_payment_mode, p_transaction_ref, 'SUCCESS');

  RETURN v_new_exp;
END;
$$ LANGUAGE plpgsql;


-- Ensure clients table has required mobile-app fields
ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS referral_code TEXT;
ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS device_id TEXT;
ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS last_usage TIMESTAMP WITH TIME ZONE;
ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS platform TEXT;
ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS app_version TEXT;

-- E. Register Client (Updated for Mobile App & Device Tracking)
-- Parameter order: p_address, p_business_name, p_country, p_device_id, p_email, p_gst_tax_number, p_mobile_no, p_password_hash, p_referral_code, p_store_name, p_username, p_business_type
CREATE OR REPLACE FUNCTION register_client(
    p_address TEXT,
    p_business_name TEXT,
    p_country TEXT,
    p_email TEXT,
    p_gst_tax_number TEXT,
    p_mobile_no TEXT,
    p_password_hash TEXT,
    p_store_name TEXT,
    p_username TEXT,
    p_referral_code TEXT DEFAULT NULL,
    p_device_id TEXT DEFAULT NULL,
    p_business_type TEXT DEFAULT 'Tailoring'
) RETURNS INT AS $$
DECLARE
    v_client_id INT;
    v_business_code TEXT;
    v_expiry TIMESTAMP;
BEGIN
    -- Generate unique business code
    v_business_code := 'AZ' || TO_CHAR(NOW(), 'DDMM') || FLOOR(RANDOM() * 9000 + 1000)::TEXT;
    
    -- Set 15-day trial expiry
    v_expiry := NOW() + INTERVAL '15 days';

    INSERT INTO public.clients (
        business_code, business_name, store_name, mobile_no, 
        email, address, country, business_type, 
        username, password_hash, 
        referral_code, device_id,
        is_active, expiry_date
    ) VALUES (
        v_business_code, p_business_name, p_store_name, p_mobile_no, 
        p_email, p_address, p_country, p_business_type, 
        COALESCE(p_username, p_mobile_no),
        p_password_hash,
        p_referral_code, p_device_id,
        TRUE, v_expiry
    ) RETURNING client_id INTO v_client_id;

    -- Create initial trial subscription record
    INSERT INTO public.client_subscriptions (client_id, start_date, expiry_date, is_trial, is_active)
    VALUES (v_client_id, NOW(), v_expiry, TRUE, TRUE);

    -- Log the activity
    INSERT INTO public.notifications (title, message, type)
    VALUES ('New Registration', 'New client ' || p_business_name || ' registered successfully.', 'SUCCESS');

    RETURN v_client_id;
END;
$$ LANGUAGE plpgsql;

-- F. Client Login with Device Verification
-- Logic: If device_id is null in DB, save the current device_id.
-- If device_id exists, it MUST match the current device_id.
CREATE OR REPLACE FUNCTION client_login(
    p_username TEXT,
    p_password_hash TEXT,
    p_device_id TEXT
) RETURNS JSON AS $$
DECLARE
    v_client RECORD;
BEGIN
    SELECT * INTO v_client FROM public.clients 
    WHERE (username = p_username OR mobile_no = p_username) 
      AND password_hash = p_password_hash 
      AND deleted_at IS NULL;

    IF NOT FOUND THEN
        RETURN json_build_object('success', false, 'message', 'Invalid username or password');
    END IF;

    IF NOT v_client.is_active THEN
        RETURN json_build_object('success', false, 'message', 'Account is inactive. Please contact support.');
    END IF;

    -- Device Verification Logic
    IF v_client.device_id IS NULL OR v_client.device_id = '' THEN
        -- First time login or device not set, capture it
        UPDATE public.clients SET device_id = p_device_id WHERE client_id = v_client.client_id;
    ELSIF v_client.device_id != p_device_id THEN
        -- Device mismatch
        RETURN json_build_object('success', false, 'message', 'This account is linked to another device. Please login from your registered device.');
    END IF;

    RETURN json_build_object(
        'success', true, 
        'client_id', v_client.client_id,
        'business_name', v_client.business_name,
        'business_code', v_client.business_code,
        'expiry_date', v_client.expiry_date
    );
END;
$$ LANGUAGE plpgsql;

-- 4. SEED DATA (INITIAL SETUP)
--------------------------------------------
INSERT INTO public.countries (name, currency_symbol, phone_prefix) 
VALUES 
    ('India', '₹', '+91'),
    ('UAE', 'AED', '+971'),
    ('Saudi Arabia', 'SAR', '+966')
ON CONFLICT (name) DO NOTHING;

-- Regional Subscription Plans
ALTER TABLE public.subscription_plans ADD COLUMN IF NOT EXISTS country TEXT DEFAULT 'India';

-- Clear and re-seed to ensure correct country mapping
TRUNCATE public.subscription_plans CASCADE;

INSERT INTO public.subscription_plans (plan_name, duration_days, price, country, is_active)
VALUES 
    ('1 Month', 30, 1499, 'India', TRUE),
    ('3 Months', 90, 3999, 'India', TRUE),
    ('6 Months', 180, 7499, 'India', TRUE),
    ('1 Year', 365, 12999, 'India', TRUE),
    
    ('1 Month', 30, 99, 'UAE', TRUE),
    ('3 Months', 90, 249, 'UAE', TRUE),
    ('6 Months', 180, 449, 'UAE', TRUE),
    ('1 Year', 365, 799, 'UAE', TRUE),

    ('1 Month', 30, 100, 'Saudi Arabia', TRUE),
    ('3 Months', 90, 260, 'Saudi Arabia', TRUE),
    ('6 Months', 180, 480, 'Saudi Arabia', TRUE),
    ('1 Year', 365, 850, 'Saudi Arabia', TRUE);

-- Seed Admin Users with Permissions
INSERT INTO public.admin_users (email, password_hash, full_name, role, permissions, is_active)
VALUES 
    ('azeoratechnologies@gmail.com', 'Azeez@786', 'Azeez Mohammad', 'admin', 
     ARRAY['dashboard','subscriptions','crm','plans','coupons','reports','locations','users','payments'], TRUE),
    ('Asif.ashu143@gmail.com', 'Asif@786', 'Asif', 'user', 
     ARRAY['subscriptions','crm'], TRUE)
ON CONFLICT (email) DO UPDATE SET
    permissions = EXCLUDED.permissions,
    is_active = EXCLUDED.is_active,
    role = EXCLUDED.role;
