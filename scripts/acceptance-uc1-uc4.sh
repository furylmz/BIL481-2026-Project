#!/usr/bin/env bash
# AT-01 (UC1) and AT-04 (UC4) API run through the SPA origin (/api proxied to the backend).
# Used for the AT-01/AT-04 runs in the Test Results Report (§2.1, §2.4).
#
# Usage: scripts/acceptance-uc1-uc4.sh <base-url> <backend-log-file> <out-dir>
#   base-url          SPA origin, e.g. http://localhost:8081 (Docker/nginx) or http://localhost:5173 (Vite)
#   backend-log-file  file that receives the backend log while the script runs; verification links are
#                     read from it (MAIL_ENABLED=false), e.g.  docker compose logs -f --no-color backend > backend.log &
#   out-dir           where AT-01-api-run.txt and AT-04-api-run.txt are written
# Requires a fresh database, MAIL_ENABLED=false and the demo administrator
# ADMIN_EMAIL=at.admin@etu.edu.tr / ADMIN_PASSWORD=AdminDemo2026 (test values only).
# Needs bash, curl and node. Prints the number of mismatching checks per test (0 = all expected).
set -u
BASE="$1"; BLOG="$2"; OUT="$3"
WORK=$(mktemp -d); trap 'rm -rf "$WORK"' EXIT
mkdir -p "$OUT" "$WORK/jars"
LOG01="$OUT/AT-01-api-run.txt"; LOG04="$OUT/AT-04-api-run.txt"
: > "$LOG01"; : > "$LOG04"
LOG="$LOG01"

jar() { echo "$WORK/jars/$1.txt"; }
xsrf() { awk '$6=="XSRF-TOKEN"{print $7}' "$(jar "$1")" | tail -1; }

# req <user> <METHOD> <path> [json] [expected] — logs request/response, prints body to stdout var BODY, STATUS
req() {
  local user="$1" method="$2" path="$3" data="${4:-}" expect="${5:-}"
  local j; j=$(jar "$user")
  [ -f "$j" ] || curl -s -c "$j" -b "$j" "$BASE/api/auth/csrf" -o /dev/null
  local tok; tok=$(xsrf "$user")
  local args=(-s -c "$j" -b "$j" -X "$method" -w '\n%{http_code}' -D "$WORK/headers.txt")
  [ "$method" != "GET" ] && args+=(-H "X-XSRF-TOKEN: $tok")
  [ -n "$data" ] && args+=(-H "Content-Type: application/json" --data "$data")
  local res; res=$(curl "${args[@]}" "$BASE/api$path")
  STATUS="${res##*$'\n'}"; BODY="${res%$'\n'*}"
  local mark=""
  if [ -n "$expect" ]; then
    if [ "$STATUS" = "$expect" ]; then mark="  [expected $expect: OK]"; else mark="  [expected $expect: MISMATCH]"; fi
  fi
  {
    echo "### [$user] $method /api$path ${data:+$data}"
    echo "HTTP $STATUS$mark"
    grep -i '^set-cookie: SESSION' "$WORK/headers.txt" | sed -E 's/SESSION=[^;]+/SESSION=<redacted>/' | tr -d '\r'
    echo "$BODY"
    echo
  } >> "$LOG"
}

# raw request without CSRF header (for negative CSRF checks)
req_nocsrf() {
  local user="$1" method="$2" path="$3" expect="$4"; local j; j=$(jar "$user")
  local res; res=$(curl -s -c "$j" -b "$j" -X "$method" -w '\n%{http_code}' "$BASE/api$path")
  STATUS="${res##*$'\n'}"; BODY="${res%$'\n'*}"
  { echo "### [$user] $method /api$path (no X-XSRF-TOKEN header)"; echo "HTTP $STATUS  [expected $expect: $([ "$STATUS" = "$expect" ] && echo OK || echo MISMATCH)]"; echo "$BODY"; echo; } >> "$LOG"
}

note() { echo "=== $* ===" >> "$LOG"; echo >> "$LOG"; }

# verification link printed by the backend in demo mail mode (MAIL_ENABLED=false)
verify_token_for() {
  local masked="$1"
  grep -F -A4 "To: $masked | Subject: UniHelp: verify" "$BLOG" | grep -o 'token=[A-Za-z0-9_-]*' | tail -1 | cut -d= -f2
}

register_verify() { # user email password masked
  req "$1" POST /auth/register "{\"email\":\"$2\",\"password\":\"$3\"}" 201
  sleep 1
  local t; t=$(verify_token_for "$4")
  req "$1" GET "/auth/verify?token=$t" "" 200
}
login() { req "$1" POST /auth/login "{\"email\":\"$2\",\"password\":\"$3\"}" "${4:-200}"; }
field() { node -e "let d='';process.stdin.on('data',c=>d+=c).on('end',()=>{try{const v=JSON.parse(d)$1;console.log(v)}catch(e){console.log('')}})"; }

