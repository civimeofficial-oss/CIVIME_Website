BEGIN;

-- Customer workspace records are keyed to the account that owns them.
CREATE TABLE IF NOT EXISTS customer_projects (
  id TEXT PRIMARY KEY,
  customer_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  image TEXT,
  created DATE NOT NULL DEFAULT CURRENT_DATE,
  end_date DATE,
  progress INT NOT NULL DEFAULT 0 CHECK (progress >= 0 AND progress <= 100),
  type TEXT NOT NULL DEFAULT 'Residential',
  status TEXT NOT NULL DEFAULT 'progress',
  engineer_id TEXT,
  brief TEXT,
  concept_date DATE,
  plan TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_customer_projects_customer
  ON customer_projects(customer_id, created_at DESC);

CREATE TABLE IF NOT EXISTS customer_favorites (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  item_type TEXT NOT NULL CHECK (item_type IN ('project', 'engineer')),
  item_id TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (customer_id, item_type, item_id)
);

CREATE INDEX IF NOT EXISTS idx_customer_favorites_customer
  ON customer_favorites(customer_id, created_at DESC);

-- The current booking endpoint supports both service bookings and project inquiries.
ALTER TABLE bookings ALTER COLUMN service_id DROP NOT NULL;
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS project_id TEXT REFERENCES projects(id) ON DELETE SET NULL;
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS engineer_id TEXT REFERENCES engineers(id) ON DELETE SET NULL;
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS title TEXT;
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS category TEXT;
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS location TEXT;
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS budget TEXT;

COMMIT;
