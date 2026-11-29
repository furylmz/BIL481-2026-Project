# UniHelp — Test Results Report

| | |
|---|---|
| **Course** | BIL 481 Software Engineering — Project Assignment 3 |
| **Project** | UniHelp — Campus Helping Platform |
| **Document** | Test Results Report |
| **Version** | 1.0 (Final) |
| **Due date** | 29-11-2026 |

## Contributors

| Name | Role | GitHub | Sections Written |
|---|---|---|---|
| Furkan Yılmaz | Project Manager, Backend Developer (Authentication, Security, Reporting, Notifications) | `@furylmz` | §§2.1, 2.4, 3.1, 3.4, 4 (AT-01/AT-04 logs) |
| Efe Deniz Kahvecioğlu | QA / Test Lead, DevOps Engineer, Backend Developer (Messaging, Data Lifecycle) | `@efed3n1z` | §§1.1, 1.2, 2.3, 3.3, 4 (AT-03 & deployment logs) |
| Enis Talha Öztepe | Software Architect, Backend Developer (Posts, Search, Admin, Database) | `@enisoztepe` | §§2.2, 3.2, 4 (AT-02 logs) |
| Muhammed Taha Kaya | Requirements Analyst, UI/UX Designer, Frontend Developer | `@m-tkaya` | §§2.5, 3.3 (FR-21 resolution), 3.5, 4 (frontend log), Change Record, Contributors, ToC, Task Matrix & final PDF export |

## Change Record

