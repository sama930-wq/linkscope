# LinkScope — System Architecture

## 1. High-level architecture

```text
[Browser / Mobile]
      |
      | HTTPS
      v
[Next.js App on Vercel]
  |-- App Router pages (UI)
  |-- Route Handlers /api/* (REST API)
  |-- Server actions/helpers (auth, validation)
  |-- Background jobs (health check cron)
      |
      | Prisma ORM (TLS)
      v
[PostgreSQL (managed: Neon/Vercel Postgres/Supabase)]

External (server-side only):
  - Target websites (metadata fetch, health probe)
```

## 2. Why this shape
- One deployable unit: frontend + backend in Next.js. Matches "real backend + real DB" while keeping 5-day delivery realistic.
- Clear boundary: UI never talks to DB directly; it calls `/api/*` (REST) with JSON.
- Server-only secrets (DB URL, auth secret) never reach the browser.

## 3. Frontend architecture

```text
src/
  app/
    (marketing)/page.tsx            # landing
    (auth)/login/page.tsx
    (auth)/register/page.tsx
    (auth)/forgot-password/page.tsx
    (dashboard)/dashboard/page.tsx   # overview
    (dashboard)/links/page.tsx
    (dashboard)/links/[id]/page.tsx
    (dashboard)/collections/page.tsx
    (dashboard)/analytics/page.tsx
    (dashboard)/settings/page.tsx
    (admin)/admin/page.tsx
    (admin)/admin/users/page.tsx
    (admin)/admin/links/page.tsx
    (admin)/admin/reports/page.tsx
    r/[code]/route.ts               # public short-link redirect
    api/...                         # REST endpoints
  components/
    ui/                             # buttons, inputs, modal, table, badge, skeleton
    layout/                         # sidebar, topbar, theme toggle
    links/                          # link form, link card, preview
    charts/                         # recharts wrappers
  lib/
    auth.ts                         # Auth.js config
    db.ts                           # Prisma client singleton
    validators/                     # Zod schemas
    link-metadata.ts                # extraction
    link-health.ts                  # probe/check logic
    short-code.ts                   # code generator
    rate-limit.ts
    api-response.ts                 # consistent {data,error} shape
  hooks/
  types/
  middleware.ts                     # route protection / role guard
```

Principles:
- Server Components for data-heavy pages by default; Client Components only for interactivity.
- Shared Zod schemas for client form validation and server API validation.
- Consistent API response: `{ ok: true, data }` / `{ ok: false, error: { code, message, details? } }`.

## 4. Backend / API architecture

- REST-style JSON API under `/api`.
- Auth: Auth.js (credentials). Session/JWT in httpOnly cookie.
- Middleware protects `/dashboard/*`, `/admin/*`, and `/api/*` (except public auth/redirect/health).
- Authorization: resource ownership (`link.userId === session.user.id`) and role guard (`ADMIN`).

Suggested endpoints:
- `POST /api/auth/register`
- `POST /api/auth/forgot-password` / `POST /api/auth/reset-password`
- `GET/PATCH /api/me`
- `GET/POST /api/links`
- `GET/PATCH/DELETE /api/links/:id`
- `POST /api/links/:id/check`        (manual health check)
- `GET /api/links/:id/analytics`
- `GET/POST /api/collections`
- `PATCH/DELETE /api/collections/:id`
- `GET /api/analytics/overview`       (range=7d|30d|90d)
- `GET /api/admin/stats`
- `GET/PATCH /api/admin/users`
- `GET /api/admin/links`
- `GET/PATCH /api/admin/reports`
- `GET /api/health`                   (app health)

Public:
- `GET /r/:code` -> records click, 302 redirect.

## 5. Data flow examples

### Create link
User submits URL -> `POST /api/links` -> Zod validate -> create link row (owner scoped) -> generate short code -> enqueue/perform metadata extraction + initial health check -> return link.

### Click tracking
Visitor opens `/r/:code` -> lookup active link -> insert ClickEvent (coarse geo/device/referrer, no raw IP) -> increment counters -> 302 to original URL.

### Health monitoring
Cron or manual trigger -> probe URL (HEAD, fallback GET, timeout, redirect limit) -> store LinkCheck -> update link status/lastCheckedAt -> if broken transition, create notification.

## 6. Security controls
- HTTPS-only URLs; block localhost/private/link-local IP targets (SSRF).
- Passwords hashed with bcrypt (cost >= 10).
- httpOnly, sameSite cookies; CSRF/origin checks on mutations.
- Zod validation on every write.
- Prisma parameterized queries (no SQL injection).
- Rate limiting on auth, link creation, forgot-password.
- Central error handler: no stack traces to client.
- Secrets in env vars; `.env.example` committed, `.env` ignored.

## 7. Observability / quality
- Structured server logs for API errors and health checks.
- Basic automated tests: validators, short-code, metadata parser, auth guard, link API.
- Manual test checklist for critical flows (auth, create link, redirect, analytics, admin).

## 8. Deployment
- Vercel project connected to GitHub repo.
- Managed Postgres provisioned; `DATABASE_URL` set in Vercel env.
- `prisma migrate deploy` in build/deploy step.
- Cron (Vercel Cron) hits a protected `/api/cron/health-check` endpoint.
