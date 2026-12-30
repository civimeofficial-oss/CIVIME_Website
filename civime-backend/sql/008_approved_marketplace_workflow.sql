BEGIN;

-- CIVIME reviews engineer profiles before they can appear in the public directory.
ALTER TABLE provider_profiles
  ADD COLUMN IF NOT EXISTS is_verified BOOLEAN NOT NULL DEFAULT FALSE;

-- Customer-created work stays private until its assigned engineer accepts and completes it.
ALTER TABLE customer_projects
  ADD COLUMN IF NOT EXISTS location TEXT,
  ADD COLUMN IF NOT EXISTS accepted_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS completed_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_customer_projects_engineer_status
  ON customer_projects(engineer_id, status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_customer_projects_public_completed
  ON customer_projects(status, accepted_at, completed_at DESC);

COMMIT;
