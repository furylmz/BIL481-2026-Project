# UniHelp — Test Results Report

| | |
|---|---|
| **Course** | BIL 481 Software Engineering — Project Assignment 3 |
| **Project** | UniHelp — Campus Helping Platform |
| **Document** | Test Results Report |
| **Version** | 0.1 (draft) |
| **Due date** | 29-11-2026 |

## Contributors

<!-- TODO: Taha — finalize the contributors list and Table of Contents (as in PA-2). -->

| Name | Role | GitHub | Sections Written |
|---|---|---|---|
| Furkan Yılmaz | Project Manager, Backend Developer (Authentication, Security, Reporting, Notifications) | `@furylmz` | AT-01 and AT-04 results and analysis |
| Efe Deniz Kahvecioğlu | QA / Test Lead, DevOps Engineer, Backend Developer (Messaging, Data Lifecycle) | `@efed3n1z` | §1.1, §1.2, AT-03 results and analysis, §4 |
| Enis Talha Öztepe | Software Architect, Backend Developer (Posts, Search, Admin, Database) | `@enisoztepe` | AT-02 results and analysis |
| Muhammed Taha Kaya | Requirements Analyst, UI/UX Designer, Frontend Developer | `@mt-kaya` | ToC & final review |

## Table of Contents

1. [Introduction](#1-introduction)
   1. [Test Run Information](#11-test-run-information)
   2. [Summary](#12-summary)
2. [Test Results Overview](#2-test-results-overview)
   1. [AT-01 — UC1](#21-at-01--uc1)
   2. [AT-02 — UC2](#22-at-02--uc2)
   3. [AT-03 — UC3](#23-at-03--uc3)
   4. [AT-04 — UC4](#24-at-04--uc4)
3. [Test Results Analysis](#3-test-results-analysis)
   1. [AT-01](#31-at-01)
   2. [AT-02](#32-at-02)
   3. [AT-03](#33-at-03)
   4. [AT-04](#34-at-04)
4. [Logs and Outputs](#4-logs-and-outputs)
5. [Task Matrix](#task-matrix)

---

## 1. Introduction

### 1.1 Test Run Information

| Item | Value |
|---|---|
| Tests | AT-01 – AT-04 as defined in the Acceptance Tests and Acceptance Criteria document |
| System under test | Docker Compose deployment (Deployment Plan §2) |
| Build | AT-03 run 2: `main` at `1b3e88a` (after PR #10, all four modules merged); other tests: see their sections |
| Date of the final run | AT-03 run 2: 29-11-2026 14:28 UTC (17:28 Türkiye time) |
| Browser | Chrome (desktop, 1280 × 800) |
| Testers | Each scenario is tested by its owner: AT-01 and AT-04 Furkan, AT-02 Enis, AT-03 Efe |

Result values: **Pass** (all steps pass), **Fail** (at least one step fails), **Blocked** steps count as failed (Acceptance Tests §1.4).

### 1.2 Summary

| Test | Scenario | Criteria | Result | Main issue |
|---|---|---|---|---|
| AT-01 | UC1 — Register, verify & log in | AC-1.x | <!-- TODO: Furkan --> | |
| AT-02 | UC2 — Create and manage a post | AC-2.1–AC-2.9 | **Run 2 API/session checks Pass; full acceptance pending** | UC1 login/session blocker cleared; deployed PostgreSQL/browser/image-persistence checks remain |
| AT-03 | UC3 — Search the feed and contact the author | AC-3.1 – AC-3.10 | **Pass** (run 2, 29-11-2026 14:28 UTC: 16/16 steps) | Run 1 was blocked by missing UC1/UC2 functions (§3.3); one observation outside UC3 (unread counter, FR-21) |
| AT-04 | UC4 — Report, auto-hide, admin review | AC-4.x | <!-- TODO: Furkan --> | |

---

## 2. Test Results Overview

### 2.1 AT-01 — UC1

<!-- TODO: Furkan — result per step, issues encountered. -->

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

<!-- TODO: Furkan — result per step, issues encountered. -->

---

## 3. Test Results Analysis

### 3.1 AT-01

<!-- TODO: Furkan -->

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

### 3.4 AT-04

<!-- TODO: Furkan -->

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

Enis evidence: [`logs/AT-02-test-summary.txt`](logs/AT-02-test-summary.txt), [`logs/AT-02-maven-verify.txt`](logs/AT-02-maven-verify.txt). The latter includes the unmocked 501 login/401 guest observations. No screenshot is fabricated for a blocked UI run.

<!-- TODO: Furkan — add logs/screenshots of AT-01 and AT-04. -->

---

## Task Matrix

R = Responsible (ran the test / wrote the section), C = Contributed / reviewed.

| Section / task | Furkan Yılmaz | Efe Deniz Kahvecioğlu | Enis Talha Öztepe | Muhammed Taha Kaya |
|---|:-:|:-:|:-:|:-:|
| Document structure, §1 test run information and summary | | R | | |
| Contributors list and Table of Contents | | | | |
| AT-01 run, results and analysis | | | | |
| AT-02 run, results and analysis | | | R | |
| AT-03 run, results and analysis | | R | | |
| AT-04 run, results and analysis | | | | |
| 4 Logs and Outputs (AT-03 and deployment logs) | | R | | |

| AT-02 automated evidence and integration blockers | | | R | |