echo "AT-01 API run — $(date -u +%Y-%m-%dT%H:%M:%SZ) — base $BASE" >> "$LOG01"
echo "Session cookie values are redacted. Verification links are read from the backend log (demo mail mode)." >> "$LOG01"; echo >> "$LOG01"

note "Step 1 (AC-1.1): non-university and look-alike domains are rejected"
req guest POST /auth/register '{"email":"ali@gmail.com","password":"Secret123"}' 400
req guest POST /auth/register '{"email":"a@etu.edu.tr.example.com","password":"Secret123"}' 400
req guest POST /auth/register '{"email":"a@mail.etu.edu.tr","password":"Secret123"}' 400
req guest POST /auth/login '{"email":"ali@gmail.com","password":"Secret123"}' 401

note "Step 2 (AC-1.2): password policy"
req guest POST /auth/register '{"email":"at.author@etu.edu.tr","password":"short1A"}' 400
req guest POST /auth/register '{"email":"at.author@etu.edu.tr","password":"alllowercase1"}' 400
req guest POST /auth/register '{"email":"at.author@etu.edu.tr","password":"NoDigitsHere"}' 400

note "Step 3 (AC-1.3, AC-1.5): registration of A creates a PENDING account and sends a link"
req A POST /auth/register '{"email":"at.author@etu.edu.tr","password":"Author2026"}' 201
req A POST /auth/register '{"email":"AT.Author@etu.edu.tr","password":"Author2026"}' 409
login A at.author@etu.edu.tr Author2026 403

note "Step 4 (AC-1.4): verification link (single use)"
sleep 1
TOKEN_A=$(verify_token_for "a***@etu.edu.tr")
echo "Backend log line (demo mail mode):" >> "$LOG"
grep -m1 "To: a\*\*\*@etu.edu.tr | Subject: UniHelp: verify" "$BLOG" | sed -E 's/^.*(E-mail not sent)/\1/' >> "$LOG"
grep -m1 -o "http://[^ ]*/verify?token=" "$BLOG" | sed 's/$/<token>/' >> "$LOG"; echo >> "$LOG"
req guest GET "/auth/verify?token=invalid-token" "" 400
req A GET "/auth/verify?token=$TOKEN_A" "" 200
req A GET "/auth/verify?token=$TOKEN_A" "" 400

note "Step 5 (AC-1.6, AC-1.8): login, session cookie, own profile"
login A at.author@etu.edu.tr Author2026 200
ALIAS_A=$(echo "$BODY" | field ".displayAlias")
req A GET /auth/me "" 200

note "Step 6 (AC-1.5): second student B gets a different alias not derived from the e-mail"
register_verify B at.seeker@etu.edu.tr Seeker2026 "a***@etu.edu.tr"
login B at.seeker@etu.edu.tr Seeker2026 200
ALIAS_B=$(echo "$BODY" | field ".displayAlias")
echo "Aliases: A=$ALIAS_A B=$ALIAS_B" >> "$LOG"; echo >> "$LOG"

note "Step 7 (AC-1.7): 5 consecutive wrong passwords lock C for 15 minutes"
register_verify C at.other@etu.edu.tr Other2026x "a***@etu.edu.tr"
for i in 1 2 3 4; do login C at.other@etu.edu.tr Wrong2026x 401; done
login C at.other@etu.edu.tr Wrong2026x 423
login C at.other@etu.edu.tr Other2026x 423

note "Step 8 (AC-1.8): protected API without session, logout needs CSRF and ends the session"
req guest GET /auth/me "" 401
req guest GET /posts "" 401
req_nocsrf A POST /auth/logout 403
req A POST /auth/logout "" 204
req A GET /auth/me "" 401
login A at.author@etu.edu.tr Author2026 200

# ------------------------------------------------------------------ AT-04
LOG="$LOG04"
echo "AT-04 API run — $(date -u +%Y-%m-%dT%H:%M:%SZ) — base $BASE" >> "$LOG04"
echo "Accounts A and B come from the AT-01 run (C stays locked there); D, E, F, G are extra reporters. Session cookies redacted." >> "$LOG04"; echo >> "$LOG04"

note "Preconditions: D, E, F, G registered and logged in; A creates post P and P2"
register_verify D at.reporter3@etu.edu.tr Reporter2026 "a***@etu.edu.tr"; login D at.reporter3@etu.edu.tr Reporter2026 200
register_verify E at.reporter4@etu.edu.tr Reporter2026 "a***@etu.edu.tr"; login E at.reporter4@etu.edu.tr Reporter2026 200
register_verify F at.reporter5@etu.edu.tr Reporter2026 "a***@etu.edu.tr"; login F at.reporter5@etu.edu.tr Reporter2026 200
register_verify G at.reporter6@etu.edu.tr Reporter2026 "a***@etu.edu.tr"; login G at.reporter6@etu.edu.tr Reporter2026 200

