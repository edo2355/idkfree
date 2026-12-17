CREATE TABLE IF NOT EXISTS venue_layouts (
    id TEXT PRIMARY KEY,
    owner_id TEXT NOT NULL,
    event_id TEXT,
    parent_id TEXT,
    root_id TEXT NOT NULL,
    version_num INTEGER NOT NULL DEFAULT 1,
    change_summary TEXT,
    wizard_step INTEGER DEFAULT 0,
    status TEXT DEFAULT 'draft',
    data_json TEXT,
    layout_json TEXT,
    visibility TEXT DEFAULT 'private',
    location_type TEXT,
    container_shape TEXT,
    event_kind TEXT,
    event_subtype TEXT,
    source_venue_id TEXT,
    verified_by TEXT,
    verified_at TEXT,
    rating_avg REAL DEFAULT 0,
    rating_count INTEGER DEFAULT 0,
    fork_count INTEGER DEFAULT 0,
    view_count INTEGER DEFAULT 0,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_vlayouts_owner       ON venue_layouts(owner_id);
CREATE INDEX IF NOT EXISTS idx_vlayouts_event       ON venue_layouts(event_id);
CREATE INDEX IF NOT EXISTS idx_vlayouts_visibility  ON venue_layouts(visibility);
CREATE INDEX IF NOT EXISTS idx_vlayouts_parent      ON venue_layouts(parent_id);
CREATE INDEX IF NOT EXISTS idx_vlayouts_root        ON venue_layouts(root_id);
CREATE INDEX IF NOT EXISTS idx_vlayouts_location    ON venue_layouts(location_type);
CREATE INDEX IF NOT EXISTS idx_vlayouts_eventkind   ON venue_layouts(event_kind, event_subtype);
CREATE INDEX IF NOT EXISTS idx_vlayouts_status      ON venue_layouts(status);
