# CIVIME

CIVIME is a React and TypeScript website with an Express and PostgreSQL API.

## Run locally

1. Install frontend dependencies with `npm --prefix civime-home ci`.
2. Install backend dependencies with `npm --prefix civime-backend ci`.
3. Copy `civime-backend/.env.example` to `civime-backend/.env` and set local database credentials, `AUTH_SECRET`, and `CORS_ORIGIN`.
4. Apply the SQL migrations listed in `civime-backend/README.md` to your database.
5. Start the API with `npm run dev:backend` and the frontend with `npm run dev:home`.

The Vite development server uses `http://localhost:5000` as its API by default. Set `VITE_API_URL` in the frontend environment before a production build.

## Useful commands

- `npm run dev:home` starts Vite.
- `npm run build:home` builds the frontend.
- `npm run dev:backend` starts the API with nodemon.
- `npm run start:backend` starts the API in production mode.

See [civime-home/README.md](civime-home/README.md) for frontend details and [civime-backend/README.md](civime-backend/README.md) for API and database setup.