create_post() { # user title -> POST_ID
  local j; j=$(jar "$1"); local tok; tok=$(xsrf "$1")
  local res; res=$(curl -s -c "$j" -b "$j" -H "X-XSRF-TOKEN: $tok" -w '\n%{http_code}' \
    -F "post={\"category\":\"LOST_FOUND\",\"subtype\":\"FOUND\",\"title\":\"$2\",\"description\":\"Deposit of 500 TL is required before I return it.\",\"locationText\":\"Library\"};type=application/json" \
    "$BASE/api/posts")
  STATUS="${res##*$'\n'}"; BODY="${res%$'\n'*}"
  { echo "### [$1] POST /api/posts (multipart) title=\"$2\""; echo "HTTP $STATUS  [expected 201: $([ "$STATUS" = 201 ] && echo OK || echo MISMATCH)]"; echo "$BODY"; echo; } >> "$LOG"
  POST_ID=$(echo "$BODY" | field ".id")
}
create_post A "Found AirPods case"; P=$POST_ID
create_post A "Found calculator"; P2=$POST_ID

note "Step 1 (AC-4.1): B reports P with a reason and comment"
req B POST "/posts/$P/reports" '{"reason":"FRAUD","comment":"Asks for a deposit <b>before</b> returning the item."}' 201
req B POST "/posts/$P/reports" '{"reason":"NOT_A_REASON"}' 400

note "Step 2 (AC-4.2): B reports P again"
req B POST "/posts/$P/reports" '{"reason":"SPAM"}' 409

note "Step 3 (AC-4.3): 2nd and 3rd unique reports; P stays visible"
req G POST "/posts/$P/reports" '{"reason":"SPAM"}' 201
req D POST "/posts/$P/reports" '{"reason":"FRAUD"}' 201
req B GET "/posts/$P" "" 200

note "Step 4 (AC-4.3, AC-4.4): 4th unique report hides P"
req E POST "/posts/$P/reports" '{"reason":"OFFENSIVE_CONTENT"}' 201
req B GET "/posts/$P" "" 404
req B GET "/posts?keyword=AirPods" "" 200
req A GET "/posts/$P" "" 200
req F POST "/posts/$P/reports" '{"reason":"SPAM"}' 404

note "Step 5 (AC-4.6): students cannot use the admin API"
req B GET "/admin/reports?page=0" "" 403

note "Step 6 (AC-4.5): admin queue shows the alert"
login ADM at.admin@etu.edu.tr AdminDemo2026 200
req ADM GET "/admin/reports?page=0" "" 200

note "Step 7 (AC-4.7): admin restores P"
req ADM PATCH "/admin/posts/$P" '{"action":"RESTORE"}' 200
req B GET "/posts/$P" "" 200
req ADM GET "/admin/reports?page=0" "" 200

note "Step 8 (AC-4.7): admin removes P2"
req D POST "/posts/$P2/reports" '{"reason":"SPAM"}' 201
req ADM PATCH "/admin/posts/$P2" '{"action":"REMOVE"}' 204
req B GET "/posts/$P2" "" 404

note "Step 9 (AC-4.8): suspension ends A's session and blocks login; unsuspension restores it"
AUTHOR_ID=$(curl -s -b "$(jar ADM)" "$BASE/api/admin/reports?page=0" | field ".content.find(p=>p.postId==$P)?.authorId")
req A GET /auth/me "" 200
req ADM PATCH "/admin/users/$AUTHOR_ID/suspension" '{"suspended":true}' 200
req A GET /auth/me "" 401
login A at.author@etu.edu.tr Author2026 403
req ADM PATCH "/admin/users/$AUTHOR_ID/suspension" '{"suspended":false}' 200
login A at.author@etu.edu.tr Author2026 200

note "Step 10 (AC-4.6, FR-29): audit log"
req ADM GET "/admin/audit-log?page=0" "" 200

note "Privacy check (AC-4.6): no e-mail address in any UC4 response"
echo "E-mail addresses found in AT-04 responses (excluding login/me own-profile responses): $(grep -v '"email"' "$LOG04" | grep -c -E '[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}' )" >> "$LOG04"

echo
echo "AT-01 mismatches: $(grep -c MISMATCH "$LOG01")  checks: $(grep -c 'expected' "$LOG01")"
echo "AT-04 mismatches: $(grep -c MISMATCH "$LOG04")  checks: $(grep -c 'expected' "$LOG04")"
