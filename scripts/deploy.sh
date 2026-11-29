#!/usr/bin/env bash
# Deploys UniHelp (PostgreSQL + Spring Boot backend + React/nginx frontend) with Docker Compose.
# Usage: ./scripts/deploy.sh          build and start (creates .env with a new key if needed)
#        ./scripts/deploy.sh --stop   stop the containers (data is kept)
# See docs/deployment/UniHelp_Deployment_Plan.md.
set -euo pipefail
cd "$(dirname "$0")/.."

FRONTEND_URL="http://localhost:8081"

command -v docker >/dev/null || { echo "ERROR: Docker is not installed."; exit 1; }
docker compose version >/dev/null || { echo "ERROR: Docker Compose v2 is required."; exit 1; }

if [ "${1:-}" = "--stop" ]; then
  docker compose down
  exit 0
fi

# 1. Message encryption key (NFR-02). Generated only once: a new key makes stored messages unreadable.
if ! grep -qs '^MESSAGE_ENCRYPTION_KEY=.\+' .env; then
  command -v openssl >/dev/null || { echo "ERROR: openssl is needed to generate the key."; exit 1; }
  echo "MESSAGE_ENCRYPTION_KEY=$(openssl rand -base64 32)" >> .env
  echo "Created MESSAGE_ENCRYPTION_KEY in .env (keep this file; it is not committed)."
fi

# 2. Build images and start the services.
docker compose up -d --build

# 3. Wait until nginx can reach the backend (502/503/504 = backend not ready yet).
echo -n "Waiting for the backend"
for _ in $(seq 1 60); do
  code=$(curl -s -o /dev/null -w '%{http_code}' "$FRONTEND_URL/api/conversations" || true)
  case "$code" in
    000|502|503|504) echo -n "."; sleep 2 ;;
    *) echo " ready."; break ;;
  esac
done

docker compose ps
echo
echo "Frontend:  $FRONTEND_URL"
echo "Backend:   http://localhost:8080/api"
echo "Logs:      docker compose logs -f backend"
