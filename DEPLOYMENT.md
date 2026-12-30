# Production deployment (CineNorth)

## What "production-ready" means here
This repo now includes: validated env config, production Dockerfiles, Nginx SPA/API proxy, compose stack, healthcheck-ready API, DB migration-on-boot, backup script, and CI. You still must provide real production infrastructure/secrets.

## Required before go-live
- Managed PostgreSQL with automated backups/PITR (or run `deploy/backup-db.sh` daily + offsite storage; keep 7+ days).
- Cloudflare R2 (or S3-compatible) credentials for media (`R2_*`). Local disk uploads are dev fallback only.
- SMTP credentials for inquiry notifications.
- Strong `JWT_SECRET` (64+ random chars), real domain, HTTPS at edge (TLS terminates at Nginx/Caddy/LB).
- Set `CORS_ORIGIN`/`SITE_URL`/`API_PUBLIC_URL` to your real domain(s).
- Create initial admin user securely (do not use seed defaults in production).

## Deploy with Docker Compose
1. Create configs:
   - `cp cinenorth-backend/.env.production.example cinenorth-backend/.env.production` and fill values.
   - `cp .env.compose.example .env.compose` and set `POSTGRES_PASSWORD`.
2. Build & start:
   - `docker compose --env-file .env.compose -f docker-compose.prod.yml up -d --build`
3. Verify:
   - `curl -fsS http://localhost/api/v1/health`
   - Open site, login, create/publish a film, submit inquiry.
4. Put TLS in front (see `deploy/nginx-edge.conf.example`) and forward to the frontend container.

## Notes
- Backend runs `prisma migrate deploy` on container start.
- Rate limiting is enabled; app trusts proxy in production (`trust proxy=1`) so set real client IPs at the edge.
- `/sitemap.xml` is served by backend and proxied by frontend Nginx.
- For real production, prefer managed DB + object storage; do not rely on container-local uploads.
