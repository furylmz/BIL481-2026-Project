#!/usr/bin/env bash
# Backs up the UniHelp database and the uploaded post images (Deployment Plan §2.6).
# Usage: ./scripts/backup.sh            writes backups/unihelp-<date>.sql and backups/post-images-<date>.tar.gz
# The stack must be running (./scripts/deploy.sh).
set -euo pipefail
cd "$(dirname "$0")/.."

stamp=$(date +%Y%m%d-%H%M%S)
mkdir -p backups

# 1. Database: plain SQL dump; --clean/--if-exists let restore.sh replace existing tables.
docker compose exec -T db pg_dump -U unihelp -d unihelp --clean --if-exists > "backups/unihelp-$stamp.sql"

# 2. Post images (FR-10) from the backend's image volume.
docker compose exec -T backend tar czf - -C /app/data post-images > "backups/post-images-$stamp.tar.gz"

echo "Backup written:"
ls -lh "backups/unihelp-$stamp.sql" "backups/post-images-$stamp.tar.gz"
echo
echo "IMPORTANT: messages are encrypted (NFR-02). Keep a copy of .env (MESSAGE_ENCRYPTION_KEY)"
echo "in a safe place; without the same key the restored messages cannot be read."
