# LinkScope — API Documentation (REST)

Base URL (local): `http://localhost:3000/api`
Base URL (prod): `https://<your-domain>/api`

Response shape:
- Success: `{ "ok": true, "data": ... }`
- Error: `{ "ok": false, "error": { "code": "STRING", "message": "...", "details": ... } }`

Auth: session cookie (Auth.js). Protected endpoints require a logged-in user. Admin endpoints require `role=ADMIN`.

## Auth
### POST /api/auth/register
Create account.
Body:
```json
{ "name": "Demo User", "email": "demo@example.com", "password": "DemoUser123!" }
```
201 -> user (no passwordHash).

### POST /api/auth/login (or Auth.js credentials callback)
Authenticates user, sets session cookie.

### POST /api/auth/forgot-password
Body: `{ "email": "demo@example.com" }`
Always returns 200 (do not leak whether email exists). Creates reset token; in dev log the reset link.

### POST /api/auth/reset-password
Body: `{ "token": "...", "password": "NewPass123!" }`

### GET /api/me
Current user profile. Auth required.

### PATCH /api/me
Update profile (`name`, `bio`, `image`).

## Links
### GET /api/links
List current user's links.
Query: `q`, `status`, `collectionId`, `tag`, `favorite`, `sort` (newest|oldest|clicks|status), `page`, `limit`.

### POST /api/links
Create link.
```json
{
  "originalUrl": "https://example.com/article",
  "title": "optional override",
  "notes": "optional",
  "collectionId": "optional",
  "tags": ["reading", "work"],
  "isFavorite": false
}
```
Server: validates URL, blocks private/local targets (SSRF), generates `shortCode`, stores link, triggers metadata extraction + initial health check.

### GET /api/links/:id
Link details + recent checks + click summary. Owner or admin.

### PATCH /api/links/:id
Update fields (title, notes, collectionId, tags, isFavorite, isActive, originalUrl).

### DELETE /api/links/:id
Delete link and related clicks/checks (cascade).

### POST /api/links/:id/check
Run health check now. Returns updated status/check.

### GET /api/links/:id/analytics
Per-link analytics. Query: `range=7d|30d|90d`.

## Collections
### GET /api/collections
List user's collections with link counts.

### POST /api/collections
`{ "name": "Work", "description": "...", "color": "#4f46e5" }`

### PATCH /api/collections/:id
### DELETE /api/collections/:id

## Tags
### GET /api/tags
List user's tags.

## Analytics
### GET /api/analytics/overview
Query: `range=7d|30d|90d`.
Returns:
```json
{
  "totals": { "links": 42, "clicks": 1200, "uniqueVisitors": 800, "brokenLinks": 3 },
  "clicksOverTime": [{ "date": "2026-12-01", "clicks": 40, "unique": 25 }],
  "topLinks": [{ "id": "...", "title": "...", "shortCode": "abc123", "clicks": 200 }],
  "devices": [{ "name": "desktop", "value": 60 }],
  "referrers": [{ "host": "twitter.com", "clicks": 120 }],
  "countries": [{ "country": "EG", "clicks": 50 }]
}
```

## Admin (role=ADMIN)
### GET /api/admin/stats
Platform totals (users, links, clicks, broken links, reports).

### GET /api/admin/users
List/search users. Query: `q`, `page`, `limit`.

### PATCH /api/admin/users/:id
Update role / disable (if implemented).

### GET /api/admin/links
List/monitor links across platform.

### GET /api/admin/reports
List reports. Query: `status`.

### PATCH /api/admin/reports/:id
Resolve/dismiss report.

### GET /api/admin/audit
Recent admin actions.

## Public redirect
### GET /r/:code
Resolves short code, records click event (no raw IP), 302 redirect to original URL.
- 404 if not found.
- 410/404 if inactive/deleted (choose one and document).

## Cron (protected)
### POST /api/cron/health-check
Header: `Authorization: Bearer <CRON_SECRET>`.
Checks stale links and creates notifications on broken transitions.

## Errors
- 400 validation error (`details` contains field errors)
- 401 unauthenticated
- 403 forbidden
- 404 not found
- 409 conflict (duplicate)
- 429 rate limited
- 500 internal error (generic message; details logged server-side)
