-- Adds the engineer profile fields submitted by the registration form.
-- Safe to run more than once on an existing CIVIME database.
ALTER TABLE users ADD COLUMN IF NOT EXISTS location TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS specialization TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS qualifications TEXT;
