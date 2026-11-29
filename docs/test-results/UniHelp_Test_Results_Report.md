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
| Build | <!-- TODO: Efe — commit SHA of the final `main` used for the final run --> |
| Date of the final run | <!-- TODO: Efe --> |
| Browser | Chrome (desktop, 1280 × 800) |
| Testers | Each scenario is tested by its owner: AT-01 and AT-04 Furkan, AT-02 Enis, AT-03 Efe |

Result values: **Pass** (all steps pass), **Fail** (at least one step fails), **Blocked** steps count as failed (Acceptance Tests §1.4).

### 1.2 Summary

| Test | Scenario | Criteria | Result | Main issue |
|---|---|---|---|---|
| AT-01 | UC1 — Register, verify & log in | AC-1.x | <!-- TODO: Furkan --> | |
| AT-02 | UC2 — Create and manage a post | AC-2.x | <!-- TODO: Enis --> | |
| AT-03 | UC3 — Search the feed and contact the author | AC-3.1 – AC-3.10 | **Fail (blocked)** in the run of 29-11-2026 13:17 UTC | Login (UC1) and post endpoints (UC2) not yet available; messaging rules pass in automated tests |
| AT-04 | UC4 — Report, auto-hide, admin review | AC-4.x | <!-- TODO: Furkan --> | |

---

## 2. Test Results Overview

### 2.1 AT-01 — UC1

<!-- TODO: Furkan — result per step, issues encountered. -->

### 2.2 AT-02 — UC2

<!-- TODO: Enis — result per step, issues encountered. -->

### 2.3 AT-03 — UC3

**Run 1 — 29-11-2026 13:17 UTC**, deployment of branch `docs/efe-pa3` (messaging backend) merged with the frontend of PR #6, Docker Compose as in the Deployment Plan. Executed through the API with `curl` via the nginx frontend (`http://localhost:8081/api`), because the UI cannot get past the login page without the auth endpoints.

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

<!-- TODO: Efe — run AT-03 again end to end after the UC1 and UC2 pull requests are merged, and add "Run 2" here. -->

### 2.4 AT-04 — UC4

<!-- TODO: Furkan — result per step, issues encountered. -->

---

## 3. Test Results Analysis

### 3.1 AT-01

<!-- TODO: Furkan -->

### 3.2 AT-02

<!-- TODO: Enis -->

### 3.3 AT-03

**Why the test failed.** AT-03 is an end-to-end scenario: a logged-in student finds a post and writes to its author. In run 1 the steps were blocked before reaching the messaging part, because three functions from other scenarios were not available in the deployed build:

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

**Proposed solutions**

1. Merge the UC1 implementation (F1, F2). `MessageController.currentUserId()` then reads the user id from the security context; no other change in the messaging module is needed because it already depends only on `UserQuery`.
2. Merge the post implementation (F3). `MessageServiceImpl` already calls `PostQuery.getPostSummary`; no change is needed.
3. Re-deploy from `main` with `./scripts/deploy.sh` on a fresh database and run AT-03 again (run 2).
4. Until then, keep the automated messaging tests in CI so that the messaging rules cannot regress.

### 3.4 AT-04

<!-- TODO: Furkan -->

---

## 4. Logs and Outputs

| File | Content |
|---|---|
| [`logs/AT-03-api-run.log`](logs/AT-03-api-run.log) | Requests and responses of AT-03 run 1 through the deployed nginx (`curl`), including the `501`/`404` responses that blocked the test and the `400` responses of step 12 |
| [`logs/AT-03-automated-tests.log`](logs/AT-03-automated-tests.log) | `mvn -B verify` summary for the same build: 35 tests, 0 failures; JaCoCo coverage of the messaging module |
| [`../deployment/logs/`](../deployment/logs/) | Deployment logs of the system under test (container status, backend startup, smoke tests, screenshots) |

Excerpt from `AT-03-api-run.log`:

```text
### POST /auth/login {"email":"at.seeker@etu.edu.tr","password":"Seeker2026"}
HTTP/1.1 501
{"type":"about:blank","title":"Not Implemented","status":501,"detail":"PA-2 stub; implementation in T3.1","instance":"/api/auth/login"}

### POST /conversations/1/messages {"content":""}
HTTP/1.1 400
{"type":"about:blank","title":"Bad Request","status":400,"detail":"Invalid request content.","instance":"/api/conversations/1/messages"}
```

<!-- TODO: Furkan, Enis — add the logs/screenshots of AT-01, AT-02 and AT-04 to docs/test-results/logs/. -->

---

## Task Matrix

R = Responsible (ran the test / wrote the section), C = Contributed / reviewed.

| Section / task | Furkan Yılmaz | Efe Deniz Kahvecioğlu | Enis Talha Öztepe | Muhammed Taha Kaya |
|---|:-:|:-:|:-:|:-:|
| Document structure, §1 test run information and summary | | R | | |
| Contributors list and Table of Contents | | | | |
| AT-01 run, results and analysis | | | | |
| AT-02 run, results and analysis | | | | |
| AT-03 run, results and analysis | | R | | |
| AT-04 run, results and analysis | | | | |
| 4 Logs and Outputs (AT-03 and deployment logs) | | R | | |
