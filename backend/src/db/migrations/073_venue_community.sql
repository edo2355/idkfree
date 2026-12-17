CREATE TABLE IF NOT EXISTS venue_taxonomy (
    id TEXT PRIMARY KEY,
    kind TEXT NOT NULL,
    slug TEXT NOT NULL,
    label TEXT NOT NULL,
    parent_id TEXT,
    description TEXT,
    icon TEXT,
    is_system INTEGER DEFAULT 0,
    is_approved INTEGER DEFAULT 1,
    use_count INTEGER DEFAULT 0,
    created_by TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_vtax_kind_slug ON venue_taxonomy(kind, slug);
CREATE INDEX IF NOT EXISTS idx_vtax_kind             ON venue_taxonomy(kind);
CREATE INDEX IF NOT EXISTS idx_vtax_parent           ON venue_taxonomy(parent_id);
CREATE INDEX IF NOT EXISTS idx_vtax_approved         ON venue_taxonomy(is_approved);

CREATE TABLE IF NOT EXISTS venue_layout_tags (
    layout_id TEXT NOT NULL,
    taxonomy_id TEXT NOT NULL,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (layout_id, taxonomy_id)
);
CREATE INDEX IF NOT EXISTS idx_vltags_layout ON venue_layout_tags(layout_id);
CREATE INDEX IF NOT EXISTS idx_vltags_tax    ON venue_layout_tags(taxonomy_id);

CREATE TABLE IF NOT EXISTS venue_layout_ratings (
    id TEXT PRIMARY KEY,
    layout_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
    feedback TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (layout_id, user_id)
);
CREATE INDEX IF NOT EXISTS idx_vlrat_layout ON venue_layout_ratings(layout_id);
CREATE INDEX IF NOT EXISTS idx_vlrat_user   ON venue_layout_ratings(user_id);

CREATE TABLE IF NOT EXISTS venue_layout_favorites (
    user_id TEXT NOT NULL,
    layout_id TEXT NOT NULL,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id, layout_id)
);
CREATE INDEX IF NOT EXISTS idx_vlfav_layout ON venue_layout_favorites(layout_id);

CREATE TABLE IF NOT EXISTS venue_claims (
    id TEXT PRIMARY KEY,
    venue_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    status TEXT DEFAULT 'pending',
    contact_name TEXT,
    contact_email TEXT,
    contact_phone TEXT,
    proof_url TEXT,
    notes TEXT,
    verified_by TEXT,
    verified_at TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_vclaims_venue  ON venue_claims(venue_id);
CREATE INDEX IF NOT EXISTS idx_vclaims_user   ON venue_claims(user_id);
CREATE INDEX IF NOT EXISTS idx_vclaims_status ON venue_claims(status);

CREATE TABLE IF NOT EXISTS user_points (
    user_id TEXT PRIMARY KEY,
    total_points INTEGER DEFAULT 0,
    breakdown_json TEXT,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS user_points_log (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    action TEXT NOT NULL,
    points INTEGER NOT NULL,
    reference_id TEXT,
    reference_type TEXT,
    note TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_vpointslog_user    ON user_points_log(user_id);
CREATE INDEX IF NOT EXISTS idx_vpointslog_created ON user_points_log(created_at DESC);
