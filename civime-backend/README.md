# CIVIME backend

## Run locally

Install dependencies, create `.env` from `.env.example`, paste the PostgreSQL connection URI from your Supabase project into `SUPABASE_DB_URL`, and set a long random `AUTH_SECRET`.

```sh
npm ci
npm run dev
```

The API listens on port 5000 by default. Set `PORT` to change it. The API allows localhost and the CIVIME production domains by default; add deployment preview origins to the comma-separated `CORS_ORIGIN` setting. Set `VITE_API_URL` in the frontend environment to the backend origin for production deployments.

The Express backend connects directly to Supabase Postgres using the `pg` driver. Keep `SUPABASE_DB_URL` and `AUTH_SECRET` in the backend `.env`; never put the database URI or a service role key in a `VITE_*` variable or frontend source. The older `DATABASE_URL` variable is still accepted for existing deployments.

## Database setup

In the Supabase dashboard, open **SQL Editor** and apply the SQL files in this order for a new database:

1. `sql/001_create_marketplace.sql`
2. `sql/002_seed.sql`
3. `sql/005_civime_catalog_tables.sql`
4. `sql/006_user_profile_fields.sql`
5. `sql/007_customer_workspace.sql`
6. `sql/008_approved_marketplace_workflow.sql`
7. `sql/009_profile_photos.sql`

`sql/003_test.sql` contains read-only queries. `sql/004_update_to_web.sql` is an older service catalog update and is not required for the current CIVIME catalog setup.

For an existing CIVIME database, apply `sql/006_user_profile_fields.sql`, `sql/007_customer_workspace.sql`, `sql/008_approved_marketplace_workflow.sql`, and `sql/009_profile_photos.sql` if they have not already been applied. Also make sure `sql/005_civime_catalog_tables.sql` has been applied before `007`, since the booking migration references its catalog tables. Migrations `008` and `009` are additive; they add engineer verification, project acceptance/completion fields, and profile photo storage.

## Marketplace publishing rules

- An engineer must fill in name, email, phone, location, specialization, and qualifications. Editing any of those fields clears the existing verification flag.
- CIVIME staff can review profiles in the frontend at `/admin/engineers`. The page uses `GET /api/admin/engineers` and `PATCH /api/admin/engineers/:userId/verification` with `{ "verified": true }`. Both API routes require a bearer token for an `admin` account. Provision admin accounts through a trusted database owner; public registration does not create admins.
- To provision an owner account, first register that account normally, then have the database owner run `UPDATE users SET role='admin' WHERE email=lower('owner@example.com');` in Supabase SQL Editor, replacing the example with the trusted account email. Sign in again to get the admin role in the session; the login page opens the verification queue.
- The public engineer directory returns only complete profiles with `provider_profiles.is_verified = TRUE`.
- Customer-created projects remain drafts until assigned to a verified engineer. Assignment creates an acceptance request. Only the assigned engineer can accept or decline; only that engineer can set progress or mark the project complete.
- Public project pages return only projects with an assigned engineer, an acceptance timestamp, and completed status/time.

The customer and engineer dashboards refresh their project lists every 15 seconds while open. The public catalog refreshes every 30 seconds and when the tab becomes visible.

The legacy seed file no longer creates demo accounts with placeholder password hashes. If an older database already has test users whose `password_hash` is the literal `demo_hash`, review and remove or reset those accounts manually.

The API signs seven-day bearer tokens with `AUTH_SECRET`. Production startup fails when it is missing. Keep a strong, stable secret across backend restarts. Development can use an in-memory fallback.

Database TLS certificate verification is enabled by default. If Node reports `self-signed certificate in certificate chain` for Supabase, download the server root certificate from **Database Settings → SSL Configuration** and set it as `SUPABASE_CA_CERT` on the backend service. Keep `DB_SSL_REJECT_UNAUTHORIZED=true`; use the CA certificate so the connection remains verified. Do not add SSL query parameters such as `sslmode` or `sslrootcert` to `SUPABASE_DB_URL`, because this service passes TLS options directly to `pg`.

For local development, you can set `SUPABASE_CA_CERT_PATH` in `civime-backend/.env` to the full path of the downloaded PEM certificate instead of pasting its contents into `SUPABASE_CA_CERT`.
