# UniHelp — Acceptance Tests and Acceptance Criteria

| | |
|---|---|
| **Course** | BIL 481 Software Engineering — Project Assignment 3 |
| **Project** | UniHelp — Campus Helping Platform |
| **Document** | Acceptance Tests and Acceptance Criteria |
| **Version** | 1.0 (Final) |
| **Due date** | 29-11-2026 |

## Contributors

| Name | Role | GitHub | Sections Written |
|---|---|---|---|
| Furkan Yılmaz | Project Manager, Backend Developer (Authentication, Security, Reporting, Notifications) | `@furylmz` | §§2 (UC1/UC4), 3.1, 3.4, 4.1, 4.4, 5 (AT-01, AT-04) |
| Efe Deniz Kahvecioğlu | QA / Test Lead, DevOps Engineer, Backend Developer (Messaging, Data Lifecycle) | `@efed3n1z` | §§1, 2 (structure & UC3), 3.3, 4.3, 5 (template & AT-03) |
| Enis Talha Öztepe | Software Architect, Backend Developer (Posts, Search, Admin, Database) | `@enisoztepe` | §§2 (UC2), 3.2, 4.2, 5 (AT-02) |
| Muhammed Taha Kaya | Requirements Analyst, UI/UX Designer, Frontend Developer | `@m-tkaya` | §2 (frontend/NFR traceability), Change Record, Contributors, ToC, final review & PDF export |

## Change Record

