# UniHelp — Deployment Plan

| | |
|---|---|
| **Course** | BIL 481 Software Engineering — Project Assignment 3 |
| **Project** | UniHelp — Campus Helping Platform |
| **Document** | Deployment Plan |
| **Version** | 1.0 (Final) |
| **Due date** | 29-11-2026 |

## Contributors

| Name | Role | GitHub | Sections Written |
|---|---|---|---|
| Furkan Yılmaz | Project Manager, Backend Developer (Authentication, Security, Reporting, Notifications) | `@furylmz` | §3.5.1, §3.6 (C9) |
| Efe Deniz Kahvecioğlu | QA / Test Lead, DevOps Engineer, Backend Developer (Messaging, Data Lifecycle) | `@efed3n1z` | §§1, 2, 3.1–3.4, 3.6 (C1–C8), 4 |
| Enis Talha Öztepe | Software Architect, Backend Developer (Posts, Search, Admin, Database) | `@enisoztepe` | §3.5.2 |
| Muhammed Taha Kaya | Requirements Analyst, UI/UX Designer, Frontend Developer | `@m-tkaya` | §3.5.3, §1.2 diagram update, Change Record, Contributors, ToC & final PDF export |

## Change Record

| Version | Date | Updated Section | Description of Changes | Updated By |
|---|---|---|---|---|
| 0.1 | 29-11-2026 | §§1–4 | Initial Docker Compose deployment plan, nginx proxy, `scripts/deploy.sh`, and trial deployment logs (PR #8) | Efe Deniz Kahvecioğlu |
| 0.2 | 29-11-2026 | §3.5.2 | Added posts, private image volume (`post-images`), and database configuration (PR #9, updated PR #14) | Enis Talha Öztepe |
| 0.3 | 29-11-2026 | §§2.5–2.6, 3.2, 3.6, 4 | Added backup/restore scripts, final deployment logs, `.gitignore`/`.gitattributes` fixes, and dual-job CI (PR #11, PR #16) | Efe Deniz Kahvecioğlu |
| 0.4 | 29-11-2026 | §3.5.1, §3.6 (C9) | Added authentication, session/CSRF, allowed domains, and SMTP/demo mail configuration (PR #15) | Furkan Yılmaz |
| 1.0 | 29-11-2026 | §§1.2, 1.3, 2.4, 3.5.3, ToC, Task Matrix | Added §3.5.3 Frontend configuration, updated §1.2 architecture diagram with `post-images` and auth/mail env vars, finalized Contributors, Change Record, Task Matrix, and exported PDF | Muhammed Taha Kaya |

## Table of Contents

1. [Deployment Overview](#1-deployment-overview)
   1. [Approach](#11-approach)
   2. [Deployment Architecture](#12-deployment-architecture)
   3. [Tools](#13-tools)
   4. [Deployment Environment](#14-deployment-environment)
2. [Deployment Process](#2-deployment-process)
   1. [Prerequisites](#21-prerequisites)
   2. [Step-by-Step Deployment](#22-step-by-step-deployment)
   3. [Verification After Deployment](#23-verification-after-deployment)
   4. [Stop, Restart and Reset](#24-stop-restart-and-reset)
   5. [Continuous Integration Before Deployment](#25-continuous-integration-before-deployment)
   6. [Backup and Restore](#26-backup-and-restore)
3. [Configuration Plan](#3-configuration-plan)
   1. [Services and Ports](#31-services-and-ports)
   2. [Environment Variables and Secrets](#32-environment-variables-and-secrets)
   3. [Backend Configuration](#33-backend-configuration)
   4. [Frontend and Reverse Proxy Configuration](#34-frontend-and-reverse-proxy-configuration)
   5. [Module-Specific Configuration](#35-module-specific-configuration)
   6. [Configuration Changes Made During Deployment](#36-configuration-changes-made-during-deployment)
4. [Logs and Outputs](#4-logs-and-outputs)
5. [Task Matrix](#task-matrix)

---

## 1. Deployment Overview

### 1.1 Approach

UniHelp is deployed as **three Docker containers started together with Docker Compose** on a single host:

1. **`db`**: PostgreSQL 16 database with a persistent volume.
2. **`backend`**: the Spring Boot monolith (Java 21) with the REST API under `/api`.
3. **`frontend`**: nginx serving the built React SPA and forwarding `/api` requests to the backend.

Reasons for this approach:

- **Same environment everywhere.** Every team member and the demo machine run the same images, so "works on my machine" problems are avoided. This was the reason Docker was chosen in PA-1 (Project Plan §5, Project Definition §8).
- **One command.** `./scripts/deploy.sh` (or `docker compose up -d --build`) builds and starts the whole system. This keeps the demo setup short and repeatable.
- **Covers all four scenarios.** UC1–UC4 run on the same stack: the browser only talks to the frontend container, and every scenario uses the same backend and database.
- **Free.** All tools are open source and need no paid service (Project Plan §9.3).

### 1.2 Deployment Architecture

```mermaid
flowchart LR
    U["Browser<br/>(student / administrator)"] -- "http://localhost:8081" --> F

    subgraph Host["Demo host — Docker Compose project"]
        F["frontend<br/>nginx 1.27<br/>React SPA (static files)<br/>port 80 → host 8081"]
        B["backend<br/>Spring Boot 3.5 / Java 21<br/>REST API /api<br/>port 8080"]
        D[("db<br/>PostgreSQL 16<br/>port 5432<br/>volume db-data")]
        V[("volume post-images<br/>/app/data/post-images")]
        F -- "/api/* (reverse proxy)" --> B
        B -- "JDBC" --> D
        B -- "read/write (FR-10)" --> V
    end

    K[".env<br/>MESSAGE_ENCRYPTION_KEY<br/>ALLOWED_EMAIL_DOMAINS<br/>ADMIN_* · MAIL_*/SMTP_*"] -.-> B
```

- The browser loads the SPA and calls the API from the **same origin** (`http://localhost:8081`). nginx forwards `/api/*` to `backend:8080` inside the Compose network, so session cookies and CSRF headers work without CORS configuration.
- The backend reaches the database by its service name (`db`); the database is started first and the backend waits until it is healthy.
- Database files are stored in the named volume `db-data` and uploaded post images are stored in the private named volume `post-images`, so both survive container restarts.

### 1.3 Tools

| Tool | Version (tested) | Purpose |
|---|---|---|
| Docker Engine | 29.9 | Runs the containers |
| Docker Compose | v2 syntax (`docker compose`), tested with v5.6 | Defines and starts the three services |
| `postgres` image | 16 (16.16) | Database |
| `maven` image | 3.9 with Eclipse Temurin 21 | Builds the backend JAR inside Docker |
| `eclipse-temurin` image | 21 JRE (21.0.13) | Runs the backend |
| `node` image | 22 Alpine (22.23) | Builds the React SPA with Vite |
| `nginx` image | 1.27 Alpine (1.27.5) | Serves the SPA and proxies `/api` |
| `scripts/deploy.sh` | — | One-command deployment, key generation, readiness wait |
| GitHub Actions | — | Builds and tests both backend and frontend on every pull request (§2.5) |
| OpenSSL | any | Generates the message encryption key |

### 1.4 Deployment Environment

| Item | Value |
|---|---|
| Host | Demo laptop (Linux, macOS or Windows with Docker Desktop / WSL 2) |
| Minimum resources | 2 CPU cores, 4 GB free RAM, 3 GB free disk (images + volume) |
| Network | Internet access during the first build (images, Maven and npm dependencies); none needed afterwards |
| Free host ports | 8081 (frontend), 8080 (backend), 5432 (PostgreSQL) |
| Source | `main` branch of `furylmz/BIL481-2026-Project` |
| Users | Seeded/registered test accounts with `@etu.edu.tr` addresses; no real student data |

**Production note.** PA-1 planned a free-tier cloud deployment over HTTPS for the evaluation period (Project Plan T5.1, NFR-01, NFR-09). The same images are used there; the differences are listed in §3.6 (TLS termination and secrets in the hosting provider's settings). This document covers the demo deployment required by PA-3.

---

## 2. Deployment Process

### 2.1 Prerequisites

1. Install Docker (Docker Desktop on Windows/macOS, Docker Engine + Compose plugin on Linux) and start it.
2. Check the installation:

   ```bash
   docker --version
   docker compose version
   ```

3. Make sure ports 8081, 8080 and 5432 are free (stop a local PostgreSQL if one is running).
4. Git and OpenSSL are installed (both come with Git for Windows / Git Bash).
5. **Windows:** run the commands of §2.2 in **Git Bash** or a WSL terminal, not in PowerShell or `cmd`; `scripts/deploy.sh` is a bash script. The repository's `.gitattributes` keeps it with Unix (LF) line endings, so it also works after a Windows checkout.

### 2.2 Step-by-Step Deployment

**Option A — deployment script (recommended)**

1. Get the latest code:

   ```bash
   git clone https://github.com/furylmz/BIL481-2026-Project.git
   cd BIL481-2026-Project
   git checkout main && git pull
   ```

2. Run the script:

   ```bash
   ./scripts/deploy.sh
   ```

   The script (`scripts/deploy.sh`):
   1. checks that Docker and Docker Compose are available;
   2. creates `.env` with a new random `MESSAGE_ENCRYPTION_KEY` **only if none exists** (a new key would make stored messages unreadable);
   3. runs `docker compose up -d --build`, which builds the backend and frontend images and starts `db` → `backend` → `frontend`;
   4. waits until nginx can reach the backend;
   5. prints the container status and the URLs.

3. Open `http://localhost:8081` in the browser.

**Option B — manual steps (same result)**

1. Create the key **once** and store it in `.env` (see `.env.example` for the other, optional settings). Skip this step if `.env` already contains a key: a new key makes the stored messages unreadable.

   ```bash
   echo "MESSAGE_ENCRYPTION_KEY=$(openssl rand -base64 32)" >> .env
   ```

2. Build and start:

   ```bash
   docker compose up -d --build
   ```

3. Follow the backend log until `Started UniHelpApplication` appears:

   ```bash
   docker compose logs -f backend
   ```

**What the build does.** The images are built inside Docker (multi-stage builds), so the host does not need Java, Maven or Node:

| Image | Stage 1 (build) | Stage 2 (runtime) |
|---|---|---|
| `backend` (`backend/Dockerfile`) | `maven:3.9-eclipse-temurin-21`: `mvn dependency:go-offline`, then `mvn package -DskipTests` (tests already ran in CI, §2.5) | `eclipse-temurin:21-jre`: `java -jar app.jar` |
| `frontend` (`frontend/Dockerfile`) | `node:22-alpine`: `npm ci`, `npm run build` (Vite) | `nginx:1.27-alpine`: static files + `nginx.conf` |

### 2.3 Verification After Deployment

| # | Check | Command / action | Expected result |
|---|---|---|---|
| V1 | All containers are running | `docker compose ps` | `db` is `healthy`; `backend` and `frontend` are `Up` |
| V2 | Backend started and connected to PostgreSQL | `docker compose logs backend` | `HikariPool-1 - Start completed` and `Started UniHelpApplication` |
| V3 | Database schema created | `docker compose exec db psql -U unihelp -d unihelp -c '\dt'` | The application tables exist, at least `users`, `verification_tokens`, `allowed_domains`, `posts`, `post_images`, `conversations`, `messages`, `reports`, `audit_log`, and the session tables `spring_session`, `spring_session_attributes` |
| V4 | Frontend is served, including client-side routes | Open `http://localhost:8081` and `http://localhost:8081/feed` | HTTP 200, UniHelp start page |
| V5 | API is reachable through nginx | `curl -i http://localhost:8081/api/conversations` | `401` with `application/problem+json` and "Please log in to continue." (request without a session reaches Spring), not `502 Bad Gateway` |
| V6 | Encryption key is enforced | Start without a key | Compose refuses to start; the backend stops with `MESSAGE_ENCRYPTION_KEY is not set` |

The outputs of these checks from the final deployment are in §4.

### 2.4 Stop, Restart and Reset

| Goal | Command | Data |
|---|---|---|
| Stop the system | `./scripts/deploy.sh --stop` or `docker compose down` | Kept (volumes `db-data`, `post-images`) |
| Restart after a code change | `git pull` then `./scripts/deploy.sh` | Kept |
| Rebuild one service | `docker compose up -d --build backend` | Kept |
| Reset to an empty database (before a demo) | `docker compose down -v` then `./scripts/deploy.sh` | **Deleted** |
| Roll back to an earlier version | `git checkout <tag or commit>` then `./scripts/deploy.sh` | Kept |

Keep the same `.env` file for the whole demo. If the key is lost or changed, existing messages can no longer be decrypted (by design, NFR-02); reset the database in that case.

### 2.5 Continuous Integration Before Deployment

Only code that passed CI is deployed:

1. Every change is made on a branch and merged into `main` through a pull request reviewed by another member (NFR-10).
2. The GitHub Actions workflow `.github/workflows/ci.yml` runs on every pull request and on every push to `main` with two jobs:
   - **Backend build and test:** Java 21, `mvn -B verify` (compile, all unit and integration tests, JaCoCo coverage report);
   - **Frontend test and build:** Node 22, `npm ci`, `npx vitest run` (Vitest + React Testing Library), `npm run build` (Vite).
3. The demo is deployed from `main` (§2.2).

### 2.6 Backup and Restore

The Project Plan lists data loss as a risk and plans regular database backups (Project Plan §6, owner Efe). Two scripts back up and restore **all** persistent data of the deployment:

| Data | Where it lives | Backed up by |
|---|---|---|
| Database (users, posts, conversations, encrypted messages, reports, sessions, …) | PostgreSQL, volume `db-data` | `pg_dump` into `backups/unihelp-<date>.sql` |
| Post images (FR-10) | Volume `post-images` (`/app/data/post-images`) | `tar` into `backups/post-images-<date>.tar.gz` |
| Message encryption key (NFR-02) | `.env` on the host | **Not** in the backup; keep a copy of `.env` separately in a safe place |

**Create a backup** (stack running):

```bash
./scripts/backup.sh
```

**Restore a backup** (replaces the current data; the backend is stopped during the database restore):

```bash
./scripts/restore.sh backups/unihelp-<date>.sql backups/post-images-<date>.tar.gz
```

Rules:

- The `.env` file must contain the **same** `MESSAGE_ENCRYPTION_KEY` as when the backup was made; otherwise the restored messages cannot be decrypted (by design, NFR-02).
- `backups/` is excluded from Git (`.gitignore`): the dump contains personal data (e-mail addresses, password hashes) and must not be committed.
- Before the demo: prepare the demo data, run `./scripts/backup.sh`, and restore it if the data is changed during rehearsals.

**Test of the procedure** (29-11-2026, [`logs/12-backup-restore.log`](logs/12-backup-restore.log)): with 3 users, 24 posts, 1 conversation with 4 messages and 1 image, a backup was created; all data was then deleted (`docker compose down -v`) and the stack redeployed (0 rows); after `./scripts/restore.sh` all row counts were the same as before, user A could log in, the 4 messages were decrypted correctly and the image was served (`200 image/png`).

---

## 3. Configuration Plan

### 3.1 Services and Ports

Final `docker-compose.yml`:

| Service | Image / build | Host port → container port | Depends on | Notes |
|---|---|---|---|---|
| `db` | `postgres:16` | 5432 → 5432 | — | Health check `pg_isready` every 5 s; volume `db-data:/var/lib/postgresql/data` |
| `backend` | `./backend` (`backend/Dockerfile`) | 8080 → 8080 | `db` (healthy) | Environment in §3.2; volume `post-images:/app/data/post-images` for uploaded post images (§3.5.2) |
| `frontend` | `./frontend` (`frontend/Dockerfile`) | 8081 → 80 | `backend` | nginx config in §3.4 |

Port 8080 and 5432 are published for API tests with Postman and for database inspection; the browser only needs 8081.

### 3.2 Environment Variables and Secrets

| Variable | Service | Demo value | Default in `application.yml` | Purpose |
|---|---|---|---|---|
| `POSTGRES_DB` / `POSTGRES_USER` / `POSTGRES_PASSWORD` | `db` | `unihelp` / `unihelp` / `unihelp` | — | Database created at first start |
| `DB_URL` | `backend` | `jdbc:postgresql://db:5432/unihelp` | `jdbc:postgresql://localhost:5432/unihelp` | JDBC URL (`db` is the Compose service name) |
| `DB_USERNAME` / `DB_PASSWORD` | `backend` | `unihelp` / `unihelp` | `unihelp` / `unihelp` | Database login |
| `MESSAGE_ENCRYPTION_KEY` | `backend` | from `.env` (32 random bytes, Base64) | none, so startup fails if it is missing | AES-256 key for messages at rest (NFR-02) |
| `JPA_DDL_AUTO` | `backend` | not set → `update` | `update` | Hibernate creates/updates tables at startup |
| `SERVER_PORT` | `backend` | not set → `8080` | `8080` | HTTP port |
| `POST_IMAGE_DIRECTORY` | `backend` | `/app/data/post-images` (volume `post-images`) | `./data/post-images` | Storage of post images (FR-10), see §3.5.2 |
| `ALLOWED_EMAIL_DOMAINS` | `backend` | from `.env`, default `etu.edu.tr` | `etu.edu.tr` | Registration allow-list (FR-01), see §3.5.1 |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | `backend` | from `.env`, empty by default | empty | Optional administrator account created at start-up (UC4), see §3.5.1 |
| `APP_BASE_URL`, `MAIL_ENABLED`, `MAIL_FROM`, `SMTP_*` | `backend` | from `.env`; `MAIL_ENABLED=false` by default | `MAIL_ENABLED=false` | Verification and notification e-mails (FR-03, FR-22); with `false` the e-mail text and verification link are written to the backend log, see §3.5.1 |

**Secret handling**

- `MESSAGE_ENCRYPTION_KEY` is the only **required** secret for the demo; if `ADMIN_PASSWORD` or `SMTP_PASSWORD` are set (§3.5.1), they are also treated as secrets in `.env`. `.env` lives on the demo host and is excluded by `.gitignore`; only `.env.example` (without values) is committed.
- Docker Compose refuses to start if the variable is empty (`${MESSAGE_ENCRYPTION_KEY:?…}`), and the backend also refuses to start if the key is missing or not 32 bytes. So the system never runs with a weak or missing key.
- The database password `unihelp` is acceptable for a local demo because the database is not exposed beyond the demo laptop. For an internet-facing deployment it must be replaced by a generated password set in the hosting provider's secret settings.

### 3.3 Backend Configuration

`backend/src/main/resources/application.yml` (final):

| Setting | Value | Reason |
|---|---|---|
| `spring.datasource.*` | from `DB_URL`, `DB_USERNAME`, `DB_PASSWORD` | Same image for local and demo databases |
| `spring.jpa.hibernate.ddl-auto` | `update` (via `JPA_DDL_AUTO`) | Creates the schema on the first start; no manual SQL step |
| `spring.jpa.open-in-view` | `false` | No lazy loading in the web layer; all data access stays in services (NFR-10) |
| `spring.mvc.problemdetails.enabled` | `true` | Errors are RFC 9457 Problem Details with the message in `detail`, which the frontend shows (Design Document §2.3.1) |
| `unihelp.message.encryption-key` | `${MESSAGE_ENCRYPTION_KEY:}` | AES-256-GCM key for `messages.content_ciphertext` (NFR-02) |
| `server.port` | `${SERVER_PORT:8080}` | Backend HTTP port |

Automated tests use `backend/src/test/resources/application.yml` instead (in-memory H2 in PostgreSQL mode and a test-only key); it is never used in a deployment.

### 3.4 Frontend and Reverse Proxy Configuration

`frontend/nginx.conf` (final):

| Setting | Value | Reason |
|---|---|---|
| `location /api/` → `proxy_pass http://backend:8080` | Forwards API calls inside the Compose network | Same origin for SPA and API: cookies and CSRF without CORS |
| `proxy_set_header Host / X-Forwarded-For / X-Forwarded-Proto` | Passed to the backend | Correct client information behind the proxy |
| `client_max_body_size 6m` | 6 MB | Post images are at most 5 MB (FR-10) plus form fields |
| `location /` → `try_files $uri $uri/ /index.html` | SPA fallback | React Router routes such as `/feed` or `/conversations/7` work on reload |

The SPA calls the API with the relative base path `/api` (`frontend/src/api/unihelpApi.js`), so no API URL has to be configured at build time.

### 3.5 Module-Specific Configuration

#### 3.5.1 Authentication, sessions and e-mail (Furkan)

Implemented in PR #10 (T3.1, T3.7, T3.9). All settings below are in the final `application.yml`, `docker-compose.yml` and `.env.example`; none needs a manual step when the defaults are kept.

**Sessions and CSRF (FR-05, FR-07, NFR-03; Design Document §4.1.3)** — configured in code (`com.unihelp.auth.security.SecurityConfig`) and `application.yml`:

| Setting | Final value | Reason |
|---|---|---|
| Session store | Spring Session JDBC, tables `spring_session` / `spring_session_attributes` in the same PostgreSQL database; `spring.session.jdbc.initialize-schema: always` creates them at startup | No extra service; sessions survive a backend restart; suspension can delete every session of one user (FR-28) |
| Idle timeout | `spring.session.timeout` and `server.servlet.session.timeout` = `60m` | FR-07: session ends after 60 minutes without a request |
| Session cookie | `SESSION`, `HttpOnly`, `SameSite=Lax`; `Secure` automatically when the request arrives over HTTPS (`server.forward-headers-strategy: native` trusts nginx's `X-Forwarded-Proto`) | JavaScript cannot read the cookie; the cookie still works on the plain-HTTP demo on `localhost` |
| Session fixation | The old session is invalidated and a new id is issued at every login | A cookie planted before login is useless afterwards |
| CSRF | `CookieCsrfTokenRepository` (cookie `XSRF-TOKEN`, readable by the SPA), header `X-XSRF-TOKEN`; the token is renewed on every response and again after logout; `GET /api/auth/csrf` bootstraps it | Every `POST/PUT/PATCH/DELETE` without the header gets `403`. The SPA (`unihelpApi.js`) already sends the header, so nginx needs no change |
| Open endpoints | `POST /api/auth/register`, `/login`, `/logout`; `GET /api/auth/verify`, `/api/auth/csrf`. `/api/admin/**` requires `ROLE_ADMIN`; every other `/api/**` needs a session | Unauthenticated → `401`, wrong role or missing CSRF → `403`, both as Problem Details |
| Password hashing | BCrypt, work factor `unihelp.auth.bcrypt-strength: 12` (tests use 4 only to run faster) | NFR-02 |

**Environment variables (backend service in `docker-compose.yml`, values from `.env`)**

| Variable | Demo value | Default | Purpose |
|---|---|---|---|
| `ALLOWED_EMAIL_DOMAINS` | not set | `etu.edu.tr` | Comma-separated list copied into the `allowed_domains` table at startup (FR-01). The check is an exact match of the part after the last `@`, so `mail.etu.edu.tr` or `etu.edu.tr.example.com` are rejected unless listed |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | set in `.env` on the demo host only | empty → no admin is created | Creates the administrator account (role ADMIN, already ACTIVE) at startup if it does not exist yet; never overwrites an existing account. Administrators cannot be created through the API. Treated as a secret like `MESSAGE_ENCRYPTION_KEY` |
| `APP_BASE_URL` | `http://localhost:8081` | same | Start of the verification link in the e-mail: `APP_BASE_URL/verify?token=…`, which the SPA's `/verify` route sends to `GET /api/auth/verify` |
| `MAIL_ENABLED` | `false` | `false` | `true`: e-mails are sent over SMTP. `false` (demo): nothing is sent; the full e-mail text, including the verification link, is written to the backend log with the recipient masked (`a***@etu.edu.tr`) |
| `MAIL_FROM` | default | `UniHelp <no-reply@unihelp.local>` | Sender address |
| `SMTP_HOST` / `SMTP_PORT` / `SMTP_USERNAME` / `SMTP_PASSWORD` | not set | `localhost` / `587` / empty / empty | SMTP server with STARTTLS (`SMTP_AUTH`, `SMTP_STARTTLS` default `true`); 5-second connect/read/write timeouts so a slow server cannot block a request |

**E-mail behaviour (FR-03, FR-22, FR-23, T3.7).** Verification and notification e-mails are sent only **after** the database transaction commits, so a failed registration never sends a link. A failed SMTP delivery is logged and does not fail the request. New-message notifications are limited to one e-mail per conversation every 30 minutes, and users who turned notifications off (`PATCH /api/auth/me/notifications`) receive none. In the demo (`MAIL_ENABLED=false`) the verification link is taken from the log:

```bash
docker compose logs backend | grep -A4 "Subject: UniHelp: verify"
```

**Demo setup for UC1 and UC4**

1. Add `ADMIN_EMAIL=at.admin@etu.edu.tr` and a strong `ADMIN_PASSWORD` to `.env` (8+ characters, an uppercase letter and a digit), then run `./scripts/deploy.sh`. The log shows `Administrator account created with alias …`.
2. Register the test students in the SPA; open each verification link from the log (command above).
3. For a real mailbox, set `MAIL_ENABLED=true` and the `SMTP_*` values (for example a university or Gmail SMTP account with an app password) and redeploy with `docker compose up -d backend`.

**Deviations from the design.** None in behaviour. `spring.session.jdbc.initialize-schema` is `always` instead of a migration script because the project uses `ddl-auto: update` for all other tables as well (§3.3).

#### 3.5.2 Posts, images and database (Enis)

| Configuration | Actual Enis implementation |
|---|---|
| Image path | `POST_IMAGE_DIRECTORY` maps to `unihelp.posts.image-directory`; default `./data/post-images` relative to backend working directory. Docker sets `/app/data/post-images`. |
| Persistence | Backend mounts named volume `post-images:/app/data/post-images`; PostgreSQL retains its separate `db-data` volume. Rebuild/restart must preserve both volumes. |
| Upload envelope | Spring multipart max-file-size `5MB`, max-request-size `6MB`; service enforces the FR-10 decimal byte ceiling of 5,000,000, independently of the transport envelope. Existing nginx `6m` from Efe's branch allows JSON overhead. |
| Image validation | One part only; declared JPEG/PNG must match decodable content. Dimension ceiling 20 million pixels prevents excessive decode allocation. Files are re-encoded (discarding original metadata) and stored with random server-generated names; client filenames are never paths. |
| Image delivery | Authenticated `GET /api/posts/{id}/image`, subject to the same detail visibility checks, correct media type, `nosniff` and private/no-store headers. The directory is not a public static resource. |
| File transactions | New file is removed on DB rollback; replaced/deleted file is removed after commit. Unexpected filesystem cleanup failures are logged for operator retry. Ordinary restart does not automatically reconcile old orphan files. |
| Database | JPA creates/maps post/image/audit fields and indexes with existing schema configuration. `post_images.post_id` is unique; report uniqueness is unchanged. No invented production benchmark or applied external SQL migration is claimed. |
| Demo seed | No default privileged account or automatic production seed is added. Create A/B/admin via the integrated auth/setup process. Tests create synthetic users/posts/reports in H2, not in the demo database. |

**Authentication integration:** UC1 establishes the authenticated session principal with the numeric persisted user id. `CurrentActor` reads that principal and checks the account's ACTIVE status and ADMIN role against the database. The integrated security filter chain enforces session authentication and CSRF protection. `UserQuery.getDisplayAlias` resolves the author's display alias, and `AuthService.setSuspended` revokes the user's sessions. Real registration, verification, login and UC2 operations were verified together over HTTP in AT-02 Run 2.

**Integration status:** the integrated Compose configuration contains the message encryption key, PostgreSQL `db-data` volume and private `post-images` volume. The final Docker deployment and nginx configuration are documented in §4, with Efe's recorded deployment from main `1b3e88a`. Enis's additional local Run 2 on main snapshot `01b085c` passed all 76 backend tests using H2, real HTTP sessions and filesystem-backed module checks. See [Test Results Report §2.2](../test-results/UniHelp_Test_Results_Report.md#22-at-02--uc2) and its committed Run 2 log. The remaining AT-02 deployment checks cover the browser UI, XSS execution and image persistence across container restart.

#### 3.5.3 Frontend (Taha)

Implemented in PR #6 (T3.3, T3.8, T3.12) and PR #12 (`FR-21` unread counter refresh). The React SPA (`frontend/`) is compiled into static assets and needs **no environment-specific build variables** (`VITE_*`), so the same build works identically behind Vite's dev proxy or nginx in Docker.

| Configuration | Final value / file | Reason |
|---|---|---|
| Build toolchain | React 18.3 + Vite 6.4 (`frontend/package.json`, `frontend/vite.config.js`), built inside `node:22-alpine` with `npm ci && npm run build` (`frontend/Dockerfile`) | Reproducible static bundle (`frontend/dist/`, ~460 kB JS / ~45 kB CSS) served by `nginx:1.27-alpine` |
| API & CSRF client | Relative base path `/api` (`frontend/src/api/unihelpApi.js`); bootstraps `XSRF-TOKEN` via `GET /api/auth/csrf`, sends `X-XSRF-TOKEN` on mutating calls, restores active sessions via `GET /api/auth/me`, and handles `401` redirects (`FR-07`) | Same-origin cookies and CSRF work without CORS or environment-specific URLs |
| Local dev proxy | `vite.config.js` proxies `/api` to `http://localhost:8080` during `npm run dev` | Mirrors the production `nginx.conf` `/api/` reverse proxy during local development |
| Client-side upload & security rules | Pre-upload JPEG/PNG and ≤ 5 MB check (`PostFormPage.jsx`, FR-10); escaped JSX plain-text rendering only (`FR-13`, `NFR-03`); zero `/api/posts` requests when unauthenticated (`HomePage.jsx`, `NFR-03`) | Immediate user feedback before hitting nginx `6m` / backend limits and defense-in-depth against XSS |
| Browser storage (`localStorage`) | Only two functional preference keys: `unihelp_lang` (`tr` default / `en`, `NFR-12`) and `unihelp_theme` (`light` / `dark`, applied pre-paint in `frontend/index.html` to prevent FOUC) | Zero third-party trackers or analytics; documented on public non-auth-gated `/privacy`, `/terms`, and `/cookies` pages |
| Automated checks (CI) | `npx vitest run` (27 Vitest + React Testing Library flow tests) and `npm run build` in `.github/workflows/ci.yml` (§2.5) | Prevents UI, localization, privacy, and build regressions on every pull request |

### 3.6 Configuration Changes Made During Deployment

| # | Change | Files | Why |
|---|---|---|---|
| C1 | Added the `MESSAGE_ENCRYPTION_KEY` variable and `.env.example` | `docker-compose.yml`, `.env.example`, `application.yml` | Message encryption (NFR-02) needs a key that is not stored in Git |
| C2 | Enabled RFC 9457 Problem Details | `application.yml` | During the trial the frontend received only `HTTP <status>` without the error text; with this setting the `detail` field carries the message |
| C3 | Added the `frontend` service (nginx) and `frontend/Dockerfile`, `frontend/nginx.conf` | `docker-compose.yml`, `frontend/` | The PA-2 Compose file only had `db` and `backend`; the demo needs the SPA |
| C4 | Added `.dockerignore` files | `backend/.dockerignore`, `frontend/.dockerignore` | Keep `target/` and `node_modules/` out of the build context (faster, reproducible builds) |
| C5 | Added `scripts/deploy.sh` | `scripts/deploy.sh` | One-command, repeatable deployment that never overwrites an existing key |
| C6 | Added `.gitattributes` (`*.sh text eol=lf`) | `.gitattributes` | A plan review showed that a Windows checkout converts the script to CRLF line endings and bash then stops at `set -euo pipefail` |
| C7 | Allowed `*.log` files under `docs/**/logs/` in `.gitignore` | `.gitignore` | The repository ignored all `*.log` files, so the deployment and test logs referenced in the documents were not committed at first |
| C8 | Added `scripts/backup.sh`, `scripts/restore.sh`; `backups/` in `.gitignore` | `scripts/`, `.gitignore` | Database and image backups for the data-loss risk of the Project Plan (§2.6) |
| C9 | Added the authentication and e-mail variables (`ALLOWED_EMAIL_DOMAINS`, `ADMIN_*`, `APP_BASE_URL`, `MAIL_*`, `SMTP_*`) and the session/CSRF settings (§3.5.1) | `docker-compose.yml`, `.env.example`, `application.yml` | UC1 needs a demo administrator for UC4, verification links that work without a mail server, and SMTP settings that are not stored in Git |

**Differences for an internet-facing deployment (not needed for the demo)**

- TLS: put the stack behind the hosting provider's HTTPS endpoint (or add certificates to nginx) and redirect HTTP to HTTPS (NFR-01).
- Do not publish ports 8080 and 5432; only the HTTPS port is public.
- Set `MESSAGE_ENCRYPTION_KEY` and a strong database password in the provider's secret settings instead of `.env`.

---

## 4. Logs and Outputs

The final deployment was performed on 29-11-2026 at 14:28 UTC from `main` at `1b3e88a` (all four modules merged), on a Linux host with Docker 29.9, using `./scripts/deploy.sh` on a fresh database. The AT-03 acceptance test was run on this deployment (Test Results Report §2.3). All outputs are committed in [`docs/deployment/logs/`](logs/).

| File | What it shows | Result |
|---|---|---|
| [`00-build-frontend.log`](logs/00-build-frontend.log) | `npm run build` of the SPA | Built in 1.5 s, no errors |
| [`10-deploy-script.log`](logs/10-deploy-script.log) | `./scripts/deploy.sh` on a fresh database (includes `docker compose up -d --build`) | Containers created; `db` healthy, then `backend` and `frontend` started; readiness detected |
| [`02-compose-ps.txt`](logs/02-compose-ps.txt) | `docker compose ps` (V1) | All three containers up, `db` healthy |
| [`03-backend-startup.log`](logs/03-backend-startup.log) | Backend log until start-up (V2) | `HikariPool-1 - Start completed`, `Tomcat started on port 8080`, `Started UniHelpApplication in 4.554 seconds` |
| [`04-smoke-test.txt`](logs/04-smoke-test.txt) | HTTP checks through nginx (V4, V5) | `/` and `/feed`: 200; `/api/auth/csrf`: 200 with the `XSRF-TOKEN` cookie; `/api/conversations` without a session: `401` Problem Details |
| [`05-db-tables.txt`](logs/05-db-tables.txt) | `\dt` in PostgreSQL (V3) | 11 tables (application and session tables) |
| [`06-missing-key.log`](logs/06-missing-key.log) | Start without the key (V6) | Backend stops: `MESSAGE_ENCRYPTION_KEY is not set` |
| [`07-frontend-home.png`](logs/07-frontend-home.png), [`08-frontend-login.png`](logs/08-frontend-login.png) | Deployed SPA in Chromium (1280×800) | Start and login pages render |
| [`09-browser-check.txt`](logs/09-browser-check.txt) | Page status and browser console | 200 for both pages; the two console entries are the expected `401` of `GET /api/auth/me` for a guest |
| [`11-nginx-api-requests.log`](logs/11-nginx-api-requests.log) | API requests seen by nginx | API calls of the SPA and of the AT-03 run with their status codes |
| [`12-backup-restore.log`](logs/12-backup-restore.log) | Backup, full data deletion and restore (§2.6) | State after the restore identical to the state before the backup |

Excerpt from `03-backend-startup.log`:

```text
HikariPool-1 - Start completed.
Tomcat started on port 8080 (http) with context path '/'
Started UniHelpApplication in 4.554 seconds (process running for 4.924)
```

Excerpt from `04-smoke-test.txt`:

```text
### GET /api/conversations via nginx without a session
HTTP/1.1 401
Content-Type: application/problem+json
{"type":"about:blank","title":"Unauthorized","status":401,"detail":"Please log in to continue.","instance":"/api/conversations"}
```

**Findings**

1. **The deployment works with all modules.** All containers start, the backend connects to PostgreSQL and creates the schema, the SPA is served, and API calls reach the backend through nginx with session and CSRF handling. The AT-03 acceptance test passed on this deployment (16/16 steps).
2. **Trial deployment before the merges (historical).** The first trial deployment (29-11-2026 13:10 UTC, before the UC1 and UC2 code was merged) showed `404` for `/api/auth/me` and `/api/auth/csrf` and `501` for the protected endpoints. Both are fixed in the final deployment.
3. **Plan review.** All commands of §2.1–§2.4 were executed as written on `main` (deploy, V1–V6, stop, restart with kept data and key, rebuild of one service, reset with `down -v`). The review led to changes C6 and C7 (§3.6) and to the Windows note in §2.1.
4. **Build environment note.** In this environment, containers started during `docker build` had no internet access. The backend JAR and the SPA were therefore built on the host with the same commands (`mvn package -DskipTests`, `npm ci && npm run build`) and copied into the same runtime images (`eclipse-temurin:21-jre`, `nginx:1.27-alpine`). On a machine with internet access the committed multi-stage Dockerfiles do this inside Docker (§2.2). **Before the demo, run `./scripts/deploy.sh` once on the demo machine** to confirm the in-Docker build there.

---

## Task Matrix

R = Responsible (wrote the section / did the task), C = Contributed / reviewed.

| Section / task | Furkan Yılmaz | Efe Deniz Kahvecioğlu | Enis Talha Öztepe | Muhammed Taha Kaya |
|---|:-:|:-:|:-:|:-:|
| Contributors list, Change Record, Table of Contents & PDF export | | | | R |
| 1 Deployment Overview (incl. §1.2 diagram update) | | R | | C |
| 2 Deployment Process (incl. `scripts/deploy.sh`, CI §2.5) | | R | | |
| 2.6 Backup and Restore (incl. `scripts/backup.sh`, `scripts/restore.sh`) | | R | | |
| 3.1–3.4 Services, environment, backend and proxy configuration | | R | | |
| 3.5.1 Authentication, sessions and e-mail configuration | R | | | |
| 3.5.2 Posts, images and database configuration | | | R | |
| 3.5.3 Frontend configuration | | | | R |
| 3.6 Configuration changes (C1–C8 Efe, C9 Furkan) | C | R | | |
| 4 Logs and Outputs (final deployment) | | R | | |
| Code: `docker-compose.yml`, Dockerfiles, `nginx.conf`, `.env.example` | C | R | C | |
