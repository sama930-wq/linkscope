# LinkScope

Smart link intelligence platform: save links, extract metadata, generate short URLs + QR codes, monitor link health, and track privacy-first click analytics. Built as a real full-stack app (Next.js + PostgreSQL) for the Software Team Challenge.

## Live / Demo
- Live: https://linkscope-beryl.vercel.app (reference deployment)
- Demo: `demo@linkscope.dev` / `DemoUser123!`

> If you deploy your own copy, update these links.

## What it does
- **Auth:** register, login, forgot/reset password, profile, protected routes, roles (USER/ADMIN).
- **Link management:** add/edit/delete links, short URL (`/r/:code`), collections, tags, notes, favorites, search/filter/sort, QR code (SVG/PNG).
- **Link intelligence:** metadata extraction (title/description/image/favicon/site), HTTP health checks, broken-link detection, last-checked time, problem alerts.
- **Analytics:** totals, clicks over time, top links, device/referrer/country breakdown, per-link stats. Clicks are recorded from real redirect requests (no mock data).
- **Admin:** user management, platform stats, link monitoring, reports, audit log.

## Tech stack
- **Frontend:** Next.js (App Router), React, TypeScript, Tailwind CSS, Recharts, Lucide icons.
- **Backend:** Next.js Route Handlers (`/api/*`) REST-style JSON API.
- **Database:** PostgreSQL + Prisma ORM.
- **Auth:** Auth.js (NextAuth) credentials + JWT sessions, bcrypt password hashing.
- **Validation:** Zod.
- **Link tools:** cheerio (metadata), built-in fetch (health checks), nanoid (short codes), qrcode (QR).

Why: one TypeScript codebase for UI+API, real relational DB for links/clicks/checks, fast 5-day delivery, easy Vercel deployment. See `docs/RESEARCH.md`.

## Design, language & motion
- **Brand type:** Work Sans for the Latin wordmark and headings; Reem Kufi for the Arabic wordmark; IBM Plex Sans Arabic for Arabic body text; Inter for Latin body text.
- **Intro:** Great Vibes wordmark typed letter by letter once per browser session, skippable, replayed from the landing footer.
- **Languages:** full English/Arabic dictionaries, server-side language detection (cookie → `Accept-Language`), RTL layout, localized numbers/dates, device/country labels and API errors.
- **Motion:** calm page transitions (fade + 8px rise), animated landing background, and scroll position restoration on refresh. Everything respects `prefers-reduced-motion`.

## Project structure
```text
.
├── docs/
│   ├── RESEARCH.md          # research, competitors, decisions, sources
│   ├── ARCHITECTURE.md      # system/frontend/backend design
│   ├── DATABASE_SCHEMA.md   # ERD summary + Prisma schema
│   └── API.md               # REST API documentation
├── prisma/
│   ├── schema.prisma        # PostgreSQL schema
│   └── migrations/          # SQL migrations (use `prisma migrate deploy` in production)
├── scripts/
│   └── local-db.mjs         # bundled local PostgreSQL (embedded-postgres)
├── src/
│   ├── app/                 # Next.js App Router (pages + API routes)
│   │   ├── api/             # REST endpoints
│   │   ├── (auth)/          # login/register/forgot-password
│   │   ├── (dashboard)/     # app pages
│   │   ├── (admin)/         # admin pages
│   │   └── r/[code]/        # public short-link redirect
│   ├── components/          # UI/components
│   ├── lib/                 # db, auth, validators, metadata, health, safety
│   ├── hooks/
│   └── types/
├── .env.example
├── package.json
└── README.md
```

## Local setup

### Prerequisites
- Node.js 20+
- npm
- One of:
  - nothing else for the built-in local PostgreSQL (`npm run db:local`), or
  - a PostgreSQL database (local, Neon, Supabase, or Vercel Postgres)

### Quick start (bundled local PostgreSQL)
No separate database server needed — `embedded-postgres` ships the binaries:
```bash
npm install
cp .env.example .env    # then fill in the secrets (DATABASE_URL can stay as-is for db:local)
npm run db:local        # terminal 1: starts PostgreSQL on port 5433 (data in .pgdata/)
npm run db:setup        # terminal 2: creates tables and seeds demo data
npm run dev             # terminal 2
```
Open http://localhost:3000 and sign in with:
- Demo user: `demo@linkscope.dev` / `DemoUser123!`
- Admin: `admin@linkscope.dev` / `AdminUser123!`

