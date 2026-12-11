-- 067_sponsors.sql - Modulo de Sponsors
CREATE TABLE IF NOT EXISTS sponsors (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL UNIQUE,
    company_name TEXT NOT NULL,
    logo_url TEXT,
    website TEXT,
    industry TEXT,
    description TEXT,
    verified INTEGER DEFAULT 0,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS sponsorship_packages (
    id TEXT PRIMARY KEY,
    event_id TEXT NOT NULL,
    organizer_id TEXT NOT NULL,
    name TEXT NOT NULL,
    description TEXT,
    price REAL NOT NULL,
    currency TEXT DEFAULT 'USD',
    slots_total INTEGER DEFAULT 1,
    slots_taken INTEGER DEFAULT 0,
    benefits_json TEXT,
    deadline TEXT,
    active INTEGER DEFAULT 1,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS sponsorship_applications (
    id TEXT PRIMARY KEY,
    package_id TEXT NOT NULL,
    sponsor_id TEXT NOT NULL,
    status TEXT DEFAULT 'pending',
    payment_id TEXT,
    message TEXT,
    applied_at TEXT DEFAULT CURRENT_TIMESTAMP,
    reviewed_at TEXT
);

CREATE TABLE IF NOT EXISTS event_sponsors (
    id TEXT PRIMARY KEY,
    event_id TEXT NOT NULL,
    sponsor_id TEXT NOT NULL,
    package_id TEXT NOT NULL,
    logo_display_url TEXT,
    added_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_packages_event ON sponsorship_packages(event_id);
CREATE INDEX IF NOT EXISTS idx_applications_package ON sponsorship_applications(package_id);
