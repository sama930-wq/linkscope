# LinkScope — Research & Planning Document

## 1. Problem statement
People share links without knowing whether they still work, what they point to, or whether anyone clicks them. Existing tools solve slices of this (shortening, analytics, monitoring) but rarely combine them in a single, user-owned dashboard. LinkScope is a smart link intelligence platform: save a link, enrich it with page metadata, shorten it, monitor its health, and measure clicks with privacy-first analytics.

## 2. Goals (from brief)
- Real full-stack web app (no static/mock data).
- Core: auth, link management, link intelligence, analytics dashboard, admin dashboard.
- Professional SaaS UI, responsive, dark/light, charts, animations, proper states.
- Real backend + real database + REST API + validation + security + tests.
- Research, architecture, schema, docs, deployment, demo.

## 3. Competitor / reference analysis

| Product | What it does well | Gaps relevant to LinkScope |
|---|---|---|
| Bitly | Mature short links, click analytics, QR codes, branded domains | Limited link-health monitoring; metadata/notes/collections are secondary; pricing-gated |
| Dub.co | Modern OSS-friendly shortener, good DX, analytics | Focused on shortening/attribution more than link "intelligence" (health checks, broken-link alerts) |
| Rebrandly | Branded links, workspace management | Heavy/enterprise; less focus on content preview & health |
| TinyURL | Simple shortening | Minimal analytics, no management/intelligence |
| Linktree | Link-in-bio collections | Not a per-link intelligence/monitoring tool |
| UptimeRobot / Better Stack | Health monitoring & alerts | Monitor endpoints, not a personal link library with shortening + analytics |

**Opportunity:** combine a personal/team link library (collections, tags, notes, search) with automatic metadata extraction, short URLs + QR, health monitoring, and privacy-first click analytics in one dashboard.

## 4. Technical decisions

### 4.1 Stack (chosen)
- **Frontend:** Next.js (App Router) + React + TypeScript + Tailwind CSS.
- **Backend:** Next.js Route Handlers (`/app/api/*`) as a REST-style API.
- **Database:** PostgreSQL.
- **ORM:** Prisma (type-safe schema, migrations, works well with Postgres).
- **Auth:** Auth.js (NextAuth) credentials provider + JWT sessions; passwords hashed with bcrypt.
- **Validation:** Zod (shared request schemas).
- **Charts:** Recharts (composable React charts).
- **QR:** `qrcode` package (server-side SVG/PNG generation).
- **Metadata extraction:** server-side `fetch` + HTML parsing (cheerio) with fallback chain.
- **Link health checks:** server-side HTTP probe (HEAD then GET fallback), status/redirect/timeout recorded.
- **Deployment:** Vercel (app) + managed Postgres (Neon/Supabase/Vercel Postgres).

### 4.2 Why this stack
- **Next.js full-stack:** one codebase for UI + API, fast iteration in 5 days, easy Vercel deploy, built-in routing/middleware.
- **TypeScript:** catches bugs early, documents contracts (important for team work).
- **PostgreSQL:** relational data fits users/links/collections/clicks/checks; strong integrity, aggregations for analytics.
- **Prisma:** explicit schema = living DB documentation; migrations; safe queries.
- **Zod:** single source of truth for input validation on every API boundary.
- **Auth.js + bcrypt:** standard, well-audited auth building blocks; no plaintext passwords.
- **Recharts:** lightweight, React-native charts for the dashboard.

### 4.3 Alternatives considered
- **Separate Express/Nest backend:** cleaner separation, but more setup/deploy overhead for 5 days. Next.js route handlers satisfy "real backend + REST API".
- **MongoDB:** flexible, but relations (user->links->clicks->checks) and analytics aggregations are more natural in SQL.
- **Firebase/Supabase-auth-as-backend:** faster, but reduces "we built the backend" evidence; brief expects real backend/API design.

## 5. How core intelligence works

### 5.1 Metadata extraction
1. Validate URL (http/https only; block private/localhost IP ranges to reduce SSRF risk).
2. `fetch` the page with a timeout and a normal User-Agent; follow limited redirects.
3. Parse HTML and extract, in order:
   - title: `og:title` -> `<title>` -> URL hostname
   - description: `og:description` -> `meta[name=description]`
   - image: `og:image` / `twitter:image` (resolve relative URLs)
   - site name: `og:site_name` -> hostname
   - favicon: `<link rel="icon">` -> `/favicon.ico`
4. Store snapshot on the link; record extraction time and errors. Never trust extracted content for rendering as HTML (render as text only).

### 5.2 Short URL & click tracking
- Each link gets a unique short code (nanoid/base62, collision-checked).
- Public route `GET /r/:code`:
  1. Look up link by code (active, not deleted).
  2. Record a click event (timestamp, referrer, user-agent, coarse device type, country from Vercel/edge geo header when available). **Do not store raw IP.**
  3. Increment aggregate counters.
  4. Issue HTTP 302 redirect to the original URL.
- This gives real analytics from real requests (not mock data).

### 5.3 Link health checking
- A check probes the target URL: `HEAD` first; if inconclusive/blocked, fallback to `GET` (stream/limited body).
- Record: status code, response time, final URL, redirect count, error, checkedAt.
- Classify: `healthy` (2xx/3xx expected), `warning` (slow/redirect-heavy/4xx), `broken` (5xx/timeout/DNS failure), `unknown`.
- Trigger: on link creation (async) + manual "recheck" + scheduled sweep (cron) for stale links.
- Surface: status badge, last-checked time, check history, and an in-app alert/notification when a link becomes broken.

### 5.4 Security (link handling risks)
- **SSRF:** only allow http/https; resolve and block private, loopback, link-local, and metadata IP ranges; re-validate after redirects.
- **Malicious/unsafe URLs:** store and display as text; never embed target pages; optionally flag known-bad schemes; warn on non-https.
- **XSS:** never render scraped HTML; escape/encode output (React does by default); sanitize any rich text.
- **Auth:** bcrypt-hashed passwords, JWT/session with httpOnly cookies, CSRF protection via same-site cookies + origin checks, protected routes via middleware.
- **Authorization:** every link query scoped to `ownerId`; admin routes require `role=ADMIN`.
- **Input validation:** Zod schemas on all write endpoints; rate-limit auth and link creation.
- **Secrets:** `.env` only, never committed; `.env.example` provided.

## 6. Privacy decisions
- No raw IP storage. Store coarse analytics (country, device class, referrer host, time bucket).
- Unique-visitor estimate uses a salted daily hash (not reversible) or session-based dedupe — documented in code.
- Users can delete their links and associated analytics.

## 7. Out of scope (for 5 days, honest)
- Custom branded domains per user.
- Team/workspace multi-tenancy.
- Real-time websocket push (polling/refresh is enough).
- Deep malware scanning (we do URL-scheme + reachability + basic safety checks; document the limit).

## 8. Sources / references
- MDN: HTTP status codes, Redirects, Head/GET semantics. https://developer.mozilla.org/en-US/docs/Web/HTTP
- Open Graph Protocol. https://ogp.me/
- OWASP SSRF Prevention Cheat Sheet. https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html
- OWASP Input Validation Cheat Sheet. https://cheatsheetseries.owasp.org/cheatsheets/Input_Validation_Cheat_Sheet.html
- Auth.js documentation. https://authjs.dev/
- Prisma documentation. https://www.prisma.io/docs
- Next.js App Router / Route Handlers. https://nextjs.org/docs
- Recharts. https://recharts.org/
- Bitly / Dub.co product pages (competitor feature comparison). https://bitly.com/ , https://dub.co/

> Any additional libraries used during implementation will be recorded in the README.
