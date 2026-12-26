# CIVIME backend

## Run locally

Install dependencies, create `.env` from `.env.example`, and set a PostgreSQL connection string and a long random `AUTH_SECRET`.

```sh
npm ci
npm run dev
```

The API listens on port 5000 by default. Set `PORT` to change it. Set `VITE_API_URL` in the frontend environment if the API is hosted somewhere other than `http://localhost:5000`.

## Database setup

For a new database, apply the SQL files in this order:

1. `sql/001_create_marketplace.sql`
2. `sql/002_seed.sql`
3. `sql/005_civime_catalog_tables.sql`
4. `sql/006_user_profile_fields.sql`
5. `sql/007_customer_workspace.sql`

`sql/003_test.sql` contains read-only queries. `sql/004_update_to_web.sql` is an older service catalog update and is not required for the current CIVIME catalog setup.

The API signs seven-day bearer tokens with `AUTH_SECRET`. Keep the same secret across backend restarts in deployed environments. If it is missing, the backend generates an in-memory development secret and existing tokens stop working after restart.
