-- CRM Leads Table (Updated)
CREATE TABLE IF NOT EXISTS public.leads (
    lead_id          SERIAL PRIMARY KEY,
    lead_name        TEXT NOT NULL,
    business_name    TEXT NOT NULL,
    business_type    TEXT CHECK (business_type IN ('Tailoring', 'Boutique', 'Laundry')),
    city             TEXT,
    state            TEXT,
    phone            TEXT NOT NULL,
    email            TEXT,
    status           TEXT DEFAULT 'new' CHECK (status IN ('new', 'contacted', 'demo', 'converted', 'lost')),
    source           TEXT,
    assigned_to      TEXT,
    last_contact_at  TIMESTAMP,
    follow_up_at     TIMESTAMP,
    estimated_value  NUMERIC(10,2) DEFAULT 0,
    notes            TEXT,
    created_at       TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    deleted_at       TIMESTAMP
);

-- Index for status and assigned_to
CREATE INDEX IF NOT EXISTS idx_leads_status ON public.leads(status);
CREATE INDEX IF NOT EXISTS idx_leads_phone ON public.leads(phone);

-- Permissions for API access
GRANT ALL ON TABLE public.leads TO anon, authenticated, service_role;
GRANT USAGE, SELECT ON SEQUENCE leads_lead_id_seq TO anon, authenticated, service_role;
