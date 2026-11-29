#!/usr/bin/env bash
# Restores a backup made by scripts/backup.sh (Deployment Plan §2.6).
# Usage: ./scripts/restore.sh backups/unihelp-<date>.sql [backups/post-images-<date>.tar.gz]
# Replaces the current database content. The .env file must hold the same MESSAGE_ENCRYPTION_KEY
# as when the backup was made.
set -euo pipefail
cd "$(dirname "$0")/.."

sql=${1:?Usage: ./scripts/restore.sh backups/unihelp-<date>.sql [backups/post-images-<date>.tar.gz]}
images=${2:-}
[ -f "$sql" ] || { echo "ERROR: $sql not found."; exit 1; }
[ -z "$images" ] || [ -f "$images" ] || { echo "ERROR: $images not found."; exit 1; }

# Stop the backend so that no request writes while the data is replaced.
docker compose stop backend

docker compose exec -T db psql -U unihelp -d unihelp -v ON_ERROR_STOP=1 -q < "$sql" > /dev/null
echo "Database restored from $sql"

docker compose start backend
if [ -n "$images" ]; then
  docker compose exec -T backend sh -c 'rm -rf /app/data/post-images/* && tar xzf - -C /app/data' < "$images"
  echo "Post images restored from $images"
fi
echo "Done. Check with: docker compose logs backend"
