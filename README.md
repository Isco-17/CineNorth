# CineNorth

Personal filmmaking platform for CineNorth (Lira, Northern Uganda). Public site + admin CMS.

## Stack
- Frontend: React + Vite + TypeScript + Tailwind (`cinenorth-frontend`)
- Backend: Node/Express + Prisma + PostgreSQL (`cinenorth-backend`)
- Media: Cloudflare R2 (S3-compatible) or local `/uploads` fallback
- Video: YouTube/Vimeo embeds (primary) or direct MP4/HLS upload

## Quick start

### 1) Backend
```bash
cd cinenorth-backend
cp .env.example .env   # set DATABASE_URL, JWT_SECRET, etc.
npm install
npm run db:generate
npm run db:migrate
npm run db:seed        # optional seed data
npm run dev            # http://localhost:4000/api/v1
```

### 2) Frontend
```bash
cd cinenorth-frontend
cp .env.example .env   # set VITE_API_URL=http://localhost:4000/api/v1
npm install
npm run dev            # http://localhost:5173
```

## Key env vars
Backend (`cinenorth-backend/.env`): `DATABASE_URL`, `JWT_SECRET`, `JWT_EXPIRES_IN` (default `15m`), `CORS_ORIGIN`, `SITE_URL`, R2 (`R2_*`) for media, SMTP (`SMTP_*`, `ADMIN_EMAIL`) for inquiry notifications, optional `SENTRY_DSN`.
Frontend (`cinenorth-frontend/.env`): `VITE_API_URL`, optional `VITE_GA4_ID`.

## Auth
- `POST /api/v1/auth/login` returns `{ token, refreshToken, user }`.
- Access token is short-lived (`JWT_EXPIRES_IN`, recommended `15m`); refresh via `POST /api/v1/auth/refresh` with `{ refreshToken }` (rotated on use).
- Admin routes require `role=admin`.

## API (main)
- Public: `GET /films`, `GET /films/:slug`, `GET /services`, `GET /testimonials`, `GET /settings`, `POST /inquiries`, `GET /sitemap.xml`, `GET /health`
- Admin: CRUD `/admin/films`, `/admin/services`, `/admin/testimonials`, `/admin/inquiries` (+ `PATCH /admin/inquiries/:id`, `POST /admin/inquiries/purge`), `PUT /admin/settings`, `GET /admin/dashboard`, uploads `/admin/uploads/image|video`

## Video (embed-first)
When adding a film in Admin, prefer **YouTube/Vimeo URL** (stored as `trailerUrl` + `videoProvider`). Direct file upload is supported as fallback (stored in R2/local). Playback uses iframe embeds for YouTube/Vimeo and HTML5/HLS for uploads.

## SEO / Analytics
- Per-page meta + Open Graph via `react-helmet-async`.
- Dynamic sitemap: `GET /api/v1/sitemap.xml` (also `/sitemap.xml`) includes published film URLs. `robots.txt` points to it.
- GA4: set `VITE_GA4_ID`. Events: `page_view`, `cta_whatsapp_click`, `cta_call_click`, `inquiry_submit`, `film_play`.

## Ops notes (NFR)
- **Backups (NFR-12):** configure daily automated PostgreSQL backups with 7-day retention at your host (e.g. managed Postgres PITR / `pg_dump` cron + offsite storage). Verify restores periodically.
- **Error tracking (NFR-13):** set `SENTRY_DSN` to forward backend errors (lightweight built-in reporter). Frontend can be wired to Sentry SDK if desired.
- **Data retention (NFR-07):** Admin > Inquiries has "Purge old data" (deletes contacted/closed inquiries older than 24 months) or `POST /admin/inquiries/purge { "olderThanDays": 730 }`.
- **Security:** HTTPS at the edge/proxy, bcrypt passwords, JWT expiry+refresh rotation, rate limiting, Helmet headers.

## Admin guide (handover)
1. **Login:** `/login` with admin credentials (seed creates the initial admin; change password immediately).
2. **Dashboard:** see counts for films, published, pending, inquiries.
3. **Films:** Add/Edit. Use YouTube/Vimeo URL (recommended) or upload a file; set poster, publish/feature, save. Published films appear on the public catalog/detail pages.
4. **Services/Testimonials:** manage public "What I do" and quotes; toggle active/published.
5. **Inquiries:** review new leads, set status (new/contacted/closed), add notes. Use "Purge old data" for retention cleanup.
6. **Settings:** update site name/tagline/bio/contact/social/hero video; changes reflect site-wide without redeploy.

## Scripts
Backend: `npm run dev|build|start|db:migrate|db:generate|db:seed`
Frontend: `npm run dev|build|preview|typecheck|lint|test`