| Version | Date | Updated Section | Description of Changes | Updated By |
|---|---|---|---|---|
| 0.1 | 29-11-2026 | §§1, 2, 3.3, 4.3, 5 | Initial document structure, pass/fail rules, UC3 criteria, and AT-03 (PR #8; step 15/16 wording refined in PR #11) | Efe Deniz Kahvecioğlu |
| 0.2 | 29-11-2026 | §§2, 3.2, 4.2, 5 | Added UC2 acceptance criteria (AC-2.1–AC-2.9), AT-02 steps, mapping, and Run 2 execution note (PR #9, PR #13) | Enis Talha Öztepe |
| 0.3 | 29-11-2026 | §§2, 3.1, 3.4, 4.1, 4.4, 5 | Added UC1 (AC-1.1–AC-1.8, AT-01) and UC4 (AC-4.1–AC-4.8, AT-04) criteria, tests, traceability, and mappings (PR #15) | Furkan Yılmaz |
| 1.0 | 29-11-2026 | Header, Contributors, §2, §4.2, Task Matrix | Added frontend automated test traceability, fixed §4.2 Steps table heading, added Change Record, finalized Contributors, ToC, Task Matrix, and exported PDF | Muhammed Taha Kaya |

## Table of Contents

1. [Introduction](#1-introduction)
   1. [Purpose and Scope](#11-purpose-and-scope)
   2. [How the Criteria Were Derived](#12-how-the-criteria-were-derived)
   3. [Test Environment and Test Data](#13-test-environment-and-test-data)
   4. [Pass/Fail Rules](#14-passfail-rules)
2. [Traceability](#2-traceability)
3. [Acceptance Criteria](#3-acceptance-criteria)
   1. [UC1 — Register, verify & log in with university e-mail](#31-uc1--register-verify--log-in-with-university-e-mail)
   2. [UC2 — Create and manage a post](#32-uc2--create-and-manage-a-post)
   3. [UC3 — Search the feed and contact the author anonymously](#33-uc3--search-the-feed-and-contact-the-author-anonymously)
   4. [UC4 — Report a post, auto-hide and admin review](#34-uc4--report-a-post-auto-hide-and-admin-review)
4. [Acceptance Tests](#4-acceptance-tests)
   1. [AT-01 — UC1](#41-at-01--uc1)
   2. [AT-02 — UC2](#42-at-02--uc2)
   3. [AT-03 — UC3: Find a lost item and contact its author anonymously](#43-at-03--uc3-find-a-lost-item-and-contact-its-author-anonymously)
   4. [AT-04 — UC4](#44-at-04--uc4)
5. [How Each Test Corresponds to the Acceptance Criteria](#5-how-each-test-corresponds-to-the-acceptance-criteria)
6. [Task Matrix](#task-matrix)

---

## 1. Introduction

### 1.1 Purpose and Scope

This document defines **when each of the four demo scenarios is accepted** and **how this is tested**. It covers exactly the four use cases selected in PA-2 (Design Document §3.1) and their requirements:

| Use case | Functional requirements | Owner |
|---|---|---|
| UC1 — Register, verify & log in with university e-mail | FR-01 – FR-05 | Furkan |
| UC2 — Create and manage a post | FR-09 – FR-13 | Enis |
| UC3 — Search the feed and contact the author anonymously | FR-14 – FR-17, FR-19, FR-20 | Efe |
| UC4 — Report a post, auto-hide and admin review | FR-25 – FR-28 | Furkan |

Each scenario has a set of **acceptance criteria** (§3) and **one acceptance test** (§4) that checks all of them. The results are reported in the Test Results Report.

### 1.2 How the Criteria Were Derived

- Every criterion comes from a requirement in the Requirements Document (FR/NFR) and the use case design in the Design Document (§§3.2–3.5). No new features are added.
- Each criterion is **measurable**: it states an observable value (HTTP status, displayed text, count, time) that decides pass or fail.
- The relevant non-functional requirements of each scenario (e.g. NFR-02 encryption, NFR-04 privacy) are included where they can be observed during the scenario.
- The QA Plan test cases (TC-01 – TC-06) check single rules; the acceptance tests check the **whole scenario from the user's point of view** and reuse those test cases as steps where they fit.

Criterion IDs have the form `AC-<use case>.<number>` (e.g. `AC-3.4`).

### 1.3 Test Environment and Test Data

| Item | Value |
|---|---|
| System under test | Full stack deployed with Docker Compose from `main` as described in the Deployment Plan (frontend `http://localhost:8081`, backend `http://localhost:8080/api`, PostgreSQL 16) |
| Browser | Latest Chrome (desktop window 1280 × 800) |
| API and database tools | Browser developer tools (Network tab), Postman / `curl`, `docker compose exec db psql` |
| Accounts | Test accounts with `@etu.edu.tr` addresses only, created through the registration flow (UC1) before the tests; no real student data |
| Database state | Fresh database (`docker compose down -v`, then `./scripts/deploy.sh`) before the acceptance test run |

Common test accounts (used by several tests):

| Account | E-mail | Password | Role | Display alias (assigned by the system) |
|---|---|---|---|---|
| A | `at.author@etu.edu.tr` | `Author2026` | Student | recorded at registration (example: `BlueOwl482`) |
| B | `at.seeker@etu.edu.tr` | `Seeker2026` | Student | recorded at registration (example: `GreenFox107`) |
| C | `at.other@etu.edu.tr` | `Other2026x` | Student | recorded at registration |
| ADM | `at.admin@etu.edu.tr` | created by the system owner | Administrator | — |

### 1.4 Pass/Fail Rules

- A **step** passes when its observed result equals the expected result.
- An **acceptance test passes** only when every step passes, which means every criterion of its scenario is met.
- When a step fails, the tester records the observed result, a screenshot or log, and continues with the independent steps; the test result is **Fail** and the failure is analysed in the Test Results Report.
- A step that cannot be executed because a required function is missing is recorded as **Blocked**, and the test result is **Fail**.

---

## 2. Traceability

Requirements → design → implementation → acceptance criteria → acceptance test → automated tests.

| Use case | Requirements | Design (Design Document) | Implementation | Acceptance criteria | Acceptance test | Automated tests |
|---|---|---|---|---|---|---|
| UC1 | FR-01 – FR-05; NFR-02, NFR-03, NFR-04 | §3.2, §2.2.1, §2.3.1, §4.1.3 | `com.unihelp.auth` (`AuthServiceImpl`, `AuthController`, `security.SecurityConfig`), `com.unihelp.notification` (verification e-mail); frontend `RegisterPage`, `LoginPage`, `AuthContext` | AC-1.1 – AC-1.8 | AT-01 | `AuthServiceImplTest` (TC-01, TC-02), `AuthFlowIntegrationTest`, `CsrfBootstrapIntegrationTest`, `AuthDtoPrivacyTest`, `NotificationServiceImplTest`; frontend `UniHelpFlows.test.jsx` (#4–#8, #21) |
| UC2 | FR-09 – FR-13 | §3.3, §2.3.2 | `com.unihelp.post`, frontend `PostFormPage`, `PostDetailPage` | AC-2.1–AC-2.9 | AT-02 | `PostAcceptanceIntegrationTest`, `PostSessionHttpIntegrationTest`, `PostPersistenceTest`, `PostDemoReadinessTest`; frontend `UniHelpFlows.test.jsx` (#11–#13, #22–#24) |
| UC3 | FR-14 – FR-17, FR-19, FR-20; NFR-02, NFR-04 | §3.4, §2.3.2, §2.3.3 | `com.unihelp.post` (feed, search, detail), `com.unihelp.message`; frontend `FeedPage`, `PostDetailPage`, `ConversationPage` | AC-3.1 – AC-3.10 | AT-03 | `MessageServiceImplTest`, `MessagingPrivacyIntegrationTest` (TC-04), `AesGcmMessageEncryptorTest`, `MessageApiErrorFormatTest`, `MessageDtoPrivacyTest`; TC-06 (search); frontend `UniHelpFlows.test.jsx` (#9–#10, #17, #25–#27) |
| UC4 | FR-25 – FR-28; NFR-03, NFR-04 | §3.5, §2.2.4, §2.3.4 | `com.unihelp.report` (`ReportServiceImpl`), `com.unihelp.post.PostModeration`, `com.unihelp.admin` (Enis), `AuthService.setSuspended`; frontend `ReportDialog`, `AdminReportsPage` | AC-4.1 – AC-4.8 | AT-04 | `ReportServiceIntegrationTest` (TC-05), `PostAcceptanceIntegrationTest` (admin restore/remove/suspension), `AuthServiceImplTest.suspensionBlocksLoginAndEndsSessions`, `AuthFlowIntegrationTest.suspensionEndsOpenSessions`, `AuthDtoPrivacyTest`; frontend `UniHelpFlows.test.jsx` (#14–#16, #18–#19) |

*Cross-cutting frontend & NFR checks:* `frontend/src/test/UniHelpFlows.test.jsx` (27 Vitest + React Testing Library tests running in CI) additionally verifies Turkish/English switching (`NFR-12`, #1), theme persistence (#2), guest privacy (#3), public KVKK legal routes (#20), XSS plain-text escaping (`FR-13`, `NFR-03`, #24), and the `FR-21` unread-counter refresh fix (#27); responsive layout (`NFR-06`) and WCAG 2.1 AA accessibility (`NFR-07`) are checked separately via Chrome Lighthouse and viewport audits (Test Results Report §2.5).

---

## 3. Acceptance Criteria

### 3.1 UC1 — Register, verify & log in with university e-mail

UC1 is accepted when **all** of the following hold:

| ID | Requirement | Acceptance criterion (measurable) |
|---|---|---|
| AC-1.1 | FR-01 | Registration with an e-mail whose domain is not exactly on the allowed list (e.g. `ali@gmail.com`, `a@etu.edu.tr.example.com`, `a@mail.etu.edu.tr`) returns **`400`** with the detail **"A verified university e-mail address is required"** (TR UI: "Doğrulanmış bir üniversite e-posta adresi (@etu.edu.tr) gereklidir."), and **no account is created**: a login with that address returns `401`. |
| AC-1.2 | FR-02 | A password with fewer than 8 characters, without an uppercase letter or without a digit returns **`400`**. A second registration with an already registered address (in any upper/lower case) returns **`409`** "E-mail address is already registered". |
| AC-1.3 | FR-03 | A valid registration returns **`201`** "Verification e-mail sent. Please check your inbox."; the account is **PENDING**: login with the correct password returns **`403`** "Please verify your e-mail address first". |
| AC-1.4 | FR-03 | The link in the verification e-mail activates the account (**`200`** "E-mail verified. You can now log in."). The same link a second time, an unknown link or an empty token returns **`400`**; a link older than **24 hours** returns **`410`**. |
| AC-1.5 | FR-04, NFR-04 | Every account gets a display alias of the form *adjective + animal + number* (regex `^[A-Z][a-z]+[A-Z][a-z]+\d{3,4}$`); two accounts never share an alias; the alias contains no part of the e-mail address. After login the UI shows the alias, not the e-mail. |
| AC-1.6 | FR-05, NFR-03 | Login with correct data returns **`200`** with the caller's own profile (`email`, `displayAlias`, `role`, `status` = ACTIVE) and a `SESSION` cookie with **`HttpOnly`** and **`SameSite=Lax`**; `GET /api/auth/me` with this cookie returns `200` and the same alias. |
| AC-1.7 | FR-05 | Wrong passwords 1–4 return **`401`** "Invalid e-mail or password" (the same text as for an unknown e-mail); the **5th** consecutive wrong password returns **`423`** "Account locked. Try again in 15 minutes." (TR: "Hesabınız geçici olarak kilitlendi…"); during the lock even the **correct** password returns `423`; after **15 minutes** the correct password works again. |
| AC-1.8 | FR-05, NFR-03 | Without a session every protected endpoint (e.g. `/api/auth/me`, `/api/posts`) returns **`401`**; a state-changing request without the `X-XSRF-TOKEN` header returns **`403`**; logout returns **`204`** and afterwards the old session cookie gets `401`. |

The 24-hour expiry (AC-1.4) and the end of the 15-minute lock (AC-1.7) cannot be waited for in a demo run; they are checked with a controllable clock in `AuthServiceImplTest` (§5).

### 3.2 UC2 — Create and manage a post

UC2 requires every criterion below. These are acceptance targets; automated API evidence and full-demo status are distinguished in the Test Results Report.

| ID | Requirement | Measurable acceptance criterion |
|---|---|---|
| AC-2.1 | FR-09 | A verified active student creates a post with a valid category/subtype pair; HTTP 201, one persisted ACTIVE post attributed to the authenticated account. LOST_FOUND permits LOST/FOUND; STUDENT_COOPERATION permits BOOK/ROOMMATE/OTHER. |
| AC-2.2 | FR-09 | Title 5–100 characters, description ≤2,000, optional location; title 4/101 and description 2,001 or invalid category/subtype return 400 with no new row. Title 5/100 and description 2,000 are accepted. Encoded stored values must also fit the column limits. |
| AC-2.3 | FR-10 | At most one actual JPEG/PNG, ≤5,000,000 input bytes, is accepted and retrievable from authenticated detail. Duplicate image parts, forged files, incorrect MIME/type and unsupported types return 400; >5,000,000 bytes returns 413, without creating a post/image. |
| AC-2.4 | FR-11 | The author edits and deletes their post: PUT 200 and DELETE 204. Updating without an image retains it; replacement leaves exactly one image row and removes the old file after commit. Deletion removes image, conversations/messages and reports. |
| AC-2.5 | FR-11 | Another student receives 403 for PUT and DELETE (also resolve); title, author, status, timestamps, image reference/file and dependent rows remain unchanged. |
| AC-2.6 | FR-12 | Author resolve returns 200 and RESOLVED; repeated resolve is idempotent. The post disappears from default ACTIVE feed; UI shows a Resolved badge and no send option. Messaging must reject new messages with 409 (verified end-to-end in UC3 / AT-03). |
| AC-2.7 | FR-13, NFR-03 | Title, description and location are HTML-encoded before persistence; script/image-event payloads are stored as text, never executable markup. The SPA renders text without HTML interpretation; browser execution checks must confirm no script runs. |
| AC-2.8 | FR-04, FR-20, NFR-04 | Post card/detail API responses expose only authorAlias for the author: no authorId, e-mail or User object. Hidden/archived posts are not exposed to another student's detail request (404). |
| AC-2.9 | FR-11, NFR-03 | Guests receive 401; forged identity headers do not authenticate; inactive/suspended accounts receive 403. Identity comes only from the trusted principal established by UC1, not from form data. |

Supporting UC3 checks cover literal case-insensitive title/description search, all filters, inclusive timestamps, newest-first ordering and fixed 20-row pages. These do not replace the k6 latency test (NFR-05/11).

### 3.3 UC3 — Search the feed and contact the author anonymously

UC3 is accepted when **all** of the following hold:

| ID | Requirement | Acceptance criterion (measurable) |
|---|---|---|
| AC-3.1 | FR-14 | The feed shows only **Active** posts, **newest first**, **20 per page**; every card shows title, description snippet, category badge, timestamp and the author's **display alias**. |
| AC-3.2 | FR-15 | A keyword search is **case-insensitive** and matches a **substring of the title or description** (e.g. `UMBRELLA` finds "Lost blue umbrella"); results are newest first; a keyword with no match shows exactly **"No posts found"**. |
| AC-3.3 | FR-16 | Filters for category, sub-type, date range and status can be **combined with a keyword**; every shown post satisfies **all** selected filters and no matching post is missing. |
| AC-3.4 | FR-17 | The post detail page shows the full description, the image (if any), the location text and a **"Send message"** button (for posts of other users). |
| AC-3.5 | FR-19 | Sending a first message from the detail page creates **one** private conversation (`201 Created`); it appears in the conversation list of **both** participants; a second "first message" to the same post reuses the **same** conversation. |
| AC-3.6 | FR-19 | Both participants can exchange messages of **1 – 1,000 characters**; each sent message appears in the other participant's thread; an empty message or a message of **1,001** characters is rejected (`400`). |
| AC-3.7 | FR-19 | A third student who is not a participant gets **`403 Forbidden`** when reading or sending messages in the conversation, and the conversation is **not** in their list. |
| AC-3.8 | FR-20, NFR-04 | In all conversation and message pages and API responses, the other user is shown **only by display alias**; **0** occurrences of an e-mail address (regex `[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}`) and **no** JSON key containing `email`. |
| AC-3.9 | FR-12 (alternative flow 3a) | On a **Resolved** post the message field and the "Send message" button are **disabled** (Design Document §3.4.1, flow 3a), and the API rejects new messages with **`409`** and the message **"This post is Resolved and no longer accepts new messages."** (shown translated in the Turkish UI). |
| AC-3.10 | NFR-02 | The `messages` table contains **no plain text** of the sent messages: `content_ciphertext` does not contain any word of the test messages, and every row has its own IV. |

The response time of the feed and search (NFR-05) is measured by the performance test in QA Plan §2.1 (Enis) and is not repeated here.

### 3.4 UC4 — Report a post, auto-hide and admin review

UC4 is accepted when **all** of the following hold:

| ID | Requirement | Acceptance criterion (measurable) |
|---|---|---|
| AC-4.1 | FR-25 | A logged-in student reports a visible post with one of the reasons Fraud, Spam, Offensive content, Other and an optional comment (≤ 500 characters): **`201`**. The response contains only `reportId`, `postId`, `reason`, `createdAt` — **no** report count and **no** hidden flag. An unknown reason returns `400`. HTML tags in the comment are not stored. |
| AC-4.2 | FR-25 | The same student reporting the same post again gets **`409`** "You have already reported this post." (TR UI: "Bu ilanı daha önce şikayet ettiniz."); no second report row is stored. |
| AC-4.3 | FR-26 | After **3** unique reports the post is still **ACTIVE** and visible to other students; the **4th** unique report changes it to **HIDDEN** at once. |
| AC-4.4 | FR-26 | A HIDDEN post: another student's detail request returns **`404`**, it is not in feed/search results, and a further report returns **`404`**; its author can still open it (`200`, status HIDDEN). |
| AC-4.5 | FR-26 | The administrator queue (`GET /api/admin/reports`) lists the hidden post **first** with `alert = true`, `status = HIDDEN`, `openReportCount = 4` and the reports (reason, comment, `reporterAlias`); the UI marks it "Otomatik gizlendi (>3 şikayet)". |
| AC-4.6 | FR-27, NFR-03, NFR-04 | Admin endpoints return **`403`** to a student and **`401`** without a session. **0** e-mail addresses appear in any report/admin response (regex as in AC-3.8); reporters and authors appear only by alias. Every admin action appears in the audit log (FR-29). |
| AC-4.7 | FR-27 | **RESTORE** returns `200` with status **ACTIVE**, `openReportCount = 0`, `alert = false`, all reports `reviewed = true`, and the post is visible to students again. **REMOVE** returns **`204`** and the post then returns `404`. |
| AC-4.8 | FR-28 | Suspending a user returns `200` with status **SUSPENDED**; that user's open session ends **immediately** (`/api/auth/me` → `401`) and login returns **`403`** "Your account is suspended"; unsuspending returns ACTIVE and login works again. |

---

## 4. Acceptance Tests

Each test uses the template below.

| Field | Description |
|---|---|
| **ID / Title** | `AT-0x` and the scenario |
| **Use case / criteria** | Use case and the acceptance criteria it checks |
| **Preconditions** | System state and data before the test |
| **Steps** | Numbered user actions and checks; each step names the criteria it checks |
| **Expected result** | Observable result per step |
| **Type** | Manual (UI), API, database or automated |
| **Tester** | Team member who runs the test |

### 4.1 AT-01 — UC1

| Field | Value |
|---|---|
| **ID / Title** | AT-01 — Register with the university e-mail, verify it and log in |
| **Use case / criteria** | UC1 · AC-1.1 – AC-1.8 (FR-01 – FR-05; NFR-02, NFR-03, NFR-04) |
| **Type** | API (`curl` through the SPA origin, so the same `/api` path, cookies and CSRF header as the browser) plus manual UI checks in Chrome; automated tests for the two time-based rules |
| **Tester** | Furkan Yılmaz |

**Preconditions**

1. The system is deployed from `main` on a fresh database (§1.3) with `MAIL_ENABLED=false`, so verification links are read from the backend log (Deployment Plan §3.5.1).
2. No account with the test addresses exists. `etu.edu.tr` is the only allowed domain.

**Steps**

| # | Actor | Action | Expected result | Criteria |
|---|---|---|---|---|
| 1 | Guest | Register `ali@gmail.com`, `a@etu.edu.tr.example.com`, `a@mail.etu.edu.tr` (password `Secret123`), in the UI and via API; then try to log in as `ali@gmail.com`. | Each `400` "A verified university e-mail address is required"; TR text in the UI; login `401` (no account). | AC-1.1 |
| 2 | Guest | Register `at.author@etu.edu.tr` with `short1A`, `alllowercase1`, `NoDigitsHere`. | `400` each; UI checklist shows the missing rule. | AC-1.2 |
| 3 | A | Register `at.author@etu.edu.tr` / `Author2026`; register `AT.Author@etu.edu.tr` again; log in. | `201` "Verification e-mail sent…"; second registration `409`; login `403` "Please verify your e-mail address first". | AC-1.2, AC-1.3 |
| 4 | A | Open an invalid link, then the link from the e-mail (backend log), then the same link again. | `400`; `200` "E-mail verified. You can now log in."; `400`. | AC-1.4 |
| 5 | A | Log in; call `GET /api/auth/me`. | `200` own profile, status ACTIVE, `Set-Cookie: SESSION=…; HttpOnly; SameSite=Lax`; `/me` `200` with the same alias. | AC-1.5, AC-1.6 |
| 6 | B | Register, verify and log in as `at.seeker@etu.edu.tr` / `Seeker2026`; open the feed in the UI. | Alias of B differs from A's, matches the alias pattern, contains no part of the e-mail; the header shows only the alias. | AC-1.5 |
| 7 | C | Register and verify `at.other@etu.edu.tr`; log in 5 times with `Wrong2026x`, then once with the correct `Other2026x` (API and UI). | Attempts 1–4 `401` "Invalid e-mail or password"; 5th `423` "Account locked. Try again in 15 minutes."; correct password `423`; UI shows the TR lock text. | AC-1.7 |
| 8 | Guest / A | Call `/api/auth/me` and `/api/posts` without a session; as A send logout without the CSRF header, then with it; call `/me` with the old cookie. | `401`, `401`; logout `403` then `204`; `/me` `401`. | AC-1.8 |
| 9 | Tester | Run `AuthServiceImplTest` (CI, `mvn -B verify`). | `verificationLinkExpiresAfter24Hours` (`410` at +24 h) and `fifthConsecutiveFailureLocksAccountFor15Minutes` (locked at +14 min, unlocked at +15 min) pass. | AC-1.4, AC-1.7 |

### 4.2 AT-02 — UC2

| Field | Value |
|---|---|
| **ID / Title** | AT-02 — Create and manage a lost-item post |
| **Use case / criteria** | UC2, AC-2.1–AC-2.9 (FR-09–FR-13; relevant privacy/access controls) |
| **Preconditions** | Full demo deployed from the integrated build; A and B registered/verified/logged in through UC1; separate sessions and valid CSRF tokens; empty test database and private image storage. Prepare a valid PNG, JPEG, exact 5 MB PNG, 5 MB + 1 byte file, forged PNG and GIF. |
| **Type / Tester** | Browser end-to-end plus API/database/file assertions; Enis Talha Öztepe. Automated support uses MockMvc, real post service, H2 and real filesystem; auth principal/alias fixtures are explicitly substituted there. |

**Steps**

| Step | Action | Expected result | Criteria |
|---|---|---|---|
| 1 | As A, create LOST_FOUND/LOST, title `Lost blue umbrella`, description `Left near the library entrance.`, location `Library`, optional PNG. | 201, ACTIVE row, correct fields and author alias. | AC-2.1, AC-2.3, AC-2.8 |
| 2 | Test title 4/101 and 5/100, description 2,000/2,001, and LOST_FOUND/BOOK. | Valid boundaries accepted; invalid requests 400, row count unchanged. | AC-2.2 |
| 3 | Try a JPEG, forged PNG, GIF, MIME mismatch, exact 5 MB PNG and >5 MB; send two image parts in one request. | Valid JPEG/PNG ≤5 MB accepted; others 400/413; no row/file leak. | AC-2.3 |
| 4 | Open post detail as B; inspect JSON and image response. | Full description/location, correct image, author alias, no author account/contact fields. | AC-2.3, AC-2.8 |
| 5 | Snapshot rows and image bytes; as B attempt PUT with changed title/new image, DELETE and resolve. | Each returns 403; all original data/files unchanged. | AC-2.5 |
| 6 | As A, update text without an image, then replace image with JPEG. | 200; first update retains image; replacement has one image row and deletes old file after commit. | AC-2.4 |
| 7 | Submit script/event payloads in all text fields; inspect stored rows and open detail in browser. | Encoded at rest; no executable markup or script execution. | AC-2.7 |
| 8 | As A, resolve; repeat resolve. | 200, RESOLVED; repeated request returns same state. | AC-2.6 |
| 9 | Open default feed and Resolved detail as B; attempt a new conversation/message. | Not in default feed; Resolved badge and no send option; messaging API 409. | AC-2.6 |
| 10 | Set a separate fixture post HIDDEN then ARCHIVED and request its detail as B/A. | B gets 404; A can read own detail; neither state leaks into public feed/search. | AC-2.8 |
| 11 | As guest, call posts with/without a forged X-User-Id header; use a suspended fixture principal. | 401 for guest/header; 403 for inactive/suspended account. | AC-2.9 |
| 12 | As A delete a post with one image, report and conversation/message fixtures. | 204; post and related data/files gone. | AC-2.4 |

**Execution record:** see Test Results Report §2.2. Run 2 adds real HTTP registration/verification/login, cookie sessions, CSRF and owner/other-student post operations through `PostSessionHttpIntegrationTest`; all 76 backend tests pass. The full deployed PostgreSQL/browser run remains pending. The following fixture limitation describes the original module tests. The automated test uses trusted servlet-principal fixtures and mocked AuthService alias lookups, not real login/session issuance. Steps needing UC1, a browser or integrated messaging cannot be accepted solely on that evidence.

### 4.3 AT-03 — UC3: Find a lost item and contact its author anonymously

| Field | Value |
|---|---|
| **Use case / criteria** | UC3 · AC-3.1 – AC-3.10 (FR-14 – FR-17, FR-19, FR-20, FR-12; NFR-02, NFR-04) |
| **Type** | End-to-end through the UI, with API checks (browser Network tab / `curl`) and one database check; can be executed manually or with the script `docs/test-results/scripts/at03-run.js` |
| **Tester** | Efe Deniz Kahvecioğlu |

**Preconditions**

1. The system is deployed from `main` on a fresh database (§1.3).
2. Accounts A, B and C are registered, verified and can log in (UC1); their aliases are noted.
3. Account A has created these posts (UC2), in this order:
   - P1 "Software Engineering textbook" — Student Cooperation / Book, Active
   - P2 "Lost blue umbrella" — Lost & Found / Lost, description "Left near the library entrance", location "Library", Active
   - P3 "Found student card" — Lost & Found / Found, then marked **Resolved**
4. 21 additional Active posts by C exist, created **before** P1–P3, so that the feed has more than one page and P1, P2 are on page 1.

**Steps**

| # | Actor | Action | Expected result | Criteria |
|---|---|---|---|---|
| 1 | B | Log in and open the feed. | Only Active posts; newest first (P2 before P1); 20 cards on page 1, the rest on page 2; each card shows title, snippet, category badge, timestamp and A's alias. P3 is not shown. | AC-3.1 |
| 2 | B | Search `UMBRELLA`. | P2 is shown. | AC-3.2 |
| 3 | B | Search `library` (word only in P2's description). | P2 is shown. | AC-3.2 |
| 4 | B | Search `zzqx-no-match`. | Text **"No posts found"** (TR: "İlan bulunamadı"). | AC-3.2 |
| 5 | B | Search `lost` with filters category = Lost & Found, sub-type = Lost, status = Active, date range = today. | Only P2 is shown; P1 (other category) is not shown. Then change only the status filter to Resolved: the list is empty, because the only Resolved post (P3) has sub-type Found. | AC-3.3 |
| 6 | B | Open P2. | Full description, location "Library", image area, A's alias (no e-mail), button **Send message**. | AC-3.4, AC-3.8 |
| 7 | B | Send first message "Hi, I think I found your umbrella." | `POST /api/posts/{P2}/conversations` → `201`; B is taken to the conversation; the message is shown as sent by B. | AC-3.5 |
| 8 | B | Go back to P2 and send another first message "Are you still looking for it?" | `201` with the **same** conversation id as step 7; B's conversation list has **one** entry for P2. | AC-3.5 |
| 9 | A | Log in, open Conversations. | One conversation for "Lost blue umbrella" with B's alias; open it: both of B's messages in order. | AC-3.5, AC-3.6 |
| 10 | A | Reply "Thank you! I can come to the library at 14:00." | `POST /api/conversations/{id}/messages` → `201`; message appears in A's thread. | AC-3.6 |
| 11 | B | Open the conversation. | A's reply is shown with A's alias. | AC-3.6 |
| 12 | B | Try to send an empty message, then a 1,001-character message (paste `a` × 1,001), via UI and via API. | UI does not allow sending; API returns `400` for both; nothing is added to the thread. Send exactly 1,000 characters: `201`. | AC-3.6 |
| 13 | C | Log in; open Conversations; call `GET /api/conversations/{id}/messages` and `POST /api/conversations/{id}/messages` for the A–B conversation. | C's list does not contain it; both calls return `403`. | AC-3.7 |
| 14 | B | In the Network tab, save the JSON responses of steps 7, 9, 10, 11 (`/api/conversations`, `/api/conversations/{id}/messages`) and search them and the pages for the e-mail regex and for `email`. | 0 matches; only aliases (`counterpartAlias`, `senderAlias`). | AC-3.8 |
| 15 | B | Open P3 (Resolved). Then call `POST /api/posts/{P3}/conversations` with `{"content":"hello"}`. | Message field and "Send message" button disabled, Resolved badge; API `409` with detail "This post is Resolved and no longer accepts new messages."; UI shows the Turkish text "Bu ilan çözüldü olarak işaretlendiği için artık yeni mesaj kabul etmiyor." when in TR. | AC-3.9 |
| 16 | Tester | `docker compose exec db psql -U unihelp -d unihelp -c "select id, content_ciphertext, content_iv from messages"` and search the output for `umbrella`, `library`, `Thank`. | One row per stored message (4: steps 7, 8, 10 and the 1,000-character message of step 12); 0 matches of the words; all `content_iv` values differ. | AC-3.10 |

**Automated support.** The rules behind steps 7–16 are also covered by automated tests that run in CI on every pull request: `MessageServiceImplTest` (AC-3.5 – AC-3.7, AC-3.9), `MessagingPrivacyIntegrationTest` (TC-04: AC-3.8, AC-3.10 with the real database and encryptor), `AesGcmMessageEncryptorTest` (AC-3.10), `MessageApiErrorFormatTest` (error format of AC-3.6/AC-3.9), and QA Plan TC-06 for search (AC-3.2).

### 4.4 AT-04 — UC4

| Field | Value |
|---|---|
| **ID / Title** | AT-04 — Report a fraudulent post, automatic hiding and administrator review |
| **Use case / criteria** | UC4 · AC-4.1 – AC-4.8 (FR-25 – FR-28; NFR-03, NFR-04; FR-29 audit log as supporting check) |
| **Type** | API (`curl` through the SPA origin) plus manual UI checks of `ReportDialog` and `AdminReportsPage` |
| **Tester** | Furkan Yılmaz |

**Preconditions**

1. AT-01 has been run on the same deployment: A and B are verified and logged in (C stays locked, so it is not used here).
2. Four more students D, E, F, G (`at.reporter3…6@etu.edu.tr` / `Reporter2026`) are registered, verified and logged in.
3. The administrator ADM exists (created from `ADMIN_EMAIL`/`ADMIN_PASSWORD`, Deployment Plan §3.5.1).
4. A has created post P "Found AirPods case" and post P2 "Found calculator" (UC2).

**Steps**

| # | Actor | Action | Expected result | Criteria |
|---|---|---|---|---|
| 1 | B | Report P with reason Fraud and comment `Asks for a deposit <b>before</b> returning the item.`; then send an invalid reason. | `201` with only `reportId`, `postId`, `reason`, `createdAt`; invalid reason `400`. | AC-4.1 |
| 2 | B | Report P again (API, and in the UI through "İlanı Şikayet Et"). | `409` "You have already reported this post."; UI shows "Bu ilanı daha önce şikayet ettiniz." | AC-4.2 |
| 3 | G, D | Report P (2nd and 3rd unique reports); B opens P. | `201`, `201`; P is `200` with status ACTIVE. | AC-4.3 |
| 4 | E, B, A, F | E reports P (4th); B opens P and searches `AirPods`; A opens P; F reports P. | E `201`; B `404` and 0 search results; A `200` (HIDDEN); F `404`. | AC-4.3, AC-4.4 |
| 5 | B | Call `GET /api/admin/reports`. | `403`. | AC-4.6 |
| 6 | ADM | Log in; open the moderation queue (API and UI). | P first, `status` HIDDEN, `alert` true, `openReportCount` 4, four reports with aliases; the stored comment has no HTML tags; UI badge "Otomatik gizlendi (>3 şikayet)". | AC-4.1, AC-4.5 |
| 7 | ADM, B | RESTORE P; B opens P; ADM reloads the queue. | `200` ACTIVE, `openReportCount` 0, `alert` false, all reports reviewed; B `200`. | AC-4.7 |
| 8 | D, ADM, B | D reports P2; ADM REMOVEs P2; B opens P2. | `201`; `204`; `404`. | AC-4.7 |
| 9 | ADM, A | ADM suspends A (author id from the queue) while A is logged in; A calls `/me` and logs in; ADM unsuspends A; A logs in. | `200` SUSPENDED; A `/me` `401`; login `403` "Your account is suspended"; `200` ACTIVE; login `200`. | AC-4.8 |
| 10 | ADM, Tester | Read the audit log; search all AT-04 responses (except A's own login profile) for the e-mail regex. | Audit entries RESTORE, REMOVE, SUSPEND, UNSUSPEND with the admin id; **0** e-mail addresses. | AC-4.6 |

---

## 5. How Each Test Corresponds to the Acceptance Criteria

### AT-01 (UC1)

| Criterion | Checked in steps | Why these steps prove the criterion |
|---|---|---|
| AC-1.1 | 1 | Three rejected domains cover the plain case and the two look-alike cases that a suffix check would wrongly accept; the follow-up login shows that no account was stored. |
| AC-1.2 | 2, 3 | One request per broken password rule, and a duplicate with different letter case (the e-mail is normalized before the check). |
| AC-1.3 | 3 | The PENDING state is observed from outside: correct password, but `403` with the verification message. |
| AC-1.4 | 4, 9 | Valid, reused and unknown links are tried on the running system; the 24-hour limit is checked with a controllable clock, because a real day cannot pass in the test run. |
| AC-1.5 | 5, 6 | Two aliases are compared with each other, with the pattern and with the e-mail addresses; the UI header is inspected. |
| AC-1.6 | 5 | The `Set-Cookie` header attributes and the `/me` call with that cookie prove that a server-side session was created. |
| AC-1.7 | 7, 9 | The exact boundary (4th `401`, 5th `423`) and the correct-password case during the lock are tested live; the 15-minute end of the lock with the clock. |
| AC-1.8 | 8 | Calls without a session and without the CSRF header, and the old cookie after logout, show that access depends only on the server-side session. |

### AT-02 (UC2)

| Criterion | Steps | Evidence / limit |
|---|---|---|
| AC-2.1 | 1 | Real controller → service → persistence creates ACTIVE post with principal-derived author. |
| AC-2.2 | 2 | Boundary input tests and database row counts; service also validates direct module callers. |
| AC-2.3 | 1, 3, 4 | Actual image bytes decoded/re-encoded, byte limit/duplicate parts checked, authenticated retrieval tested. |
| AC-2.4 | 6, 12 | Row/file state checked after update, replacement and committed deletion. |
| AC-2.5 | 5 | HTTP 403 and unchanged database/image snapshots prove server-side owner enforcement. |
| AC-2.6 | 8, 9 | Post status/idempotence/feed exclusion automated; real browser and messaging 409 require integrated UC1/UC3. |
| AC-2.7 | 7 | Persistence is inspected for encoded text; browser execution still needs the full demo run. |
| AC-2.8 | 4, 10 | Serialized responses and visibility rules checked at the API boundary. |
| AC-2.9 | 11 | Missing/forged/suspended principal cases checked; real session creation/CSRF belong to UC1. |

### AT-03 (UC3)

| Criterion | Checked in steps | Why these steps prove the criterion |
|---|---|---|
| AC-3.1 | 1 | Ordering, page size, card fields and the absence of the Resolved post P3 are observed directly in the feed with more than 20 posts. |
| AC-3.2 | 2, 3, 4 | Upper-case keyword (case-insensitive), a word that appears only in the description (substring of description), and a keyword without result (exact empty-state text). |
| AC-3.3 | 5 | Keyword plus four filters; the result is checked both for wrong inclusions (P1) and for the empty combination. |
| AC-3.4 | 6 | All required detail fields and the "Send message" button are checked on one post. |
| AC-3.5 | 7, 8, 9 | Creation (`201`), reuse of the same conversation, and visibility for both participants. |
| AC-3.6 | 9 – 12 | Messages in both directions, plus the lower (empty) and upper (1,000/1,001) length boundaries. |
| AC-3.7 | 13 | A non-participant tries both reading and writing through the API, which bypasses any UI hiding. |
| AC-3.8 | 6, 14 | Responses of every messaging endpoint and the pages are searched with a regex, so any e-mail address would be found. |
| AC-3.9 | 15 | Both the UI (no button) and the API (`409` and exact text) are checked for a Resolved post. |
| AC-3.10 | 16 | The stored rows are inspected directly in PostgreSQL, which is the only place where encryption at rest can be observed. |

Together the steps cover the main flow of UC3 (Design Document §3.4.1, steps 1–5) and its alternative flows 3a, 4a and 5a.

### AT-04 (UC4)

| Criterion | Checked in steps | Why these steps prove the criterion |
|---|---|---|
| AC-4.1 | 1, 6 | The response fields are compared with the allowed list, and the stored comment is read back in the admin queue. |
| AC-4.2 | 2 | The duplicate is sent both through the API and through the dialog, so both the rule and the translated message are seen. |
| AC-4.3 | 3, 4 | The post is checked after the 3rd report (still visible) and after the 4th (hidden), which is exactly the threshold boundary. |
| AC-4.4 | 4 | Detail, search and a further report by other students, plus the author's own view, cover every way the hidden post could still be reached. |
| AC-4.5 | 6 | The queue is read by the administrator directly after the 4th report, so the alert must come from the stored data. |
| AC-4.6 | 5, 10 | A student calls the admin API directly (bypassing the UI); all responses are searched with a regex; the audit log is read. |
| AC-4.7 | 7, 8 | Both decisions are executed and their effect is checked from a student's point of view, not only in the admin response. |
| AC-4.8 | 9 | The suspended user's existing session is used after the suspension, which proves that sessions are ended at once, not only new logins blocked. |

Together the steps cover the main flow of UC4 (Design Document §3.5, report → threshold → admin review) and the suspension flow (§3.5.3).

---

## Task Matrix

R = Responsible (wrote the section), C = Contributed / reviewed.

| Section / task | Furkan Yılmaz | Efe Deniz Kahvecioğlu | Enis Talha Öztepe | Muhammed Taha Kaya |
|---|:-:|:-:|:-:|:-:|
| Document structure, template and pass/fail rules (§1, §4 template) | | R | | |
| Contributors list, Change Record, Table of Contents & PDF export | | | | R |
| 2 Traceability (structure and UC3 row) | | R | | |
| 2 Traceability (UC1, UC2, UC4 rows & frontend/NFR coverage) | R | | C | C |
| 3.1 / 4.1 / 5 UC1 criteria and AT-01 | R | | | |
| 3.2 / 4.2 / 5 UC2 criteria and AT-02 | | | R | |
| 3.3 / 4.3 / 5 UC3 criteria and AT-03 | | R | | |
| 3.4 / 4.4 / 5 UC4 criteria and AT-04 | R | | | |
