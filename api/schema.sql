CREATE TABLE IF NOT EXISTS leads (
  id TEXT PRIMARY KEY,
  created_at TEXT NOT NULL,
  name TEXT,
  need TEXT NOT NULL,
  budget TEXT NOT NULL,
  timeline TEXT NOT NULL,
  label TEXT NOT NULL CHECK (label IN ('HOT', 'BROWSING')),
  reason TEXT NOT NULL,
  transcript_summary TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_leads_created_at ON leads (created_at DESC);
