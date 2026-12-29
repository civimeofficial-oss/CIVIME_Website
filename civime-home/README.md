# CIVIME frontend

This React 18 and TypeScript app extends the CIVIME homepage with the marketplace screens from the Figma Make export. Vite builds the frontend. The logo, laptop image and hero layout come from the original CIVIME repository.

## Run locally

Use Node.js 22.12 or later and npm. Open a terminal in the folder containing this README and package.json.

Copy `.env.example` to `.env.local` for local development. Set `VITE_API_URL` to your backend origin when it differs from the local default.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. For a production check, run `npm run build` followed by `npm run preview`. A static host should serve `dist/` at the site root and rewrite unknown page routes to `index.html` so a refresh on a project or profile works.

## Where to edit

| Change | Start here |
| --- | --- |
| Reorder or remove a homepage section | `src/pages/Home.tsx` |
| Edit one section | The matching file in `src/home/`, such as `FeaturedProjects.tsx` or `OurEngineers.tsx` |
| Edit the title, intro, buttons or figures | `src/components/HeroCopy.tsx` |
| Change the laptop or either floating link | `src/components/HeroVisual.tsx` |
| Adjust CIVIME colors and card motion | `src/styles/hero.css` |
| Replace the logo | `src/assets/civime-logo.png`, used by `src/components/Logo.tsx` |
| Edit navigation or footer links | `src/components/Header.tsx` and `Footer.tsx` |
| Add a project, engineer, category or city | `src/data/catalog.ts` |
| Edit search matching | `src/data/search.ts` |
| Add or replace catalog photos | `public/civime/` |
| Edit a page or add a URL | `src/pages/` and the routes in `src/App.tsx` |
| Update form fields and validation | `src/pages/Accounts.tsx`, `src/pages/Contact.tsx` and `src/components/FieldsForm.tsx` |

### Hero

The original desktop canvas is 1195 × 672. Below 900px the copy and image stack. The colors are `--accent-light` and `--accent-orange` at the top of `src/styles/hero.css`. Search for `float-card` to change the travel distance or the two durations. Motion stops when reduced motion is enabled on the device.

### Marketplace

The homepage shows the first three projects and the first four engineers. Keep each catalog ID unique. Use a WebP filename without its extension for `image`, `gallery` and `portfolio`. The project `budget` number is a zero-based index into the budgets list. Higher `order` values appear first when sorting by newest.

Shared colors and fonts live in `src/App.css`. The hero and header use plain CSS in `src/styles/`. The marketplace uses Tailwind utility classes, with shared button and panel styles in `src/styles/classes.ts`. Fonts are bundled locally.

### Backend-backed features

Contact messages, account registration and login use the Express/PostgreSQL backend. Customer projects and account profile edits are saved to PostgreSQL. Engineer registrations create a provider account and a directory profile. Provider inquiries, request decisions, and the provider workspace use the backend. Local development defaults to `http://localhost:5000`; set `VITE_API_URL` to the deployed backend origin before building the production frontend.

Password resets are currently handled by CIVIME support. The reset page opens a prefilled support email and does not claim to have sent a reset request.

The catalog and dashboard sample figures remain illustrative. See `../civime-backend/README.md` for database and backend setup.
