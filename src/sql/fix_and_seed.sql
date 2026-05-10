-- 1. Fix Permissions for Leads table
GRANT ALL ON TABLE public.leads TO anon;
GRANT ALL ON TABLE public.leads TO authenticated;
GRANT ALL ON TABLE public.leads TO service_role;
GRANT USAGE, SELECT ON SEQUENCE leads_lead_id_seq TO anon;
GRANT USAGE, SELECT ON SEQUENCE leads_lead_id_seq TO authenticated;
GRANT USAGE, SELECT ON SEQUENCE leads_lead_id_seq TO service_role;

-- 2. Insert Default Subscription Plans
INSERT INTO public.subscription_plans (plan_name, duration_days, price, discount)
VALUES 
('1 Month', 30, 1499.00, 0),
('3 Months', 90, 3999.00, 10),
('6 Months', 180, 6999.00, 15),
('1 Year', 365, 11999.00, 20)
ON CONFLICT DO NOTHING;

-- 3. Insert Default Coupons
INSERT INTO public.coupons (coupon_code, discount_type, discount_value, valid_from, valid_to)
VALUES 
('WELCOME10', 'PERCENT', 10.00, NOW(), NOW() + INTERVAL '1 year'),
('SAVE500', 'FIXED', 500.00, NOW(), NOW() + INTERVAL '6 months')
ON CONFLICT DO NOTHING;

-- 4. Fix clients table (Ensure city is address)
-- Already handled in controller, but good to check.
-- ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS city TEXT; -- Optional if we want both
