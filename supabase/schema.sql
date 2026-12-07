-- =============================================================================
-- ODDHAUSE OS — PostgreSQL / Supabase Relational Architecture & RBAC Security
-- Single-Agency Architecture exclusively for ODDHAUSE (Powered by MNovate)
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. PROFILES & USERS
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email TEXT UNIQUE NOT NULL,
    full_name TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'EMPLOYEE' CHECK (role IN (
        'SUPER_ADMIN', 'CHAIR', 'ADMIN', 'PROJECT_MANAGER', 'EMPLOYEE', 'CONTRACTOR'
    )),
    avatar_url TEXT,
    title TEXT,
    status TEXT NOT NULL DEFAULT 'Active' CHECK (status IN ('Active', 'Invited', 'Deactivated')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Seed Super Admin Account (additional users are provisioned by Super Admin)
INSERT INTO public.profiles (email, full_name, role, title, status)
VALUES 
    ('admin@oddhause.com', 'Mohammed Nadeem A', 'ADMIN', 'Founder & Admin', 'Active')
ON CONFLICT (email) DO UPDATE SET 
    role = EXCLUDED.role,
    title = EXCLUDED.title,
    full_name = EXCLUDED.full_name;

-- Automatically create/sync public.profiles whenever a user is created in Supabase Auth
CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS TRIGGER AS $$
DECLARE
    resolved_name TEXT;
    resolved_role TEXT;
BEGIN
    resolved_name := COALESCE(
        NULLIF(NEW.raw_user_meta_data ->> 'full_name', ''),
        split_part(NEW.email, '@', 1)
    );
    resolved_role := COALESCE(
        NULLIF(NEW.raw_user_meta_data ->> 'role', ''),
        'EMPLOYEE'
    );
    IF resolved_role NOT IN ('SUPER_ADMIN', 'CHAIR', 'ADMIN', 'PROJECT_MANAGER', 'EMPLOYEE', 'CONTRACTOR') THEN
        resolved_role := 'EMPLOYEE';
    END IF;

    INSERT INTO public.profiles (id, email, full_name, role, title, status)
    VALUES (NEW.id, lower(NEW.email), resolved_name, resolved_role, 'Team Member', 'Active')
    ON CONFLICT (email) DO UPDATE SET
        id = EXCLUDED.id,
        full_name = COALESCE(NULLIF(public.profiles.full_name, ''), EXCLUDED.full_name);

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_auth_user();

-- Automatically remove public.profiles when a user is deleted from Supabase Auth
CREATE OR REPLACE FUNCTION public.handle_deleted_auth_user()
RETURNS TRIGGER AS $$
BEGIN
    DELETE FROM public.profiles WHERE id = OLD.id OR lower(email) = lower(OLD.email);
    RETURN OLD;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_deleted ON auth.users;
CREATE TRIGGER on_auth_user_deleted
    AFTER DELETE ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_deleted_auth_user();

-- 2. CLIENTS
CREATE TABLE IF NOT EXISTS public.clients (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    slug TEXT UNIQUE NOT NULL,
    logo TEXT DEFAULT 'OH',
    status TEXT NOT NULL DEFAULT 'Active' CHECK (status IN ('Active', 'Onboarding', 'On Hold', 'Archived')),
    industry TEXT NOT NULL,
    scope_of_work TEXT[] DEFAULT '{}',
    account_manager TEXT NOT NULL,
    contact_person TEXT,
    contact_email TEXT,
    contract_value NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    amount_received NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    outstanding_balance NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    project_expenses NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    net_earnings NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    payment_method TEXT,
    payment_status TEXT,
    next_milestone_date TEXT,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. PROJECTS
CREATE TABLE IF NOT EXISTS public.projects (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    client_id TEXT NOT NULL REFERENCES public.clients(id) ON DELETE RESTRICT,
    client_name TEXT NOT NULL,
    service_category TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'In Production' CHECK (status IN (
        'Brief Received', 'Planning', 'Script Development', 'In Production', 'Review', 'Approved', 'Completed'
    )),
    progress INTEGER NOT NULL DEFAULT 0 CHECK (progress >= 0 AND progress <= 100),
    assigned_members TEXT[] DEFAULT '{}',
    start_date DATE NOT NULL DEFAULT CURRENT_DATE,
    deadline DATE NOT NULL,
    contract_value NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    amount_received NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    outstanding_amount NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    project_expenses NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    net_earnings NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    description TEXT,
    priority TEXT NOT NULL DEFAULT 'Medium' CHECK (priority IN ('Low', 'Medium', 'High', 'Urgent')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 4. DELIVERABLES
CREATE TABLE IF NOT EXISTS public.deliverables (
    id TEXT PRIMARY KEY,
    project_id TEXT NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
    project_title TEXT NOT NULL,
    client_id TEXT NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
    client_name TEXT NOT NULL,
    title TEXT NOT NULL,
    service_type TEXT NOT NULL,
    format TEXT NOT NULL CHECK (format IN (
        'Video 4K', 'Reel 9:16', 'Static Creative', 'Carousel', 'Copy Doc', 'Poster', 'Web Architecture', 'Brand Identity'
    )),
    version TEXT NOT NULL DEFAULT 'v1.0',
    status TEXT NOT NULL DEFAULT 'Draft' CHECK (status IN (
        'Draft', 'Pending', 'Internal Review', 'Client Review', 'Changes Requested', 'Approved', 'Completed'
    )),
    assignee TEXT NOT NULL,
    due_date DATE NOT NULL,
    contract_value NUMERIC(12, 2) DEFAULT 0.00,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 5. OPERATIONAL TASKS
CREATE TABLE IF NOT EXISTS public.tasks (
    id TEXT PRIMARY KEY,
    project_id TEXT REFERENCES public.projects(id) ON DELETE SET NULL,
    project_title TEXT,
    client_id TEXT REFERENCES public.clients(id) ON DELETE SET NULL,
    client_name TEXT,
    assignee TEXT NOT NULL,
    title TEXT NOT NULL,
    description TEXT,
    status TEXT NOT NULL DEFAULT 'To Do' CHECK (status IN ('To Do', 'In Progress', 'Under Review', 'Blocked', 'Completed')),
    priority TEXT NOT NULL DEFAULT 'Medium' CHECK (priority IN ('Low', 'Medium', 'High', 'Urgent')),
    due_date DATE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 6. PROJECT EXPENSES (Accessible to Super Admin & Chairs)
CREATE TABLE IF NOT EXISTS public.expenses (
    id TEXT PRIMARY KEY,
    client_id TEXT REFERENCES public.clients(id) ON DELETE SET NULL,
    client_name TEXT NOT NULL,
    project_id TEXT REFERENCES public.projects(id) ON DELETE SET NULL,
    category TEXT NOT NULL,
    amount NUMERIC(12, 2) NOT NULL,
    expense_date DATE NOT NULL DEFAULT CURRENT_DATE,
    notes TEXT,
    receipt_attachment TEXT,
    created_by_id UUID REFERENCES public.profiles(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 7. FINANCIAL LEDGER & TRANSACTIONS (SUPER_ADMIN ONLY)
CREATE TABLE IF NOT EXISTS public.transactions (
    id TEXT PRIMARY KEY,
    client_or_vendor TEXT NOT NULL,
    description TEXT NOT NULL,
    category TEXT NOT NULL,
    type TEXT NOT NULL CHECK (type IN ('Income', 'Expense')),
    entity TEXT NOT NULL DEFAULT 'ODDHAUSE',
    status TEXT NOT NULL CHECK (status IN ('Completed', 'Pending', 'Unconfirmed')),
    date DATE NOT NULL DEFAULT CURRENT_DATE,
    amount NUMERIC(12, 2) NOT NULL,
    payment_method TEXT NOT NULL,
    paid_by TEXT,
    service_provided TEXT,
    project_value NUMERIC(12, 2),
    payment_received NUMERIC(12, 2),
    payment_status TEXT,
    due_amount NUMERIC(12, 2),
    notes TEXT,
    is_confirmed_screenshot BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 8. INVOICES (SUPER_ADMIN ONLY)
CREATE TABLE IF NOT EXISTS public.invoices (
    id TEXT PRIMARY KEY,
    client_id TEXT NOT NULL REFERENCES public.clients(id) ON DELETE RESTRICT,
    client_name TEXT NOT NULL,
    issue_date DATE NOT NULL DEFAULT CURRENT_DATE,
    due_date DATE NOT NULL,
    subtotal NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    tax NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    total_amount NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    amount_paid NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    status TEXT NOT NULL DEFAULT 'Draft' CHECK (status IN ('Draft', 'Sent', 'Paid', 'Overdue', 'Partially Paid')),
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 9. CAPITAL INVESTMENTS (SUPER_ADMIN ONLY - STRICTLY SEGREGATED)
CREATE TABLE IF NOT EXISTS public.investments (
    id TEXT PRIMARY KEY,
    investment_date DATE NOT NULL,
    investment_type TEXT NOT NULL,
    invested_in TEXT NOT NULL,
    invested_amount NUMERIC(12, 2) NOT NULL,
    returns_in TEXT NOT NULL,
    returns_amount NUMERIC(12, 2) NOT NULL,
    profit_amount NUMERIC(12, 2) NOT NULL,
    loss_amount NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    paid_by TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'Completed',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 10. SYSTEM BACKUPS & AUDIT LOGS (SUPER_ADMIN ONLY)
CREATE TABLE IF NOT EXISTS public.backups (
    id TEXT PRIMARY KEY,
    filename TEXT NOT NULL,
    size_bytes TEXT,
    tables_count INTEGER,
    records_count INTEGER,
    status TEXT DEFAULT 'Completed',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.audit_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    actor_id UUID REFERENCES public.profiles(id),
    action TEXT NOT NULL,
    resource_type TEXT NOT NULL,
    metadata JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- =============================================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.deliverables ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.investments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.backups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- Helper security function: Check user role
CREATE OR REPLACE FUNCTION public.get_user_role()
RETURNS TEXT AS $$
    SELECT role FROM public.profiles WHERE id = auth.uid();
$$ LANGUAGE sql SECURITY DEFINER;

-- 1. Profiles: Users can view profiles, but only ADMIN can insert, update, or delete
CREATE POLICY "View Profiles" ON public.profiles FOR SELECT USING (true);
CREATE POLICY "Admin Manage Profiles" ON public.profiles 
    FOR ALL USING (public.get_user_role() IN ('ADMIN', 'SUPER_ADMIN'));

-- 2. Operational Tables: Both ADMIN and CHAIR can select, insert, and update
CREATE POLICY "Operational Clients Access" ON public.clients
    FOR ALL USING (public.get_user_role() IN ('ADMIN', 'SUPER_ADMIN', 'CHAIR'));

CREATE POLICY "Operational Projects Access" ON public.projects
    FOR ALL USING (public.get_user_role() IN ('ADMIN', 'SUPER_ADMIN', 'CHAIR'));

CREATE POLICY "Operational Deliverables Access" ON public.deliverables
    FOR ALL USING (public.get_user_role() IN ('ADMIN', 'SUPER_ADMIN', 'CHAIR'));

CREATE POLICY "Operational Tasks Access" ON public.tasks
    FOR ALL USING (public.get_user_role() IN ('ADMIN', 'SUPER_ADMIN', 'CHAIR'));

CREATE POLICY "Operational Expenses Access" ON public.expenses
    FOR ALL USING (public.get_user_role() IN ('ADMIN', 'SUPER_ADMIN', 'CHAIR'));

-- 3. Financial Tables: Full Agency-wide Access for Both ADMIN and CHAIR
CREATE POLICY "Financial Transactions Access" ON public.transactions
    FOR ALL USING (public.get_user_role() IN ('ADMIN', 'SUPER_ADMIN', 'CHAIR'));

CREATE POLICY "Financial Invoices Access" ON public.invoices
    FOR ALL USING (public.get_user_role() IN ('ADMIN', 'SUPER_ADMIN', 'CHAIR'));

CREATE POLICY "Capital Investments Access" ON public.investments
    FOR ALL USING (public.get_user_role() IN ('ADMIN', 'SUPER_ADMIN', 'CHAIR'));

-- 4. Administration & System Tables: Exclusively Restricted to ADMIN
CREATE POLICY "Admin Only Backups" ON public.backups
    FOR ALL USING (public.get_user_role() IN ('ADMIN', 'SUPER_ADMIN'));

CREATE POLICY "Admin Only Audit Logs" ON public.audit_logs
    FOR ALL USING (public.get_user_role() IN ('ADMIN', 'SUPER_ADMIN'));

-- =============================================================================
-- 11. MEETINGS MODULE SCHEMA
-- =============================================================================
CREATE TABLE IF NOT EXISTS public.meetings (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    category TEXT NOT NULL CHECK (category IN ('Client', 'Outreach', 'Team')),
    status TEXT NOT NULL DEFAULT 'Scheduled' CHECK (status IN (
        'Scheduled', 'In Progress', 'Completed', 'Cancelled', 'Rescheduled', 'Missed'
    )),
    meeting_date DATE NOT NULL,
    scheduled_start_time TIME NOT NULL,
    scheduled_end_time TIME NOT NULL,
    scheduled_duration INTEGER NOT NULL DEFAULT 30, -- minutes
    actual_start_time TIME,
    actual_end_time TIME,
    actual_duration INTEGER, -- minutes
    platform TEXT NOT NULL DEFAULT 'Google Meet',
    meeting_link TEXT,
    location TEXT,
    agenda TEXT,
    description TEXT,
    organizer TEXT NOT NULL,
    assigned_chair TEXT,
    participants TEXT[] DEFAULT '{}',
    -- Client Meeting Specifics
    client_id TEXT REFERENCES public.clients(id) ON DELETE SET NULL,
    client_name TEXT,
    contact_person TEXT,
    project_id TEXT REFERENCES public.projects(id) ON DELETE SET NULL,
    project_title TEXT,
    next_meeting_date DATE,
    -- Outreach Specifics
    prospect_name TEXT,
    company_name TEXT,
    contact_email TEXT,
    contact_number TEXT,
    outreach_type TEXT,
    outreach_status TEXT,
    follow_up_date DATE,
    follow_up_actions TEXT,
    -- Team Meeting Specifics
    team_meeting_type TEXT,
    participant_scope TEXT,
    action_items TEXT[] DEFAULT '{}',
    notes TEXT,
    outcomes TEXT,
    -- Soft-delete & Audit
    is_deleted BOOLEAN DEFAULT FALSE,
    deleted_at TIMESTAMP WITH TIME ZONE,
    deleted_by TEXT,
    expires_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Meeting Participants table for relational querying
CREATE TABLE IF NOT EXISTS public.meeting_participants (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    meeting_id TEXT NOT NULL REFERENCES public.meetings(id) ON DELETE CASCADE,
    user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
    email TEXT NOT NULL,
    name TEXT NOT NULL,
    role TEXT,
    attendance_status TEXT DEFAULT 'Invited' CHECK (attendance_status IN ('Invited', 'Accepted', 'Declined', 'Attended', 'Absent')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Meeting Notifications
CREATE TABLE IF NOT EXISTS public.meeting_notifications (
    id TEXT PRIMARY KEY,
    meeting_id TEXT NOT NULL REFERENCES public.meetings(id) ON DELETE CASCADE,
    meeting_title TEXT NOT NULL,
    recipient_email TEXT NOT NULL,
    recipient_name TEXT NOT NULL,
    notification_type TEXT NOT NULL CHECK (notification_type IN ('Invitation', 'Rescheduled', 'Cancelled', 'Reminder', 'Custom Message')),
    message TEXT NOT NULL,
    channel TEXT NOT NULL DEFAULT 'In-App Dispatch',
    sent_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    is_read BOOLEAN DEFAULT FALSE
);

-- =============================================================================
-- 12. RECYCLE BIN SYSTEM (GLOBAL SOFT-DELETE & 10-DAY RECOVERY)
-- =============================================================================
CREATE TABLE IF NOT EXISTS public.recycle_bin (
    id TEXT PRIMARY KEY,
    record_id TEXT NOT NULL,
    record_type TEXT NOT NULL CHECK (record_type IN (
        'Client', 'Project', 'Deliverable', 'Task', 'Invoice', 'Transaction', 'Expense', 'Investment', 'Meeting', 'ColdCall', 'Document'
    )),
    record_name TEXT NOT NULL,
    original_location TEXT NOT NULL,
    deleted_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    deleted_by TEXT NOT NULL,
    deleted_by_id TEXT,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL, -- exactly 10 days from deleted_at
    original_data JSONB NOT NULL,
    parent_record_id TEXT,
    parent_record_type TEXT,
    associated_item_ids TEXT[] DEFAULT '{}',
    is_restored BOOLEAN DEFAULT FALSE,
    restored_at TIMESTAMP WITH TIME ZONE
);

CREATE INDEX IF NOT EXISTS idx_recycle_bin_expires_at ON public.recycle_bin(expires_at);
CREATE INDEX IF NOT EXISTS idx_recycle_bin_record_type ON public.recycle_bin(record_type);
CREATE INDEX IF NOT EXISTS idx_recycle_bin_parent_record ON public.recycle_bin(parent_record_id);

-- Enable RLS for New Tables
ALTER TABLE public.meetings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.meeting_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.meeting_notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recycle_bin ENABLE ROW LEVEL SECURITY;

-- Meetings RLS: Admin and Chair have full access; employees can view meetings they participate in
CREATE POLICY "Meetings Admin & Chair Manage" ON public.meetings
    FOR ALL USING (public.get_user_role() IN ('ADMIN', 'SUPER_ADMIN', 'CHAIR'));

CREATE POLICY "Meetings Employee View" ON public.meetings
    FOR SELECT USING (
        public.get_user_role() IN ('EMPLOYEE', 'PROJECT_MANAGER', 'CONTRACTOR')
        AND (auth.jwt() ->> 'email' = ANY(participants) OR organizer = auth.jwt() ->> 'name')
    );

CREATE POLICY "Meeting Notifications Access" ON public.meeting_notifications
    FOR ALL USING (
        public.get_user_role() IN ('ADMIN', 'SUPER_ADMIN', 'CHAIR')
        OR recipient_email = auth.jwt() ->> 'email'
    );

-- Recycle Bin RLS: Admin and Chair only; Employees strictly denied
CREATE POLICY "Recycle Bin Admin & Chair Access" ON public.recycle_bin
    FOR ALL USING (public.get_user_role() IN ('ADMIN', 'SUPER_ADMIN', 'CHAIR'));

-- Auto-expiry background cleanup routine
CREATE OR REPLACE FUNCTION public.purge_expired_recycle_bin()
RETURNS INTEGER AS $$
DECLARE
    deleted_count INTEGER;
BEGIN
    DELETE FROM public.recycle_bin 
    WHERE expires_at < NOW() AND is_restored = FALSE;
    GET DIAGNOSTICS deleted_count = ROW_COUNT;
    RETURN deleted_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =============================================================================
-- 13. COLD CALL PROSPECT MANAGEMENT (SPREADSHEET DATABASE)
-- =============================================================================
CREATE TABLE IF NOT EXISTS public.cold_calls (
    id TEXT PRIMARY KEY,
    date DATE NOT NULL DEFAULT CURRENT_DATE,
    company_name TEXT NOT NULL,
    contact_person TEXT NOT NULL,
    designation TEXT,
    phone_number TEXT,
    whatsapp_number TEXT,
    industry TEXT,
    location TEXT,
    requirement_need TEXT,
    call_status TEXT NOT NULL DEFAULT 'Not Started' CHECK (call_status IN (
        'Not Started', 'Done', 'Follow-Up Required', 'Not Reachable', 'No Answer', 'Completed'
    )),
    response TEXT NOT NULL DEFAULT 'Call Later' CHECK (response IN (
        'Yes', 'No', 'Interested', 'Not Interested', 'Call Later', 'Meeting Scheduled', 'Proposal Requested'
    )),
    follow_up_date DATE,
    follow_up_status TEXT NOT NULL DEFAULT 'Not Done' CHECK (follow_up_status IN (
        'Not Done', 'Done', 'Scheduled', 'Overdue', 'Not Required'
    )),
    priority TEXT NOT NULL DEFAULT 'Medium' CHECK (priority IN ('High', 'Medium', 'Low')),
    remarks TEXT,
    assigned_chair TEXT,
    assigned_to_email TEXT,
    is_converted_to_client BOOLEAN DEFAULT FALSE,
    converted_client_id TEXT REFERENCES public.clients(id) ON DELETE SET NULL,
    converted_at TIMESTAMP WITH TIME ZONE,
    call_logs JSONB DEFAULT '[]'::jsonb,
    is_deleted BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_cold_calls_follow_up_date ON public.cold_calls(follow_up_date);
CREATE INDEX IF NOT EXISTS idx_cold_calls_call_status ON public.cold_calls(call_status);
CREATE INDEX IF NOT EXISTS idx_cold_calls_priority ON public.cold_calls(priority);

-- =============================================================================
-- 14. COMPREHENSIVE ACTIVITY AUDIT LOG (IMMUTABLE ENTERPRISE TRAIL)
-- =============================================================================
DROP TABLE IF EXISTS public.audit_logs CASCADE;

CREATE TABLE public.audit_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    user_id TEXT NOT NULL,
    user_name TEXT NOT NULL,
    user_email TEXT NOT NULL,
    user_role TEXT NOT NULL,
    action_type TEXT NOT NULL CHECK (action_type IN (
        'CREATE', 'UPDATE', 'DELETE', 'RESTORE', 'PERMANENT_DELETE', 'STATUS_CHANGE', 'ROLE_CHANGE', 'CONVERT', 'DISPATCH'
    )),
    module TEXT NOT NULL CHECK (module IN (
        'Cold Calls', 'Clients', 'Projects', 'Deliverables', 'Tasks', 'Finance', 'Meetings', 'Documents', 'Recycle Bin', 'Admin', 'System'
    )),
    record_type TEXT NOT NULL,
    record_id TEXT NOT NULL,
    record_name TEXT NOT NULL,
    description TEXT NOT NULL,
    field_changes JSONB DEFAULT '[]'::jsonb,
    metadata JSONB DEFAULT '{}'::jsonb,
    ip_address TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_timestamp ON public.audit_logs(timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_module ON public.audit_logs(module);
CREATE INDEX IF NOT EXISTS idx_audit_logs_action_type ON public.audit_logs(action_type);
CREATE INDEX IF NOT EXISTS idx_audit_logs_user_email ON public.audit_logs(user_email);

-- Enable RLS for Cold Calls and Audit Logs
ALTER TABLE public.cold_calls ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- Cold Calls RLS: Super Admin & Chairs have full access; Employees restricted
CREATE POLICY "Cold Calls Admin & Chair Manage" ON public.cold_calls
    FOR ALL USING (public.get_user_role() IN ('ADMIN', 'SUPER_ADMIN', 'CHAIR'));

-- Audit Logs RLS: Strictly read-only for Super Admin and Chairs; Employees denied
CREATE POLICY "Audit Logs Admin & Chair Select" ON public.audit_logs
    FOR SELECT USING (public.get_user_role() IN ('ADMIN', 'SUPER_ADMIN', 'CHAIR'));

CREATE POLICY "Audit Logs Insert Operational" ON public.audit_logs
    FOR INSERT WITH CHECK (true);

-- Deny UPDATE and DELETE on audit_logs completely to enforce immutability
REVOKE UPDATE, DELETE ON public.audit_logs FROM PUBLIC, authenticated, anon;



-- =============================================================================
-- 15. DOCUMENTS & SOP VAULT (ROLE-GATED + EMPLOYEE SOP ASSIGNMENT)
-- =============================================================================
CREATE TABLE IF NOT EXISTS public.documents (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    category TEXT NOT NULL CHECK (category IN ('Invoice', 'Agreement', 'SOP', 'Other')),
    file_name TEXT NOT NULL,
    file_size TEXT,
    file_url TEXT,
    file_type TEXT DEFAULT 'application/pdf',
    client_id TEXT REFERENCES public.clients(id) ON DELETE SET NULL,
    client_name TEXT,
    project_id TEXT REFERENCES public.projects(id) ON DELETE SET NULL,
    project_title TEXT,
    uploaded_by TEXT NOT NULL,
    upload_date DATE NOT NULL DEFAULT CURRENT_DATE,
    notes TEXT,
    tags TEXT[] DEFAULT '{}',
    assigned_employee_ids TEXT[] DEFAULT '{}',
    is_archived BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE public.documents ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Documents Admin Full Access" ON public.documents
    FOR ALL USING (public.get_user_role() IN ('ADMIN', 'SUPER_ADMIN'));

CREATE POLICY "Documents Chair SOP Access" ON public.documents
    FOR ALL USING (public.get_user_role() = 'CHAIR' AND category = 'SOP')
    WITH CHECK (public.get_user_role() = 'CHAIR' AND category = 'SOP');

CREATE POLICY "Documents Employee Assigned SOP View" ON public.documents
    FOR SELECT USING (
        public.get_user_role() IN ('EMPLOYEE', 'PROJECT_MANAGER', 'CONTRACTOR')
        AND category = 'SOP'
        AND (
            auth.uid()::text = ANY(assigned_employee_ids)
            OR (auth.jwt() ->> 'email') = ANY(assigned_employee_ids)
        )
    );

GRANT SELECT, INSERT, UPDATE, DELETE ON public.documents TO authenticated;
GRANT ALL ON public.documents TO service_role;
