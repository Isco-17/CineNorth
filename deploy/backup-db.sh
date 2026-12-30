#!/usr/bin/env bash
set -euo pipefail

# Daily PostgreSQL backup with 7-day retention (NFR-12).
# Usage: DB_URL="postgres://..." BACKUP_DIR=/var/backups/cinenorth ./deploy/backup-db.sh
# Cron example (daily 02:15): 15 2 * * * DB_URL=... BACKUP_DIR=/var/backups/cinenorth /opt/cinenorth/deploy/backup-db.sh

: "${DB_URL:?DB_URL is required}"
BACKUP_DIR="${BACKUP_DIR:-./backups}"
mkdir -p "$BACKUP_DIR"

stamp="$(date -u +%Y%m%dT%H%M%SZ)"
file="$BACKUP_DIR/cinenorth-$stamp.sql.gz"

pg_dump "$DB_URL" | gzip > "$file"
find "$BACKUP_DIR" -name 'cinenorth-*.sql.gz' -type f -mtime +7 -delete

echo "backup created: $file"