The local connection string used above is:
```text
postgresql://postgres:postgres@localhost:5433/linkscope?schema=public
```

### Using your own PostgreSQL instead

### 1) Install
```bash
npm install
```

### 2) Environment variables
Copy `.env.example` to `.env` and fill values:
```bash
cp .env.example .env
```
Required:
- `DATABASE_URL` - PostgreSQL connection string
- `AUTH_SECRET` - long random secret
- `NEXT_PUBLIC_APP_URL` / `APP_URL` - e.g. `http://localhost:3000`
- `VISITOR_HASH_SALT` - random salt for privacy-friendly unique counts
- `CRON_SECRET` - protects health-check cron endpoint

### 3) Database
```bash
npm run db:generate
npm run db:push      # or: npm run db:migrate
npm run db:seed      # optional demo data
```

### 4) Run
```bash
npm run dev
```
Open http://localhost:3000.

## Scripts
- `npm run dev` - start dev server
- `npm run build` - production build
- `npm run start` - run production build
- `npm run lint` - lint
- `npm run test` - run tests (Vitest)
- `npm run db:generate` - generate Prisma client
- `npm run db:migrate` - create/apply migration (dev)
- `npm run db:push` - push schema (quick dev)
- `npm run db:seed` - seed demo data

## API
See [`docs/API.md`](docs/API.md). All API responses use:
```json
{ "ok": true, "data": {} }
```
or
```json
{ "ok": false, "error": { "code": "...", "message": "...", "details": {} } }
```

## Security notes
- Passwords hashed with bcrypt; sessions via Auth.js httpOnly cookies.
- Protected routes via middleware + server-side checks.
- Every link query is scoped to the owner; admin routes require `ADMIN` role.
- Zod validation on all write endpoints.
- URL safety: only http/https; blocks localhost/private/link-local targets to reduce SSRF.
- Scraped metadata is stored as text and rendered as text (no HTML injection).
- No raw IPs stored for analytics; visitor uniqueness uses salted daily hash.
- Secrets in env vars; `.env` is gitignored.

## Testing
```bash
npm run test
```
Recommended manual test checklist:
- Register/login/logout/forgot-password/reset.
- Create link -> metadata appears -> short URL redirects -> click counted.
- Edit/delete/favorite/tag/collection/filter/search.
- QR download.
- Manual health check + broken-link status.
- Analytics charts change after real clicks.
- Admin can view users/links/reports; normal user cannot access admin.

## Deployment (Vercel + Supabase)
The production setup is fully Git-driven: push to `main` on GitHub and
Vercel rebuilds/redeploys automatically, applying any pending Prisma
migrations to Supabase during the build (`vercel.json` build command).

1. **Supabase:** create a project, then take the connection strings from
   Project Settings → Database:
   - `DATABASE_URL` — transaction pooler (port `6543`, append `?pgbouncer=true&connection_limit=1`).
   - `DIRECT_URL` — session pooler (port `5432`), used by migrations.
2. **First-time schema + seed** (once, from your machine):
   `npx prisma migrate deploy` then `npm run db:seed` against the Supabase URLs.
3. **Vercel:** import the GitHub repo (`sama930-wq/linkscope`) so every push
   to `main` auto-deploys. Set the env vars from `.env.example`
   (`DATABASE_URL`, `DIRECT_URL`, `AUTH_SECRET`, `AUTH_URL`, `NEXTAUTH_URL`,
   `NEXT_PUBLIC_APP_URL`, `APP_URL`, `VISITOR_HASH_SALT`, `CRON_SECRET`) for
   Production (and Preview if you want previews to reach the same DB).
4. **Build:** `vercel.json` runs `prisma migrate deploy && prisma generate && next build`,
   so schema changes committed as Prisma migrations reach Supabase on deploy.
5. **Health-check cron:** `vercel.json` schedules `GET /api/cron/health-check`
   daily at 06:00 UTC; Vercel sends `Authorization: Bearer $CRON_SECRET`
   automatically. `POST` works too for external schedulers.

## Team workflow
- Work on feature branches, open PRs, meaningful commits.
- No single final-day "upload everything" commit.
- Track tasks as GitHub Issues.
- Every member must understand and be able to explain their code.

## Docs
- [Research](docs/RESEARCH.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Database schema](docs/DATABASE_SCHEMA.md)
- [API docs](docs/API.md)
