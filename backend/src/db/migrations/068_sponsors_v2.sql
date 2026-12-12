-- 067_sponsors_v2.sql - Modulo de Sponsors Profesional
-- Basado en open-event-orchestrator + match-my-sponser-web

CREATE TABLE IF NOT EXISTS sponsors (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL UNIQUE,
    company_name TEXT NOT NULL,
    company_logo TEXT,
    website TEXT,
    industry TEXT,
    description TEXT,
    country TEXT,
    verified INTEGER DEFAULT 0,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS sponsorship_packages (
    id TEXT PRIMARY KEY,
    event_id TEXT NOT NULL,
    organizer_id TEXT NOT NULL,
    name TEXT NOT NULL,
    tier INTEGER NOT NULL DEFAULT 1,
    price REAL NOT NULL,
    currency TEXT DEFAULT 'USD',
    description TEXT,
    benefits_json TEXT,
    max_sponsors INTEGER DEFAULT 1,
    slots_taken INTEGER DEFAULT 0,
    is_active INTEGER DEFAULT 1,
    deadline TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS sponsorship_inquiries (
    id TEXT PRIMARY KEY,
    package_id TEXT NOT NULL,
    sponsor_id TEXT NOT NULL,
    status TEXT DEFAULT 'pending',
    contact_name TEXT,
    contact_email TEXT,
    contact_phone TEXT,
    message TEXT,
    payment_provider TEXT,
    payment_id TEXT,
    amount_paid REAL,
    paid_at TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS edition_sponsors (
    id TEXT PRIMARY KEY,
    event_id TEXT NOT NULL,
    sponsor_id TEXT NOT NULL,
    package_id TEXT,
    inquiry_id TEXT,
    status TEXT DEFAULT 'prospect',
    confirmed_at TEXT,
    paid_at TEXT,
    amount REAL,
    notes TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS sponsor_deliverables (
    id TEXT PRIMARY KEY,
    edition_sponsor_id TEXT NOT NULL,
    title TEXT NOT NULL,
    description TEXT,
    proof_url TEXT,
    status TEXT DEFAULT 'pending',
    feedback TEXT,
    due_date TEXT,
    submitted_at TEXT,
    approved_at TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS sponsor_matches (
    id TEXT PRIMARY KEY,
    event_id TEXT NOT NULL,
    sponsor_id TEXT NOT NULL,
    score REAL NOT NULL,
    factors_json TEXT,
    status TEXT DEFAULT 'pending',
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS sponsor_messages (
    id TEXT PRIMARY KEY,
    conversation_id TEXT NOT NULL,
    sender_id TEXT NOT NULL,
    content TEXT NOT NULL,
    read_flag INTEGER DEFAULT 0,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS sponsor_conversations (
    id TEXT PRIMARY KEY,
    event_id TEXT NOT NULL,
    sponsor_id TEXT NOT NULL,
    organizer_id TEXT NOT NULL,
    last_message TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_packages_event ON sponsorship_packages(event_id);
CREATE INDEX IF NOT EXISTS idx_inquiries_package ON sponsorship_inquiries(package_id);
CREATE INDEX IF NOT EXISTS idx_inquiries_sponsor ON sponsorship_inquiries(sponsor_id);
CREATE INDEX IF NOT EXISTS idx_edition_sponsors_event ON edition_sponsors(event_id);
CREATE INDEX IF NOT EXISTS idx_deliverables_sponsor ON sponsor_deliverables(edition_sponsor_id);
CREATE INDEX IF NOT EXISTS idx_matches_event ON sponsor_matches(event_id);