| Version | Date | Updated Section | Description of Changes | Updated By |
|---|---|---|---|---|
| 0.1 | 29-11-2026 | §§1, 2.3, 3.3, 4 | Initial report structure and AT-03 Run 1 (blocked) results and logs (PR #8) | Efe Deniz Kahvecioğlu |
| 0.2 | 29-11-2026 | §§1.2, 2.2, 3.2, 4 | Added AT-02 Run 1 module results and Run 2 real HTTP session verification (76/76 backend tests; PR #9, PR #13) | Enis Talha Öztepe |
| 0.3 | 29-11-2026 | §§1.1, 1.2, 2.3, 3.3, 4 | Added AT-03 Run 2 end-to-end Pass (16/16 steps) on Docker deployment with screenshots and logs (PR #11) | Efe Deniz Kahvecioğlu |
| 0.4 | 29-11-2026 | §§1.1, 1.2, 2.1, 2.4, 3.1, 3.4, 4 | Added AT-01 (9/9 Pass) and AT-04 (10/10 Pass) Docker runs, defect D1 analysis, DB state, and UI screenshots (PR #15) | Furkan Yılmaz |
| 1.0 | 29-11-2026 | Header, Contributors, §§1.1–1.2, 2.5, 3.3, 3.5, 4, Task Matrix | Added §2.5 Frontend & NFR verification (27/27 Vitest + Lighthouse 100/100), §3.3 FR-21 fix resolution, §3.5 V&V & unified defect table, fixed Task Matrix split row, added Change Record, and exported PDF | Muhammed Taha Kaya |

## Table of Contents

1. [Introduction](#1-introduction)
   1. [Test Run Information](#11-test-run-information)
   2. [Summary](#12-summary)
2. [Test Results Overview](#2-test-results-overview)
   1. [AT-01 — UC1](#21-at-01--uc1)
   2. [AT-02 — UC2](#22-at-02--uc2)
   3. [AT-03 — UC3](#23-at-03--uc3)
   4. [AT-04 — UC4](#24-at-04--uc4)
   5. [Frontend Automated & NFR Verification (T4.5)](#25-frontend-automated--nfr-verification-t45)
3. [Test Results Analysis](#3-test-results-analysis)
   1. [AT-01](#31-at-01)
   2. [AT-02](#32-at-02)
   3. [AT-03](#33-at-03)
   4. [AT-04](#34-at-04)
   5. [Verification vs. Validation & Identified/Resolved Defects](#35-verification-vs-validation--identifiedresolved-defects)
4. [Logs and Outputs](#4-logs-and-outputs)
5. [Task Matrix](#task-matrix)

---

## 1. Introduction

### 1.1 Test Run Information

| Item | Value |
|---|---|
| Tests | AT-01 – AT-04 as defined in the Acceptance Tests and Acceptance Criteria document |
| System under test | Docker Compose deployment (Deployment Plan §2) |
| Build | AT-03 run 2: `main` at `1b3e88a` (after PR #10, all four modules merged); AT-01 and AT-04: `main` at `ce92d1b` plus the UC1 fix `1945a7a` (merged in PR #15); final CI & frontend suite: `main` at `912da8f` (PR #16, 76 backend + 27 frontend automated tests green) |
| Date of the final run | AT-03 run 2: 29-11-2026 14:28 UTC (17:28 Türkiye); AT-01 & AT-04: 29-11-2026 15:07 UTC (18:07 Türkiye); Frontend suite & build: 29-11-2026 15:25 UTC (18:25 Türkiye) |
| Browser | Chrome (desktop 1280 × 800 & 1440 × 900; mobile 390 × 844 for responsive/Lighthouse checks) |
| Testers | AT-01 & AT-04: Furkan Yılmaz · AT-02: Enis Talha Öztepe · AT-03: Efe Deniz Kahvecioğlu · Frontend & NFR verification: Muhammed Taha Kaya |

Result values: **Pass** (all steps pass), **Fail** (at least one step fails), **Blocked** steps count as failed (Acceptance Tests §1.4).

### 1.2 Summary

| Test | Scenario | Criteria | Result | Main issue |
|---|---|---|---|---|
| AT-01 | UC1 — Register, verify & log in | AC-1.1 – AC-1.8 | **Pass** (29-11-2026 15:07 UTC, Docker: 9/9 steps, 32/32 API checks) | Defect D1 (empty verification token → `500`) found in a preliminary run and fixed in `1945a7a` before the final run (§3.1) |
| AT-02 | UC2 — Create and manage a post | AC-2.1–AC-2.9 | **Run 2 API/session checks Pass; full acceptance pending** | UC1 login/session blocker cleared; deployed PostgreSQL/browser/image-persistence checks remain |
| AT-03 | UC3 — Search the feed and contact the author | AC-3.1 – AC-3.10 | **Pass** (run 2, 29-11-2026 14:28 UTC: 16/16 steps) | Run 1 was blocked by missing UC1/UC2 functions (§3.3); one observation outside UC3 (unread counter, FR-21 — fixed in PR #12) |
| AT-04 | UC4 — Report, auto-hide, admin review | AC-4.1 – AC-4.8 | **Pass** (29-11-2026 15:07 UTC, Docker: 10/10 steps, 41/41 API checks) | No defect; FR-22 e-mail to the author after an admin action not yet wired (outside UC4, §3.4) |
| Frontend & NFR (T4.5) | UC1–UC4 SPA flows, accessibility, responsive & TR/EN i18n | FR-01–FR-29 (UI), NFR-03/04/06/07/12 | **Pass** (29-11-2026 15:25 UTC: 27/27 Vitest + RTL, build OK, Lighthouse A11y 100/100) | FR-21 unread badge refresh fixed in PR #12 (`0896356`); 10-student moderated usability study & Safari/Firefox matrix scheduled post-PA-3 |

---

## 2. Test Results Overview

### 2.1 AT-01 — UC1

**Final run — 29-11-2026 15:07 UTC (18:07 Türkiye time).** `main` at `ce92d1b` plus the UC1 fix `1945a7a`, deployed with `./scripts/deploy.sh` (Deployment Plan §2.2) on a **fresh database** (no Docker volumes existed before), `.env` with `ADMIN_EMAIL=at.admin@etu.edu.tr`, `ADMIN_PASSWORD=AdminDemo2026` (test values) and `MAIL_ENABLED=false`. All three containers were up and `db` healthy ([`logs/AT-01-run/compose-ps.txt`](logs/AT-01-run/compose-ps.txt)). Executed through the nginx frontend `http://localhost:8081` with [`scripts/acceptance-uc1-uc4.sh`](../../scripts/acceptance-uc1-uc4.sh) (`curl`; every check is logged as `[expected …: OK/MISMATCH]`) and in Chrome (1280 × 800, Turkish UI) for the UI checks. Verification links were read from `docker compose logs backend`.

| Step | Criteria | Observed result | Result |
|---|---|---|---|
| 1 Non-university domains | AC-1.1 | `ali@gmail.com`, `a@etu.edu.tr.example.com`, `a@mail.etu.edu.tr` → `400` "A verified university e-mail address is required"; login as `ali@gmail.com` → `401`. UI: "Doğrulanmış bir üniversite e-posta adresi (@etu.edu.tr) gereklidir." ([screenshot](logs/AT-01-run/AT-01-step1-register-gmail-rejected.jpg)) | **Pass** |
| 2 Password policy | AC-1.2 | `short1A`, `alllowercase1`, `NoDigitsHere` → `400` each; UI checklist shows the missing rule | **Pass** |
| 3 Register A, duplicate, login before verification | AC-1.2, AC-1.3 | `201` "Verification e-mail sent. Please check your inbox."; `AT.Author@etu.edu.tr` → `409` "E-mail address is already registered"; login → `403` "Please verify your e-mail address first" | **Pass** |
| 4 Verification link | AC-1.4 | Backend log: `E-mail not sent (SMTP disabled). To: a***@etu.edu.tr …` with the link `http://localhost:8081/verify?token=…`; unknown token → `400`; the link → `200` "E-mail verified. You can now log in."; same link again → `400`. Database: only the 64-character SHA-256 hash is stored, `expires_at − created_at` = 24 h, `used_at` set | **Pass** |
| 5 Login and own profile | AC-1.5, AC-1.6 | `200` `{"email":"at.author@etu.edu.tr","displayAlias":"WisePanda285","role":"STUDENT","status":"ACTIVE",…}`; through nginx `Set-Cookie: SESSION=…; Path=/; HttpOnly; SameSite=Lax`; `/api/auth/me` → `200`, same alias; a row in `spring_session` with `principal_name` = user id | **Pass** |
| 6 Second student B | AC-1.5 | Alias `BoldTiger993` ≠ `WisePanda285`; all 8 aliases in `users` are different and match the pattern; none contains a part of an e-mail address. The UI header after login shows only `BoldTiger993` ([screenshot](logs/AT-01-run/AT-01-step6-feed-alias.jpg)) | **Pass** |
| 7 Lockout | AC-1.7 | Attempts 1–4 → `401` "Invalid e-mail or password"; 5th → `423` "Account locked. Try again in 15 minutes."; correct password → `423`. Database: C `status = LOCKED`, `failed_login_attempts = 5`. UI: "Hesabınız geçici olarak kilitlendi. Lütfen 15 dakika sonra tekrar deneyin." ([screenshot](logs/AT-01-run/AT-01-step7-login-locked.jpg)) | **Pass** |
| 8 No session / CSRF / logout | AC-1.8 | `/api/auth/me` and `/api/posts` without session → `401` "Please log in to continue."; logout without `X-XSRF-TOKEN` → `403`; with it → `204`; old cookie on `/me` → `401`. In the UI, logout followed by a new login without reloading the page also worked (fresh CSRF token after logout) | **Pass** |
| 9 Time-based rules | AC-1.4, AC-1.7 | `AuthServiceImplTest` (CI and local `mvn -B verify`): link at +24 h → `410`; lock at +14 min still `423`, at +15 min login succeeds | **Pass** |

**Result of AT-01: Pass** — all 9 steps and all 8 criteria (AC-1.1 – AC-1.8). Passwords are stored as BCrypt hashes with work factor 12 (`$2a$12$…`, [`logs/AT-04-run/AT-01-AT-04-db-state.txt`](logs/AT-04-run/AT-01-AT-04-db-state.txt)).

### 2.2 AT-02 — UC2

**Run 1 (historical), Enis — 29-11-2026**, code snapshot `ba05d0f`, based on main `fe58d30`. This is a local Java 25 / Maven run with H2 (PostgreSQL mode) and private test files; the code targets Java 21. No Docker/browser or production PostgreSQL run is claimed.

**Full-demo AT-02 result: Fail (blocked).** The unmocked diagnostic (`PostDemoReadinessTest`) observed `POST /api/auth/login` → 501 (auth stub) and unauthenticated `GET /api/posts` → 401. Real UC1 login/session preconditions cannot be satisfied, so a passing full UI scenario cannot be reported.

| AT-02 steps | Actual module evidence | Result / remaining acceptance work |
|---|---|---|
| Precondition: A/B log in through UC1 | Unmocked login returns 501; post guest read returns 401 | **Blocked**; implement/merge UC1 |
| 1–2 Create/field bounds | Real post MVC/service/H2; 201/400 and stored field/row-count assertions | Automated support **Pass**; UI flow blocked |
| 3–4 Images/detail/privacy | Actual PNG/JPEG and exact 5 MB accepted; oversized/forged/mismatched/duplicate files rejected; private image GET and alias-only JSON asserted | Automated support **Pass**; browser rendering not run |
| 5 Non-author mutations | PUT/DELETE/resolve each 403; post timestamps/text/state and image bytes unchanged | Automated support **Pass** (TC-03) |
| 6 Author update/replacement | 200 and one retained/replaced image; old file removed after commit | Automated support **Pass** |
| 7 Sanitization | All three text fields encoded before persistence | Persistence/API **Pass**; browser execution check **Blocked** |
| 8 Resolve/idempotence | RESOLVED persisted, repeat resolve 200, default feed excludes post | Automated support **Pass** |
| 9 Browser badge / messaging 409 | Efe's messaging implementation and real auth not yet on the tested main | **Blocked**, rerun with UC1/UC3 |
| 10–11 Visibility/access | HIDDEN/ARCHIVED other-user detail 404, author detail 200; guest/forged header 401 and suspended account 403 | Automated support **Pass** with principal/account fixtures |
| 12 Deletion | Image and conversation/message/report records removed; no post remains | Automated support **Pass** |

**Automated suite:** 26 tests, 0 failures, 0 errors, 0 skipped. Fourteen new `PostAcceptanceIntegrationTest` cases use real post/admin services, H2 and filesystem, but mock AuthService's alias/suspension operations and inject test servlet principals. One unmocked guest/readiness diagnostic checks the real current integration boundary. Eleven existing tests and one diagnostic complete the 26-case suite. See [`logs/AT-02-test-summary.txt`](logs/AT-02-test-summary.txt) for exact classes/cases and [`logs/AT-02-maven-verify.txt`](logs/AT-02-maven-verify.txt) for observed outputs.

Admin supporting checks also pass: student denied, admin queue/restore marks reports reviewed, removal deletes the post, audit records produced. Suspension is tested only as an AuthService delegation; actual session invalidation/login rejection still depends on Furkan.

JaCoCo: post package 196/207 lines (94.7%), admin package 62/64 (96.9%) in this run. Coverage includes fixtures exercised by supporting checks; it is not proof of full end-to-end acceptance.

#### Run 2 — real HTTP sessions, 29-11-2026 17:56 TRT (UTC+03:00)

Tested main snapshot `01b085c` with the new `PostSessionHttpIntegrationTest`. The local `mvn -B -f backend/pom.xml verify` run finished at 17:56:50 TRT with **76 tests, 0 failures, 0 errors, 0 skipped; BUILD SUCCESS**. The new test starts an embedded HTTP server on a random port, uses separate cookie stores for two students and a guest, and exercises the real auth, JDBC sessions, CSRF filter, post and messaging services. Its database is H2 in PostgreSQL mode. Verification tokens are captured from registration events by test configuration.

| Action | Observed result |
|---|---|
| Register, verify and log in A and B | Each returns 201, 200 and 200; authenticated `/me` returns 200 |
| Guest feed | 401 |
| A creates a post; B reads detail | 201 and 200; detail has authorAlias and no authorId/email |
| B edits, deletes or resolves A's post | Each returns 403; persisted title remains unchanged |
| A edits and resolves twice | Each returns 200; RESOLVED persisted |
| B loads default feed | 200; resolved post excluded |
| B attempts contact on resolved post | 409 with a valid first-message request |
| A deletes the post | 204; post row absent |

**Run 2 API/session result: Pass.** The historical 501 login blocker is cleared. Existing image, input-boundary and access-control module tests also pass in the 76-test suite. Full AT-02 acceptance still requires the deployed PostgreSQL/browser run, including image persistence across restart, XSS execution checks and the Resolved UI state. These checks were not performed in this local run.

The first attempt failed because the new test sent an empty conversation request, which correctly returned 400. Supplying the required JSON `content` field corrected the test and produced the expected 409. Raw successful output is committed as [AT-02-run2-maven-verify.txt](logs/AT-02-run2-maven-verify.txt).

### 2.3 AT-03 — UC3

**Run 1 (historical) — 29-11-2026 13:17 UTC**, deployment of branch `docs/efe-pa3` (messaging backend) merged with the frontend of PR #6, Docker Compose as in the Deployment Plan. Executed through the API with `curl` via the nginx frontend (`http://localhost:8081/api`), because the UI cannot get past the login page without the auth endpoints.

| Step | Criteria | Observed result | Result |
|---|---|---|---|
| Precondition 2 — register and log in A, B, C | — | `POST /api/auth/register` → `501` "PA-2 stub; implementation in T3.1"; `POST /api/auth/login` → `501`; `GET /api/auth/me` → `404` | **Blocked** |
| Precondition 3 — A creates P1–P3 | — | `POST /api/posts` → `501` "Authentication integration pending (T3.1)" | **Blocked** |
| 1 Feed | AC-3.1 | `GET /api/posts?page=0` → `501` | Blocked |
| 2–5 Search and filters | AC-3.2, AC-3.3 | `GET /api/posts?keyword=UMBRELLA` → `501` | Blocked |
| 6 Post detail | AC-3.4 | Not possible without a post | Blocked |
| 7–8 Start conversation, reuse | AC-3.5 | `POST /api/posts/1/conversations` → `501` "Authentication integration pending (T3.1)" | Blocked |
| 9–11 Exchange messages | AC-3.6 | `GET /api/conversations` → `501` | Blocked |
| 12 Invalid message bodies | AC-3.6 | Empty content → `400`; 1,001 characters → `400`; both as Problem Details | **Pass** |
| 13 Non-participant access | AC-3.7 | Not possible without users | Blocked |
| 14 No e-mail in responses | AC-3.8 | Not possible without a conversation | Blocked |
| 15 Resolved post | AC-3.9 | Not possible without a post | Blocked |
| 16 Ciphertext in the database | AC-3.10 | No messages could be created | Blocked |

**Result of run 1: Fail (blocked).** 1 step passed, 0 steps failed on their own, 15 steps and 2 preconditions blocked.

**Automated tests of the same rules (same build):** `mvn -B verify` → **35 tests, 0 failures, 0 errors** (`AT-03-automated-tests.log`). With the post and auth modules replaced by test doubles that follow their interfaces, these tests confirm:

| Criterion | Automated evidence | Result |
|---|---|---|
| AC-3.5 | `MessageServiceImplTest`: conversation created with encrypted first message; existing conversation reused; own post → 409; hidden/archived/unknown post → 404 | Pass |
| AC-3.6 | `MessageServiceImplTest`: participant sends, activity time updated; history decrypted in order; `MessageApiErrorFormatTest`: invalid body → 400 Problem Details | Pass |
| AC-3.7 | `MessageServiceImplTest`: non-participant → 403 for read and send | Pass |
| AC-3.8 | `MessagingPrivacyIntegrationTest` (TC-04): all conversation/message responses serialized to JSON contain no e-mail address and no e-mail key; `MessageDtoPrivacyTest` | Pass |
| AC-3.9 | `MessageServiceImplTest`: Resolved post → 409 with the exact frontend text, for start and send | Pass |
| AC-3.10 | `MessagingPrivacyIntegrationTest`: `messages.content_ciphertext` contains no plain text; `AesGcmMessageEncryptorTest`: unique IV per message, tampering and wrong key rejected | Pass |
| AC-3.1 – AC-3.4 | Feed, search, filter and detail belong to the `post` module; no implementation yet | Not covered |

Coverage: `MessageServiceImpl` 100 % of lines (82/82), `message` package 96.2 % (151/157), maximum cyclomatic complexity 5, which meets QA Plan §2.4 (≥ 70 %, ≤ 10).

**Run 2 — 29-11-2026 14:28 UTC (final)**, `main` at `1b3e88a` with all four modules merged, deployed on a fresh database with `./scripts/deploy.sh` (Deployment Plan §2.2). The steps of Acceptance Tests §4.3 were executed in Chromium (1280 × 800, Turkish UI) with the script [`scripts/at03-run.js`](scripts/at03-run.js): UI steps in the browser, API checks through the same logged-in browser session (session cookie + CSRF header), step 16 with `psql`. Accounts were registered and verified through UC1 (verification links taken from the backend log, `MAIL_ENABLED=false`); the system assigned the aliases A = `SilverRaven858`, B = `CleverHawk881`, C = `WittyOwl709`.

| Step | Criteria | Observed result | Result |
|---|---|---|---|
| Preconditions | — | A, B, C: register `201`, verify `200`, login `200`; 21 extra posts by C, then P1, P2 (with image), P3 created `201`; P3 resolved `200` | Pass |
| 1 Feed | AC-3.1 | Page 1: 20 posts (API and 20 cards in the UI), all Active, newest first, P2 before P1, P3 not shown, every card with title, snippet, category, time and author alias | **Pass** |
| 2 Search `UMBRELLA` | AC-3.2 | UI result: "Lost blue umbrella" | **Pass** |
| 3 Search `library` | AC-3.2 | UI result: "Lost blue umbrella" (word only in the description) | **Pass** |
| 4 Search without match | AC-3.2 | 0 cards, text "İlan bulunamadı" | **Pass** |
| 5 Keyword + filters | AC-3.3 | Active: only P2; status Resolved: 0 posts | **Pass** |
| 6 Post detail | AC-3.4, AC-3.8 | Description, location "Library", image, author alias and "Mesaj Gönder" shown; no e-mail address on the page | **Pass** |
| 7 First message (UI) | AC-3.5 | `201`, conversation 1 opened at `/conversations/1`, message marked as sent by B | **Pass** |
| 8 Second first message | AC-3.5 | `201` with the same conversation id 1; B's list has one entry for P2 | **Pass** |
| 9 A opens conversations | AC-3.5, AC-3.6 | One conversation, counterpart `CleverHawk881`; both messages in order | **Pass** |
| 10 A replies | AC-3.6 | `201`, sender alias `SilverRaven858` | **Pass** |
| 11 B sees the reply | AC-3.6 | Reply shown in B's thread with A's alias | **Pass** |
| 12 Length boundaries | AC-3.6 | Empty `400`, 1,001 characters `400`, 1,000 characters `201` | **Pass** |
| 13 Non-participant C | AC-3.7 | Not in C's list; read `403`; send `403` | **Pass** |
| 14 E-mail scan | AC-3.8 | 7 messaging responses and both conversation pages: 0 e-mail addresses, no e-mail key | **Pass** |
| 15 Resolved post | AC-3.9 | Message field and button disabled, Turkish banner shown; API `409` "This post is Resolved and no longer accepts new messages." | **Pass** |
| 16 Database | AC-3.10 | 4 rows (one per stored message), no plain text, 4 different IVs | **Pass** |

**Result of run 2: Pass — 16/16 steps, all criteria AC-3.1 – AC-3.10 met.**

The first execution of run 2 (14:27 UTC) reported steps 15 and 16 as failed although the system behaved correctly. Both were errors in the test script's checks, not in the system: step 15 expected the message form to be absent, while the design (Design Document §3.4.1, flow 3a) and the UI disable it; step 16 expected at least 5 stored messages, while the test stores exactly 4. The checks and the wording of AT-03 were corrected, the database was reset and the test was run again (the result above). The log of the first execution is kept: [`logs/AT-03-run2/AT-03-run2-first-attempt.log`](logs/AT-03-run2/AT-03-run2-first-attempt.log).

**Automated tests on the same build:** `mvn -B verify` on `main` `1b3e88a` → **75 tests, 0 failures, 0 errors**; all 27 messaging tests pass; `MessageServiceImpl` line coverage 100 % (89/89) ([`logs/AT-03-run2/AT-03-automated-tests.log`](logs/AT-03-run2/AT-03-automated-tests.log)).

### 2.4 AT-04 — UC4

**Final run — 29-11-2026 15:07 UTC, same Docker deployment and database as AT-01 (§2.1), directly after it.** API steps with `scripts/acceptance-uc1-uc4.sh` through nginx, UI steps in Chrome (1280 × 800, Turkish UI), database checks with `docker compose exec db psql`.

| Step | Criteria | Observed result | Result |
|---|---|---|---|
| Preconditions | — | D, E, F, G registered, verified and logged in (`201`/`200`/`200`); A created P "Found AirPods case" and P2 "Found calculator" (`201`); ADM (created from `ADMIN_EMAIL` at startup, log: `Administrator account created with alias BlueDolphin413`) logged in | Done |
| 1 First report | AC-4.1 | `201` `{"reportId":1,"postId":1,"reason":"FRAUD","createdAt":…}` — no count, no hidden flag; reason `NOT_A_REASON` → `400` | **Pass** |
| 2 Duplicate report | AC-4.2 | `409` "You have already reported this post."; in the UI the report dialog shows "Bu ilanı daha önce şikayet ettiniz." ([screenshot](logs/AT-04-run/AT-04-step2-duplicate-report.jpg)); still one row for B in `reports` | **Pass** |
| 3 Reports 2 and 3 | AC-4.3 | `201`, `201`; B opens P → `200`, `"status":"ACTIVE"` | **Pass** |
| 4 4th report | AC-4.3, AC-4.4 | E → `201`; B opens P → `404`; B searches `AirPods` → `200` with 0 results; author A opens P → `200`, `"status":"HIDDEN"`; F reports P → `404`. Backend log: `Post 1 hidden after 4 unique reports; waiting for administrator review` | **Pass** |
| 5 Student calls admin API | AC-4.6 | `403` "You do not have permission to perform this action." | **Pass** |
| 6 Admin queue | AC-4.1, AC-4.5 | `200`; first entry P: `"status":"HIDDEN"`, `"openReportCount":4`, `"alert":true`, four reports with `reporterAlias` only; stored comment "Asks for a deposit before returning the item." (`<b>` tags removed). UI: "Otomatik gizlendi (>3 şikayet)" on top of the queue ([screenshot](logs/AT-04-run/AT-04-step6-admin-queue-alert.jpg), taken with a second post hidden the same way, because P had already been restored by the API run) | **Pass** |
| 7 RESTORE | AC-4.7 | API: `200` `"status":"ACTIVE"`, `"openReportCount":0`, `"alert":false`, every report `"reviewed":true`; B opens P → `200`. UI: "Geri Yükle" → "#3 numaralı ilan için 'Geri Yükle' işlemi uygulandı.", open reports 0 ([screenshot](logs/AT-04-run/AT-04-step7-admin-restore.jpg)) | **Pass** |
| 8 REMOVE | AC-4.7 | D reports P2 → `201`; REMOVE → `204`; B opens P2 → `404`; P2 no longer in `posts` | **Pass** |
| 9 Suspension | AC-4.8 | Suspend A → `200` `"status":"SUSPENDED"`; A's existing session: `/api/auth/me` → `401`; A's login → `403` "Your account is suspended"; unsuspend → `200` ACTIVE; A's login → `200` | **Pass** |
| 10 Audit log and privacy | AC-4.6 | Audit log `200` with RESTORE, REMOVE, SUSPEND, UNSUSPEND, each with `actorId` 1 (ADM) — same four rows in `audit_log`; regex search of all AT-04 responses except A's own login profile: **0** e-mail addresses | **Pass** |

**Result of AT-04: Pass** — all 10 steps and all 8 criteria (AC-4.1 – AC-4.8).

### 2.5 Frontend Automated & NFR Verification (T4.5)

**Run — 29-11-2026 15:25 UTC (18:25 Türkiye time)** on `main` at `912da8f` (Muhammed Taha Kaya). Supplements AT-01–AT-04 by verifying all React SPA flows, client-side validation, localization, XSS escaping, accessibility, and production bundling.

| Check | Tool / Method | Observed Result | Target / Requirement | Result |
|---|---|---|---|---|
| Automated SPA flow & component tests | `npx vitest run --reporter=verbose` (`frontend/src/test/UniHelpFlows.test.jsx`) | **27 / 27 passed** in `10.37 s` (0 failures, 0 warnings); covers UC1–UC4 UI flows, TC-01/02/05/06 SPA steps, FR-10 5 MB JPEG/PNG validation, FR-12 Resolved disable, FR-13 XSS plain-text escaping, FR-20 alias-only privacy, FR-21 unread badge refresh (#27), CSRF header, TR/EN switching, and public `/privacy`, `/terms`, `/cookies` routes ([`logs/frontend-tests-and-build.txt`](logs/frontend-tests-and-build.txt)) | All automated frontend tests pass (QA Plan §1.2, §1.4) | **Pass** |
| Production bundle build | `npm run build` (Vite 6.4.6) | Built **486 modules** in `1.33 s` (`dist/assets/index-*.css` 44.99 kB / gzip 8.70 kB; `dist/assets/index-*.js` 460.21 kB / gzip 146.90 kB; 0 errors/warnings) | Clean reproducible build (NFR-10) | **Pass** |
| Continuous Integration | GitHub Actions `.github/workflows/ci.yml` (PR #16, `main` `912da8f`) | Both **Backend build and test** (Java 21, 76/76 tests) and **Frontend test and build** (Node 22, 27/27 tests + Vite build) completed `SUCCESS` | Green CI on every PR (QA Plan §1.4, NFR-10) | **Pass** |
| Accessibility audit | Chrome Lighthouse (`snapshot` mode, desktop & mobile) + ARIA/keyboard checks | Desktop: Accessibility **100 / 100**, Best Practices **100 / 100**, SEO 80; Mobile: Accessibility **100 / 100**, Best Practices **100 / 100**, SEO 80 | Lighthouse Accessibility ≥ 90 (NFR-07, QA Plan §2.3) | **Pass** |
| Responsive layout & i18n | Chrome visual check (`1440 × 900` desktop & `390 × 844` mobile) across Light/Dark & TR/EN | Zero horizontal overflow, 0 px layout shift across landing preview tabs, live TR/EN toggle (`unihelp_lang`) and FOUC-free Light/Dark theme (`unihelp_theme`) verified across guest, feed, detail, form, conversations, admin, and legal views | Responsive 360–1920 px (NFR-06) & bilingual TR/EN (NFR-12) | **Pass** |

*Scope note:* Moderated usability testing with ≥ 10 students (NFR-06, QA Plan §2.3) and full cross-browser testing on Firefox/Safari/Edge (NFR-08) are scheduled after PA-3 before final course evaluation; no unexecuted user-study metrics are claimed here.

---

## 3. Test Results Analysis

### 3.1 AT-01

AT-01 passed in the final run. One defect was found while the test was being prepared and fixed before that run.

**Defect D1 — empty verification token returned `500`.**

| Item | Description |
|---|---|
| Found | Preliminary run of the AT-01 steps on the same code before the Docker run (29-11-2026 14:34 UTC) |
| Observed | `GET /api/auth/verify?token=` → `500` `{"status":500,"error":"Internal Server Error"}`; backend log: `ConstraintViolationException: verify.token: boş değer olamaz` |
| Expected | `400` with the invalid-link message (AC-1.4) |
| Cause | `AuthController.verify` checks the parameter with `@NotBlank`. A failed method-parameter check throws `ConstraintViolationException`, which Spring does not turn into `400` by itself, and the auth controller had no handler for it (the post/admin controllers have their own, `PostApiErrors`) |
| Effect | No security impact (nothing is changed, no data in the response), but a user who opens a broken link sees a server error instead of "This verification link is invalid or has already been used." |
| Fix | `1945a7a`: an `@ExceptionHandler` in `AuthController` returns `400` Problem Details with that message; regression check in `AuthFlowIntegrationTest` |
| Retest | Final run: the empty-token case is part of the automated suite; all 76 backend tests pass on the tested build (`mvn -B verify`, 0 failures) |

The automated tests had not found D1 because they always sent a non-empty token. The acceptance test found it because it uses the real HTTP path with malformed input.

**Other observations**

- **Time-based rules.** The 24-hour link and the 15-minute lock cannot be waited for in a demo run. They are accepted on the basis of `AuthServiceImplTest`, which uses a controllable clock on the same code path and runs in CI on every pull request (step 9). The database confirms the stored values: `expires_at` is exactly 24 hours after registration, and the locked account has `locked_until` set.
- **Session storage.** Sessions are rows in `spring_session` in PostgreSQL, indexed by user id; this is what makes the immediate end of a suspended user's session in AT-04 step 9 possible.
- **Startup warnings.** On the empty database, Hibernate logs `WARN … constraint "…" of relation "…" does not exist, skipping` while it creates the schema ([`logs/AT-01-run/AT-01-AT-04-backend-log.txt`](logs/AT-01-run/AT-01-AT-04-backend-log.txt)). These are PostgreSQL notices from `ddl-auto: update` on first start, not errors; they do not appear on later starts.
- **Not covered by AT-01:** a real SMTP delivery. The demo uses `MAIL_ENABLED=false` (Deployment Plan §3.5.1); sending is covered by `NotificationServiceImplTest` with a mocked mail gateway, and a real mailbox needs only the `SMTP_*` settings.

### 3.2 AT-02

The post implementation is no longer a PA-2 stub. The automated evidence demonstrates real post storage/mutations, validation, text encoding, image handling, search and access-control decisions. API identity and alias fixtures isolate Enis's business rules from the incomplete UC1 implementation; they must not be mistaken for real browser login or proof of session/CSRF protection.

Two defects found during development were corrected and regression-tested: negative-page method validation initially propagated a server exception (now 400 Problem Details), and duplicate multipart images initially selected only the first image (now a list is validated and multiple parts return 400). Failed image-bearing transactions remove the newly written file, while failed replacements retain the original file.

Remaining blockers: merge real UC1, agree its principal representation with `CurrentActor`, implement alias lookup and suspension/session invalidation, and merge Efe's messaging branch. Then deploy the integrated build with PostgreSQL plus persistent image volume and repeat every AT-02 browser/API step, including XSS execution, resolved-post messaging, CSRF and image persistence across restart. Replace this blocked result only after recording that real run. No NFR-05/11 load or live PostgreSQL performance result was measured here.

**Post-merge regression run — 29-11-2026 16:43 Europe/Istanbul.** Integrated main `f5f1e5d` (Efe messaging and PA-3 documents) with Enis's branch. Maven verify: **50 tests, 0 failures, 0 errors, 0 skipped; BUILD SUCCESS**. The initial 26-case run above remains historical evidence for `ba05d0f`.

The merge preserved both the message encryption key and the post-image directory/volume. Duplicate YAML mappings introduced by automatic merging were consolidated. Post/admin callers now depend on `PostService` rather than its concrete implementation, so Efe's interface-based messaging integration fixtures can substitute the service correctly. No messaging test was disabled or weakened. Full UI/session acceptance is still blocked by the unimplemented UC1 boundary. Raw output: [`logs/AT-02-merged-main-verify.txt`](logs/AT-02-merged-main-verify.txt).

**Run 2 update.** Real registration, verification, session issuance and UC2 access now work together over HTTP. The current remaining acceptance work is the deployed PostgreSQL/browser/image-persistence run described in §2.2. The blocker statements above describe the historical runs.

### 3.3 AT-03

**Run 1 — why the test failed.** AT-03 is an end-to-end scenario: a logged-in student finds a post and writes to its author. In run 1 the steps were blocked before reaching the messaging part, because three functions from other scenarios were not available in the deployed build:

| # | Missing function | Effect on AT-03 | Owner / task |
|---|---|---|---|
| F1 | Registration and login (`/api/auth/register`, `/api/auth/login` return `501`) | No test users can log in (preconditions 2) | UC1, Furkan (T3.1) |
| F2 | Current user in the security context; `/api/auth/me` and `/api/auth/csrf`, which the SPA calls on every page, return `404` | Every protected endpoint, including messaging, answers `501` "Authentication integration pending" | UC1, Furkan (T3.1) |
| F3 | Post creation, feed, search, detail and `PostQuery.getPostSummary` (`501`) | No posts to search or to message about (preconditions 3, steps 1–6); the messaging service cannot read post status/author | UC2/UC3 post part, Enis (T3.2, T3.5) |

The messaging part itself showed **no defect**: the only step that could run (step 12) passed, and the automated tests that exercise the messaging rules with the real database and encryption all pass (§2.3).

**Discrepancies between design and implementation found during testing**

- The frontend needs `GET /api/conversations/{id}/messages` to load a thread; this endpoint was missing in the PA-2 design and was added to the messaging module and to Design Document §2.3.3.
- Error messages were not reaching the frontend (only `HTTP <status>`). Enabling RFC 9457 Problem Details fixed this for all modules (Deployment Plan §3.6, C2).
- The Resolved-post error text differed from the text in the frontend error map; it now matches, so the Turkish UI shows the translated message.

**Solutions applied after run 1**

1. The UC1 implementation was merged (PR #10): `MessageController` takes the user id from the session (`CurrentUser.requireId()`); `/api/auth/me` and `/api/auth/csrf` exist.
2. The post implementation was merged (PR #9): `PostQuery.getPostSummary` and the feed/search/detail endpoints work. No change in the messaging business logic was needed, because it depended only on the `PostQuery` / `UserQuery` interfaces.
3. The system was re-deployed from `main` on a fresh database and AT-03 was run again (run 2): **Pass, 16/16**.

**Run 2 — analysis.** All acceptance criteria of UC3 are met in the deployed system: search and filters behave as specified, the conversation is private to its two participants (a third student gets `403` even when calling the API directly), only display aliases are exchanged, Resolved posts reject messages in the UI and in the API, and the database stores only ciphertext with a unique IV per message.

**Observation outside the UC3 criteria (FR-21, Should).** When a participant opens a conversation, the unread counter in the conversation list on the same page still shows the old value (`1 okunmamış` in [`AT-03-step11-reply-B.png`](logs/AT-03-run2/AT-03-step11-reply-B.png)). The backend marks the messages as read when the thread is loaded (verified by `MessageServiceImplTest`), but `ConversationPage` loads the list only once when the page opens and does not reload it after a thread is opened. Proposed solution: reload the conversation list (or set the opened conversation's `unreadCount` to 0) after `getConversationMessages` succeeds. Owner: frontend (Taha). Not part of AC-3.1 – AC-3.10, so it does not change the result of AT-03.

- **Resolution (29-11-2026, PR #12 / commit `0896356`):** Fixed in `frontend/src/pages/ConversationPage.jsx` by resetting the opened conversation's `unreadCount` to `0` once `getConversationMessages` resolves (with `readConversationIdsRef` preventing stale flashes on direct `/conversations/:id` deep-links). Verified by new regression test #27 and updated test #17 in `frontend/src/test/UniHelpFlows.test.jsx` (`27/27` passing locally and in GitHub Actions CI).

### 3.4 AT-04

AT-04 passed without a defect. Points from the run:

- **Threshold boundary.** The post stayed visible after the 3rd unique report and was hidden by the 4th, matching FR-26 ("more than three") and Design Document §2.2.4. The count, the insert and the status change run in one transaction under a row lock on the post (`SELECT … FOR UPDATE` in PostgreSQL), so the result does not depend on the order or timing of the reports. Concurrent duplicates are additionally stopped by the `UNIQUE(post_id, reporter_id)` constraint, checked in `ReportServiceIntegrationTest`.
- **Three modules on one build.** The scenario crosses the report module and suspension in auth (Furkan) and the post moderation and admin service (Enis). The run shows that they work together on the deployed system: the hidden state set by the report module is respected by the post module's feed, search and detail, and the admin restore marks the reports reviewed, which resets the counter used by the report module.
- **Immediate effect of suspension.** The suspended user's already open session stopped working at once (step 9), because suspension deletes the user's rows in `spring_session`. This is the reason server-side sessions were chosen over JWT (Design Document §4.1.3).
- **Test design.** Account C is locked on purpose by AT-01, so AT-04 uses separate reporters D–G; this is stated in the preconditions (Acceptance Tests §4.4).
- **Not covered:** the FR-22 notification e-mail to the author after an admin action. `NotificationService.notifyModerationAction` exists, but the admin module does not call it yet. FR-22 is a Should requirement outside the four demo scenarios; proposed as a follow-up for the admin module (T3.10).

### 3.5 Verification vs. Validation & Identified/Resolved Defects

- **Verification** (*"are we building the system right?"*) is enforced continuously via automated JUnit 5 / Mockito unit tests, Spring Boot MockMvc / HTTP integration tests (`76/76` passing, JaCoCo service coverage ≥ 70%), and Vitest + React Testing Library flow tests (`27/27` passing) running on every PR in GitHub Actions CI.
- **Validation** (*"are we building the right system for TOBB ETÜ students?"*) is conducted through end-to-end acceptance runs (`AT-01`, `AT-03`, `AT-04` full Docker Compose + PostgreSQL + Chromium runs; `AT-02` real HTTP session verification), Chrome Lighthouse accessibility audits (`100/100`), and bilingual TR/EN responsive walkthroughs against campus lost-and-found / cooperation workflows.

**Consolidated Identified & Resolved Defects (PA-3)**

| Defect ID | Found In | Severity | Related UC / FR | Summary | Fix (Commit / PR) | Verification Result |
|---|---|---|---|---|---|---|
| `D1` | AT-01 preliminary run | Medium | UC1 / FR-03 | `GET /api/auth/verify?token=` (blank token) threw `ConstraintViolationException` and returned `500` instead of `400` | Added `@ExceptionHandler` in `AuthController` returning `400` Problem Details (`1945a7a`, PR #15) | **Verified** — `AuthFlowIntegrationTest` + AT-01 final Docker run (9/9 Pass) |
| `BUG-01` | Trial deployment | High | UC1–UC4 (Error UX) | Frontend received bare `HTTP <status>` without error text | Enabled RFC 9457 Problem Details in `application.yml` (PR #7, PR #8) | **Verified** — `MessageApiErrorFormatTest` + AT-01/03/04 UI alerts |
| `BUG-02` | Trial deployment | High | UC3 / FR-19 | Missing `GET /api/conversations/{id}/messages` endpoint required by SPA thread view | Added endpoint in `MessageController` and documented in Design Doc §2.3.3 (PR #7) | **Verified** — AT-03 Run 2 steps 7–11 pass |
| `BUG-03` | Trial integration | Medium | UC3 / FR-12, NFR-12 | Resolved-post `409` detail text did not match frontend TR/EN translation key | Aligned error string (`7eae1de`, PR #7) | **Verified** — AT-03 Run 2 step 15 renders Turkish translation |
| `BUG-04` | Deployment plan review | Medium | PA-3 Evidence | `.gitignore` (`*.log`) excluded `docs/**/logs/*.log` evidence files; Windows CRLF broke `scripts/deploy.sh` | Added `!docs/**/logs/*.log` exception and `.gitattributes` LF rule (PR #11) | **Verified** — all referenced logs tracked in Git |
| `BUG-05` | AT-03 Run 2 (`step11`) | Medium | UC3 / FR-21 | Unread badge (`1 okunmamış`) in conversation sidebar stayed stale after opening a thread | Reset opened thread's `unreadCount` to `0` after `getConversationMessages` in `ConversationPage.jsx` (`0896356`, PR #12) | **Verified** — new RTL regression test #27 & updated test #17 (`27/27` CI Pass) |
| `BUG-06` | Post development | Medium | UC2 / FR-10, FR-14 | Negative `page` query parameter raised server error; duplicate multipart image parts silently picked only first file | Added `PostApiErrors` (`400`) and strict multi-part list rejection in `PostController` (PR #9) | **Verified** — `PostAcceptanceIntegrationTest` passes |

---

## 4. Logs and Outputs

| File | Content |
|---|---|
| [`scripts/at03-run.js`](scripts/at03-run.js) | Script that executes the AT-03 steps (Playwright + API + `psql`); usage in its header |
| [`logs/AT-03-run2/AT-03-run.log`](logs/AT-03-run2/AT-03-run.log) | Run 2 (final): preconditions and the observed result of all 16 steps |
| [`logs/AT-03-run2/AT-03-results.json`](logs/AT-03-run2/AT-03-results.json) | Run 2: expected vs. observed result per step, aliases of the test accounts |
| `logs/AT-03-run2/AT-03-step*.png` | Run 2 screenshots: feed (1), search (2), empty result (4), detail (6), conversation of B (7) and A (9), reply (11), Resolved post (15) |
| [`logs/AT-03-run2/AT-03-step14-messaging-responses.json`](logs/AT-03-run2/AT-03-step14-messaging-responses.json) | Run 2: the 7 messaging API responses scanned in step 14 |
| [`logs/AT-03-run2/AT-03-step16-messages-table.txt`](logs/AT-03-run2/AT-03-step16-messages-table.txt) | Run 2: `messages` table (ciphertext and IV) inspected in step 16 |
| [`logs/AT-03-run2/AT-03-automated-tests.log`](logs/AT-03-run2/AT-03-automated-tests.log) | `mvn -B verify` on the same build: 75 tests, 0 failures; messaging tests and coverage |
| [`logs/AT-03-run2/AT-03-run2-first-attempt.log`](logs/AT-03-run2/AT-03-run2-first-attempt.log) | First execution of run 2 with the two incorrect script checks (see §2.3) |
| [`logs/AT-03-api-run.log`](logs/AT-03-api-run.log) | Run 1 (historical): requests and responses through the deployed nginx (`curl`), including the `501`/`404` responses that blocked the test and the `400` responses of step 12 |
| [`logs/AT-03-automated-tests.log`](logs/AT-03-automated-tests.log) | Run 1 (historical): `mvn -B verify` summary for that build: 35 tests, 0 failures; JaCoCo coverage of the messaging module |
| [`../deployment/logs/`](../deployment/logs/) | Deployment logs of the system under test (container status, backend startup, smoke tests, screenshots) |

Excerpt from run 2 (`AT-03-run2/AT-03-run.log`):

```text
[PASS] Step 13 (AC-3.7): C list contains it=false, read 403, send 403
[PASS] Step 14 (AC-3.8): 7 responses scanned: e-mail pattern found=false, e-mail key=false; other participant's e-mail on conversation pages=false
[PASS] Step 15 (AC-3.9): textarea disabled=true, button disabled=true, TR banner=true, API 409 "This post is Resolved and no longer accepts new messages."
[PASS] Step 16 (AC-3.10): 4 rows, plain text found=false, distinct IVs=4
RESULT: 16/16 steps passed → AT-03 PASS
```

Excerpt from run 1 (`AT-03-api-run.log`):

```text
### POST /auth/login {"email":"at.seeker@etu.edu.tr","password":"Seeker2026"}
HTTP/1.1 501
{"type":"about:blank","title":"Not Implemented","status":501,"detail":"PA-2 stub; implementation in T3.1","instance":"/api/auth/login"}

### POST /conversations/1/messages {"content":""}
HTTP/1.1 400
{"type":"about:blank","title":"Bad Request","status":400,"detail":"Invalid request content.","instance":"/api/conversations/1/messages"}
```

Enis evidence: [`logs/AT-02-test-summary.txt`](logs/AT-02-test-summary.txt), [`logs/AT-02-maven-verify.txt`](logs/AT-02-maven-verify.txt) (Run 1, including unmocked 501 login / 401 guest observations), [`logs/AT-02-merged-main-verify.txt`](logs/AT-02-merged-main-verify.txt) (post-merge 50-test regression run), and [`logs/AT-02-run2-maven-verify.txt`](logs/AT-02-run2-maven-verify.txt) (Run 2 real HTTP session verification, 76/76 passing). No screenshot is fabricated for a blocked UI run.

Furkan evidence — AT-01 and AT-04 final run on the Docker deployment (§2.1, §2.4):

| File | Content |
|---|---|
| [`logs/AT-01-run/AT-01-api-run.txt`](logs/AT-01-run/AT-01-api-run.txt) | Every AT-01 request and response through nginx with expected/observed status (32 checks, 0 mismatches); session cookie values redacted |
| [`logs/AT-04-run/AT-04-api-run.txt`](logs/AT-04-run/AT-04-api-run.txt) | Every AT-04 request and response (41 checks, 0 mismatches): reports, queue before/after RESTORE, REMOVE, suspension, audit log, e-mail regex result |
| [`logs/AT-04-run/AT-01-AT-04-db-state.txt`](logs/AT-04-run/AT-01-AT-04-db-state.txt) | PostgreSQL after the run (`psql`): users (alias, role, status, failed attempts, BCrypt prefix — no e-mail column selected), allowed domains, verification-token hashes and 24 h lifetime, posts, reports (`reviewed`), sessions per user, audit log |
| [`logs/AT-01-run/AT-01-AT-04-backend-log.txt`](logs/AT-01-run/AT-01-AT-04-backend-log.txt) | `docker compose logs backend` filtered: startup, allowed domain, administrator creation, verification e-mails in demo mode (masked recipient, token redacted), "Post … hidden after 4 unique reports", startup warnings |
| [`logs/AT-01-run/compose-ps.txt`](logs/AT-01-run/compose-ps.txt) | Container status during the run |
| [`logs/AT-01-run/maven-verify-summary.txt`](logs/AT-01-run/maven-verify-summary.txt) | `mvn -B verify` of the tested build: 76 tests, 0 failures, per test class |
| `logs/AT-01-run/AT-01-step1-…`, `-step6-…`, `-step7-….jpg` | UI: domain rejected (AC-1.1), alias in the header after login (AC-1.5), locked account (AC-1.7) |
| `logs/AT-04-run/AT-04-step2-…`, `-step6-…`, `-step7-….jpg` | UI: duplicate report (AC-4.2), queue with the auto-hide alert (AC-4.5), restore (AC-4.7) |
| [`../../scripts/acceptance-uc1-uc4.sh`](../../scripts/acceptance-uc1-uc4.sh) | Script that produced both `api-run` logs; can be re-run on any fresh deployment |

Excerpt from `AT-04-api-run.txt` (step 6):

```text
### [ADM] GET /api/admin/reports?page=0
HTTP 200  [expected 200: OK]
{"content":[{"postId":1,"title":"Found AirPods case","status":"HIDDEN","authorId":2,"authorAlias":"WisePanda285","openReportCount":4,"alert":true,"reports":[{"reportId":1,"reason":"FRAUD","comment":"Asks for a deposit before returning the item.","reporterAlias":"BoldTiger993","reviewed":false, …
```

Taha evidence — frontend automated tests & production build (`main` `912da8f`, §2.5):

| File | Content |
|---|---|
| [`logs/frontend-tests-and-build.txt`](logs/frontend-tests-and-build.txt) | Full verbatim output of `npx vitest run --reporter=verbose` (27/27 tests passed in 10.37 s, including FR-21 regression test #27) and `npm run build` (Vite 6.4.6, 486 modules in 1.33 s) |

Excerpt from `frontend-tests-and-build.txt`:

```text
 ✓ src/test/UniHelpFlows.test.jsx > ... > 27. UC3 (FR-21, BUG-05): ConversationPage clears the sidebar unread badge when a thread finishes loading 109ms
 Test Files  1 passed (1)
      Tests  27 passed (27)
   Duration  10.37s
dist/assets/index-YguSQn1R.css   44.99 kB │ gzip:   8.70 kB
dist/assets/index-B-MKuW0t.js   460.21 kB │ gzip: 146.90 kB
✓ built in 1.33s
```

---

## Task Matrix

R = Responsible (ran the test / wrote the section), C = Contributed / reviewed.

| Section / task | Furkan Yılmaz | Efe Deniz Kahvecioğlu | Enis Talha Öztepe | Muhammed Taha Kaya |
|---|:-:|:-:|:-:|:-:|
| Document structure, §1 test run information and summary | | R | | C |
| Contributors list, Change Record, Table of Contents & PDF export | | | | R |
| AT-01 run, results and analysis | R | | | |
| AT-02 run, results and analysis | | | R | |
| AT-02 automated evidence and integration blockers | | | R | |
| AT-03 run, results and analysis (incl. §3.3 FR-21 resolution) | | R | | C |
| AT-04 run, results and analysis | R | | | |
| 2.5 Frontend & NFR verification (Vitest, build, Lighthouse, responsive) | | | | R |
| 3.5 Verification vs. Validation & consolidated defect summary | C | C | C | R |
| 4 Logs and Outputs (AT-03 and deployment logs) | | R | | |
| 4 Logs and Outputs (AT-01/AT-04 run logs, database state, screenshots, acceptance script) | R | | | |
| 4 Logs and Outputs (frontend test & build log) | | | | R |
