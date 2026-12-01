# UniHelp — Requirements Document

| | |
|---|---|
| **Course** | BIL 481 Software Engineering — Project Assignment 1 (Updated for Final Demo) |
| **Project** | UniHelp — Campus Helping Platform |
| **Document** | Requirements Document |
| **Version** | 1.1 (Updated for Traceability, Constraints, Standards & Future Trends) |
| **Date** | 01-12-2026 *(v1.0 baseline: 01-11-2026, preserved at `docs/UniHelp_Requirements_Document_01-11-2026.pdf`)* |

## Contributors

| Name | Role | GitHub | Sections Written / Maintained |
|---|---|---|---|
| Furkan Yılmaz | Project Manager, Backend Developer (Authentication, Security, Reporting, Notifications) | `@furylmz` | v1.0: §§3.1, 3.5; v1.1: security/auth requirement review |
| Efe Deniz Kahvecioğlu | QA / Test Lead, DevOps Engineer, Backend Developer (Messaging, Data Lifecycle) | `@efed3n1z` | v1.0: elicitation lead, §§1, 2, 4, 5, 6 |
| Enis Talha Öztepe | Software Architect, Backend Developer (Posts, Search, Admin, Database) | `@enisoztepe` | v1.0: §§3.2, 3.3; v1.1: design constraint alignment |
| Muhammed Taha Kaya | Requirements Analyst, UI/UX Designer, Frontend Developer | `@m-tkaya` | v1.0: §§3.4, 3.6, testability review, PDF export; **v1.1 maintainer**: `HL_FR → DT_FR` & `HL_NFR → DT_NFR` hierarchy, Requirement vs. Design Constraints (§5), Standards/Regulations (§6), Future Trends (§7), Appendix A End-to-End Traceability Matrix, Change Record & PDF export |

## Change Record

| Version | Date | Updated Section | Description of Changes | Updated By |
|---|---|---|---|---|
| 1.0 | 01-11-2026 | Initial Document | Initial approved PA-1 Requirements Document (`FR-01`–`FR-31`, `NFR-01`–`NFR-12`, Assumptions/Constraints, Key Feature Traceability, Task Matrix), preserved at `docs/UniHelp_Requirements_Document_01-11-2026.pdf` | Efe Deniz Kahvecioğlu, Furkan Yılmaz, Enis Talha Öztepe, Muhammed Taha Kaya |
| 1.1 | 01-12-2026 | Header, Contributors, §§2–9, Appendix A | Added `HL_FR1`–`HL_FR6 → DT_FR1.1`–`DT_FR6.2` and `HL_NFR1`–`HL_NFR4 → DT_NFR1.1`–`DT_NFR4.2` numbering while preserving all legacy `FR`/`NFR` IDs; separated **Requirement Constraints** from **Design Constraints** (§5); added **Standards & Regulations** (§6) and **Future Trends** (§7); updated Guest role with public KVKK legal pages (§2) and PA-3 implementation/verification status; added full **Appendix A End-to-End Traceability Matrix** (`HL_FR → DT_FR → Design → AC/TC`) | Muhammed Taha Kaya |

## Table of Contents

1. [Introduction](#1-introduction)
   1. [Purpose](#11-purpose)
   2. [Sources](#12-sources)
   3. [Definitions](#13-definitions)
   4. [Priority Levels and Numbering Convention](#14-priority-levels-and-numbering-convention)
2. [User Roles](#2-user-roles)
3. [Functional Requirements (`HL_FR` → `DT_FR`)](#3-functional-requirements-hl_fr--dt_fr)
   1. [High-Level Functional Requirements Overview](#31-high-level-functional-requirements-overview)
   2. [HL_FR1 — Authentication and Account Management (`DT_FR1.1`–`DT_FR1.8`)](#32-hl_fr1--authentication-and-account-management-dt_fr11dt_fr18)
   3. [HL_FR2 — Post Management (`DT_FR2.1`–`DT_FR2.5`)](#33-hl_fr2--post-management-dt_fr21dt_fr25)
   4. [HL_FR3 — Feed, Search and Filtering (`DT_FR3.1`–`DT_FR3.5`)](#34-hl_fr3--feed-search-and-filtering-dt_fr31dt_fr35)
   5. [HL_FR4 — Messaging and Notifications (`DT_FR4.1`–`DT_FR4.6`)](#35-hl_fr4--messaging-and-notifications-dt_fr41dt_fr46)
   6. [HL_FR5 — Reporting and Moderation (`DT_FR5.1`–`DT_FR5.5`)](#36-hl_fr5--reporting-and-moderation-dt_fr51dt_fr55)
   7. [HL_FR6 — Data Lifecycle (`DT_FR6.1`–`DT_FR6.2`)](#37-hl_fr6--data-lifecycle-dt_fr61dt_fr62)
4. [Non-Functional Requirements (`HL_NFR` → `DT_NFR`)](#4-non-functional-requirements-hl_nfr--dt_nfr)
5. [Assumptions and Constraints](#5-assumptions-and-constraints)
   1. [Assumptions](#51-assumptions)
   2. [Requirement Constraints](#52-requirement-constraints)
   3. [Design Constraints](#53-design-constraints)
6. [Applicable Standards, Regulations and References](#6-applicable-standards-regulations-and-references)
7. [Future Trends and Post-Course Evolution](#7-future-trends-and-post-course-evolution)
8. [Traceability Overview](#8-traceability-overview)
9. [Contribution Table and Task Matrix](#9-contribution-table-and-task-matrix)
10. [Appendix A — End-to-End Traceability Matrix](#appendix-a--end-to-end-traceability-matrix)

---

## 1. Introduction

### 1.1 Purpose

This document specifies the high-level and detailed functional and non-functional requirements of **UniHelp**, a campus helping platform for lost-and-found items and student cooperation (book lending, roommate search, and peer assistance) at TOBB ETÜ. It serves as the authoritative baseline for architectural design, implementation, quality assurance, and acceptance verification. Every requirement carries a unique hierarchical identifier and is written in unambiguous, verifiable *"shall"* form following ISO/IEC/IEEE 29148 and NASA's Requirements Writing Checklist.

### 1.2 Sources

Requirements were elicited from the team's Concept Note (personas, systems analyst critique, pseudocode, sample views, data models, and scenarios A–D), refined during Project Assignment 1 team meetings (v1.0), and aligned in v1.1 with the implemented demo scope (UC1–UC4), PA-2 Design/QA artifacts, PA-3 Acceptance Tests, and course completion guidelines.

### 1.3 Definitions

| Term | Meaning |
|---|---|
| **University e-mail** | An e-mail address whose domain matches an entry in the `allowed_domains` allow-list (v1.0/v1.1 default: exact match `etu.edu.tr`; configurable via `ALLOWED_EMAIL_DOMAINS`). |
| **Post** | A listing created by a verified student in one of two categories: *Lost & Found* (`LOST` / `FOUND`) or *Student Cooperation* (`BOOK` / `ROOMMATE` / `OTHER`). |
| **Display alias** | An auto-generated pseudo-anonymous handle (`AdjectiveAnimal###`, e.g., `BlueOwl482`) shown publicly instead of the user's real identity or e-mail address. |
| **Unique report** | A report submitted on a post by a student who has not previously reported that same post (`UNIQUE(post_id, reporter_id)`). |
| **Archived post** | A post removed from the active feed after 30 days of inactivity while remaining visible to its author in "My Posts". |
| **Demo scope (UC1–UC4)** | The four end-to-end scenarios selected in PA-2 and implemented/tested in PA-3: UC1 (Register/Verify/Login), UC2 (Create/Manage Post), UC3 (Search & Anonymous Messaging), and UC4 (Report, Auto-Hide & Admin Review). |

### 1.4 Priority Levels and Numbering Convention

- **MoSCoW Priorities:** **M** = Must have (required for release), **S** = Should have (important, planned), **C** = Could have (if time allows).
- **Hierarchical Numbering (added in v1.1):** Each High-Level Functional Requirement (`HL_FR1`–`HL_FR6`) decomposes into verifiable Detailed Functional Requirements (`DT_FRx.y`), and each High-Level Non-Functional Requirement (`HL_NFR1`–`HL_NFR4`) decomposes into measurable Detailed Non-Functional Requirements (`DT_NFRx.y`).
- **Backward Compatibility:** Every `DT_FRx.y` and `DT_NFRx.y` explicitly preserves its original PA-1 identifier (`FR-01`–`FR-31`, `NFR-01`–`NFR-12`) so all PA-2 Design, QA Plan, Git commit messages, and PA-3 Acceptance/Test references remain unbroken.

---

## 2. User Roles

| Role | Description |
|---|---|
| **Guest** | Unauthenticated visitor. Can access only the landing page (`/`), registration (`/register`), e-mail verification (`/verify`), login (`/login`), password-reset entry points, and public KVKK legal pages (`/privacy`, `/terms`, `/cookies`). Cannot query `/api/posts` or view campus listings (`401`). |
| **Student** | Registered user with a verified university e-mail and `ACTIVE` status. Can browse, search, filter, create/edit/resolve/delete own posts, exchange private alias-only messages, submit reports, and manage notification preferences. |
| **Administrator** | Moderator account provisioned manually by the system owner (`ADMIN_EMAIL` / `ADMIN_PASSWORD` in `.env`; no public self-registration). Holds all Student capabilities plus moderation queue review, post restore/removal, user suspension/unsuspension, and audit-log inspection. |

---

## 3. Functional Requirements (`HL_FR` → `DT_FR`)

### 3.1 High-Level Functional Requirements Overview

| High-Level ID | High-Level Requirement Statement | Detailed IDs | Legacy IDs | Demo Use Case |
|---|---|---|---|---|
| **HL_FR1** | The system shall restrict platform access to verified university students and manage secure account, session, and privacy-preserving identity lifecycles. | `DT_FR1.1` – `DT_FR1.8` | `FR-01` – `FR-08` | UC1 |
| **HL_FR2** | The system shall allow verified students to publish, illustrate, update, resolve, and delete campus posts safely without exposing executable markup. | `DT_FR2.1` – `DT_FR2.5` | `FR-09` – `FR-13` | UC2 |
| **HL_FR3** | The system shall enable verified students to discover, search, filter, and inspect active campus posts and manage their own listing history. | `DT_FR3.1` – `DT_FR3.5` | `FR-14` – `FR-18` | UC3 (feed/search) |
| **HL_FR4** | The system shall provide private, alias-only peer-to-peer messaging and configurable notifications without disclosing personal contact details. | `DT_FR4.1` – `DT_FR4.6` | `FR-19` – `FR-24` | UC3 (messaging) |
| **HL_FR5** | The system shall support community fraud/abuse reporting, threshold-based automatic hiding, administrative moderation, account suspension, and action auditing. | `DT_FR5.1` – `DT_FR5.5` | `FR-25` – `FR-29` | UC4 |
| **HL_FR6** | The system shall automatically archive inactive posts and purge expired records according to defined retention periods. | `DT_FR6.1` – `DT_FR6.2` | `FR-30` – `FR-31` | Post-demo lifecycle |

### 3.2 HL_FR1 — Authentication and Account Management (`DT_FR1.1`–`DT_FR1.8`)

| Detailed ID | Legacy ID | Parent | Requirement Statement | Priority | Status (v1.1) |
|---|---|---|---|---|---|
| `DT_FR1.1` | `FR-01` | `HL_FR1` | The system shall allow a guest to register with a university e-mail address and a password. Registration with an e-mail whose domain is not on the exact allowed-domain list (e.g., `@gmail.com`, `mail.etu.edu.tr`) shall be rejected (`HTTP 400`) with the message *"A verified university e-mail address is required"*, and no user record shall be created. | M | Implemented & Verified (`AT-01`, `TC-01`) |
| `DT_FR1.2` | `FR-02` | `HL_FR1` | The system shall require passwords of at least 8 characters containing at least one uppercase letter and one digit (`HTTP 400` otherwise), and shall reject case-insensitive duplicate e-mail registrations (`HTTP 409`). | M | Implemented & Verified (`AT-01`) |
| `DT_FR1.3` | `FR-03` | `HL_FR1` | After registration, the system shall send a verification link to the e-mail address. The account shall remain `PENDING` (cannot log in, `HTTP 403`) until the link is used; the token shall expire after 24 hours (`HTTP 410`) and reject empty/reused tokens (`HTTP 400`). | M | Implemented & Verified (`AT-01`, `D1` fixed) |
| `DT_FR1.4` | `FR-04` | `HL_FR1` | The system shall assign every new user an automatically generated, unique display alias (e.g., `BlueOwl482`) containing no part of the e-mail address. Only this alias shall be shown to other users. | M | Implemented & Verified (`AT-01`) |
| `DT_FR1.5` | `FR-05` | `HL_FR1` | A verified user shall be able to log in with e-mail and password and log out (`HTTP 204`). After 5 consecutive failed login attempts the account shall be locked for 15 minutes (`HTTP 423`), rejecting even the correct password during the lock window. | M | Implemented & Verified (`AT-01`, `TC-02`) |
| `DT_FR1.6` | `FR-06` | `HL_FR1` | A user shall be able to request a password reset; the system shall e-mail a single-use reset link that expires after 30 minutes. | S | Planned (post-demo release) |
| `DT_FR1.7` | `FR-07` | `HL_FR1` | Sessions shall expire after 60 minutes of inactivity. On an expired session (`HTTP 401`), the frontend shall prompt re-authentication and protect form submissions. | S | Backend 60m timeout & SPA `401` redirect implemented; in-place draft restore planned post-demo |
| `DT_FR1.8` | `FR-08` | `HL_FR1` | A user shall be able to delete their account after confirming their password. The system shall remove the e-mail address, password hash and display alias, reassign posts/reports/messages to an anonymized record, and terminate all sessions. | M | Planned (post-demo release) |

### 3.3 HL_FR2 — Post Management (`DT_FR2.1`–`DT_FR2.5`)

| Detailed ID | Legacy ID | Parent | Requirement Statement | Priority | Status (v1.1) |
|---|---|---|---|---|---|
| `DT_FR2.1` | `FR-09` | `HL_FR2` | A verified student shall be able to create a post (`HTTP 201`) by selecting a valid category/sub-type pair (*Lost & Found*: `LOST`/`FOUND`; *Student Cooperation*: `BOOK`/`ROOMMATE`/`OTHER`), a title (5–100 characters), a description (up to 2,000 characters), and an optional location text. | M | Implemented & Verified (`AT-02` Run 2, RTL #22) |
| `DT_FR2.2` | `FR-10` | `HL_FR2` | A student shall be able to attach at most one valid JPEG or PNG image (≤ 5,000,000 bytes) to a post. Duplicate parts, forged/unsupported formats (`HTTP 400`), or oversized files (`HTTP 413`) shall be rejected with an error message and no orphan storage artifact. | S | Implemented & Verified (`AT-02` automated, RTL #11) |
| `DT_FR2.3` | `FR-11` | `HL_FR2` | The author of a post shall be able to edit (`HTTP 200`) and delete (`HTTP 204`) their own post. Other students shall be denied (`HTTP 403`) with all post rows and image files unchanged. | M | Implemented & Verified (`AT-02` Run 2, `TC-03`, RTL #12/#23) |
| `DT_FR2.4` | `FR-12` | `HL_FR2` | The author shall be able to mark a post as `Resolved` (idempotent `HTTP 200`). Resolved posts shall display a *"Resolved"* badge, disable/reject new messages (`HTTP 409`), and be excluded from the default Active feed. | M | Implemented & Verified (`AT-02` Run 2, `AT-03` step 15, RTL #13/#23) |
| `DT_FR2.5` | `FR-13` | `HL_FR2` | All text input of a post (title, description, location) shall be HTML-encoded/sanitized before storage and rendered strictly as plain text so HTML/JavaScript entered by a user never executes in other users' browsers. | M | Implemented & Verified (Backend encoding + RTL #24; browser check pending in `AT-02` Docker run) |

### 3.4 HL_FR3 — Feed, Search and Filtering (`DT_FR3.1`–`DT_FR3.5`)

| Detailed ID | Legacy ID | Parent | Requirement Statement | Priority | Status (v1.1) |
|---|---|---|---|---|---|
| `DT_FR3.1` | `FR-14` | `HL_FR3` | The system shall display `Active` posts in a feed ordered newest first, 20 posts per page. Each card shall show title, description snippet, category badge, timestamp, and the author's display alias only. | M | Implemented & Verified (`AT-03` step 1) |
| `DT_FR3.2` | `FR-15` | `HL_FR3` | A student shall be able to search posts by a case-insensitive keyword matching a substring of the title or description, ordered newest first; an empty result shall display *"No posts found"* (TR: *"İlan bulunamadı"*). | M | Implemented & Verified (`AT-03` steps 2–4, `TC-06`, RTL #9–#10) |
| `DT_FR3.3` | `FR-16` | `HL_FR3` | A student shall be able to filter the feed by category, sub-type, date range, and status (`Active` / `Resolved`), and combine all filters with a keyword search. | M | Implemented & Verified (`AT-03` step 5, RTL #25) |
| `DT_FR3.4` | `FR-17` | `HL_FR3` | A student shall be able to open a post detail page displaying the full description, private authenticated image (if present), location text, author display alias, and a *"Send message"* action (for posts by other users). | M | Implemented & Verified (`AT-03` step 6, RTL #26) |
| `DT_FR3.5` | `FR-18` | `HL_FR3` | A student shall be able to view a *"My Posts"* page listing all their own posts across statuses (`Active`, `Resolved`, `Hidden`, `Archived`). | S | Planned (post-demo release; author can already open own `Hidden` post via detail) |

### 3.5 HL_FR4 — Messaging and Notifications (`DT_FR4.1`–`DT_FR4.6`)

| Detailed ID | Legacy ID | Parent | Requirement Statement | Priority | Status (v1.1) |
|---|---|---|---|---|---|
| `DT_FR4.1` | `FR-19` | `HL_FR4` | A student shall be able to start a private conversation with a post's author from the detail page (reusing an existing thread for the same post/pair) and exchange messages of 1–1,000 characters (`HTTP 400` if empty or >1,000). Non-participants shall receive `HTTP 403`. | M | Implemented & Verified (`AT-03` steps 7–13, RTL #17/#26) |
| `DT_FR4.2` | `FR-20` | `HL_FR4` | Conversations and messages shall expose only display aliases (`counterpartAlias`, `senderAlias`). Zero e-mail addresses or personal contact fields shall appear in any page or peer API response. | M | Implemented & Verified (`AT-03` step 14, `TC-04`) |
| `DT_FR4.3` | `FR-21` | `HL_FR4` | A student shall see a list of their conversations with an unread-message counter that clears immediately when a conversation thread is opened. | S | Implemented & Verified (`BUG-05` fixed in PR #12, RTL #27) |
| `DT_FR4.4` | `FR-22` | `HL_FR4` | The system shall send an e-mail notification when a user receives a new message (at most one e-mail per conversation every 30 minutes) and when an administrator acts on the user's post or account. | S | New-message notification implemented (`NotificationServiceImplTest`); admin-action hook tracked as post-PA-3 follow-up |
| `DT_FR4.5` | `FR-23` | `HL_FR4` | A user shall be able to toggle e-mail notifications on or off (`PATCH /api/auth/me/notifications`); when disabled, no notification e-mails shall be sent. | S | Backend endpoint & service implemented (`NotificationServiceImplTest`) |
| `DT_FR4.6` | `FR-24` | `HL_FR4` | A student shall be able to block another user so the blocked user cannot send messages to the blocking user. | C | Planned (post-demo release) |

### 3.6 HL_FR5 — Reporting and Moderation (`DT_FR5.1`–`DT_FR5.5`)

| Detailed ID | Legacy ID | Parent | Requirement Statement | Priority | Status (v1.1) |
|---|---|---|---|---|---|
| `DT_FR5.1` | `FR-25` | `HL_FR5` | A student shall be able to report a visible post (`HTTP 201`) with a valid reason (`FRAUD`, `SPAM`, `OFFENSIVE_CONTENT`, `OTHER`) and optional sanitized comment (≤ 500 characters). Duplicate reports by the same student shall return `HTTP 409` *"You have already reported this post."* | M | Implemented & Verified (`AT-04` steps 1–2, `TC-05`, RTL #14–#15) |
| `DT_FR5.2` | `FR-26` | `HL_FR5` | Upon receiving more than 3 unique reports (i.e., on the 4th unique report), the system shall atomically set the post status to `Hidden`, remove it from feed and search results (`HTTP 404` to non-authors), and flag an alert in the administrator queue. | M | Implemented & Verified (`AT-04` steps 3–6, `TC-05`) |
| `DT_FR5.3` | `FR-27` | `HL_FR5` | An administrator (`ROLE_ADMIN`; `403` for students) shall be able to inspect reported and hidden posts with reporter aliases and either `Restore` a post (`Active`, reports marked reviewed) or `Remove` it permanently (`HTTP 204`). | M | Implemented & Verified (`AT-04` steps 5–8, RTL #16) |
| `DT_FR5.4` | `FR-28` | `HL_FR5` | An administrator shall be able to suspend and unsuspend a user account. Suspension shall revoke all active sessions immediately (`/api/auth/me` → `401`) and block login with `HTTP 403` *"Your account is suspended"*. | M | Implemented & Verified (`AT-04` step 9) |
| `DT_FR5.5` | `FR-29` | `HL_FR5` | The system shall record every administrator moderation action (`RESTORE`, `REMOVE`, `SUSPEND`, `UNSUSPEND` with actor ID, target, and timestamp) in an audit log viewable by administrators. | C | Implemented & Verified (`AT-04` step 10, RTL #16) |

### 3.7 HL_FR6 — Data Lifecycle (`DT_FR6.1`–`DT_FR6.2`)

| Detailed ID | Legacy ID | Parent | Requirement Statement | Priority | Status (v1.1) |
|---|---|---|---|---|---|
| `DT_FR6.1` | `FR-30` | `HL_FR6` | A scheduled job running at least once daily shall archive posts with no update or new message for 30 days, removing them from the public feed while keeping them visible to their author in *"My Posts"*. | M | Planned (post-demo release; `ARCHIVED` visibility already enforced in `PostServiceImpl`) |
| `DT_FR6.2` | `FR-31` | `HL_FR6` | A scheduled job shall permanently delete archived posts, their stored image files, and related messages 6 months after archiving. | S | Planned (post-demo release) |

---

## 4. Non-Functional Requirements (`HL_NFR` → `DT_NFR`)

Each High-Level Quality Factor (`HL_NFR1`–`HL_NFR4`) maps to measurable Detailed Non-Functional Requirements (`DT_NFRx.y`), preserving legacy `NFR-01`–`NFR-12` IDs and specifying the metric/target, verification method, and governing standard.

| Detailed ID | Legacy ID | High-Level Quality Factor | Requirement Statement | Metric / Target Value | Verification Method | Standard |
|---|---|---|---|---|---|---|
| `DT_NFR1.1` | `NFR-01` | `HL_NFR1` Security & Privacy | All client–server communication in production shall use HTTPS (TLS 1.2+); HTTP requests shall redirect to HTTPS (`Secure` session cookie via `X-Forwarded-Proto`). | TLS ≥ 1.2; 100% HTTP → HTTPS redirect in production | Configuration audit & browser/TLS check *(demo runs on `localhost` HTTP; TLS config documented in Deployment Plan §3.6)* | RFC 8446 / OWASP ASVS |
| `DT_NFR1.2` | `NFR-02` | `HL_NFR1` Security & Privacy | Passwords shall be stored only as salted BCrypt hashes (work factor 12); message contents shall be encrypted at rest with AES-256-GCM using a unique IV per row and an out-of-repo key. | BCrypt `$2a$12$…`; 0 plaintext words in `messages.content_ciphertext`; 100% distinct IVs | PostgreSQL inspection (`AT-01`, `AT-03` step 16) + `AesGcmMessageEncryptorTest` | NIST SP 800-38D / OWASP |
| `DT_NFR1.3` | `NFR-03` | `HL_NFR1` Security & Privacy | The application shall defend against relevant OWASP Top 10 risks (XSS, SQL injection, CSRF, broken authentication/access control). | 0 High-risk OWASP ZAP alerts (`S1 = 0`); 0 open critical/high security bugs (`S2 = 0`) | OWASP ZAP baseline scan + automated security & access-control tests (`TC-01–TC-05`) | OWASP Top 10 (2021) |
| `DT_NFR1.4` | `NFR-04` | `HL_NFR1` Security & Privacy | The system shall store only minimal personal data (university e-mail, password hash, display alias) and never return e-mail addresses in any peer/public API response. | 0 e-mail regex matches & 0 `email` JSON keys in peer/admin responses | `AuthDtoPrivacyTest`, `MessageDtoPrivacyTest`, `TC-04`, `AT-03` step 14, `AT-04` step 10 | KVKK (Law No. 6698) |
| `DT_NFR2.1` | `NFR-05` | `HL_NFR2` Performance & Scalability | Feed and keyword/filtered search responses shall complete under 2 seconds for 95% of requests under 50 concurrent verified users. | `p(95) < 2,000 ms`, error rate `0%` at 50 concurrent VUs | `k6` load test (`QA Plan §2.1`) | ISO/IEC 25010 |
| `DT_NFR2.2` | `NFR-11` | `HL_NFR2` Performance & Scalability | The system shall sustain ≥ 5,000 registered users and ≥ 20,000 posts without breaching `NFR-05` latency bounds. | 5,000 users & 20,000 posts seeded with `p(95) < 2,000 ms` | Seeded PostgreSQL + `k6` load test (`QA Plan §2.1`) | ISO/IEC 25010 |
| `DT_NFR3.1` | `NFR-06` | `HL_NFR3` Usability, Accessibility & i18n | A new student shall complete core flows (register/login, post creation, search, anonymous messaging) unaided within 3 minutes with high perceived ease of use. | ≥ 90% unaided completion within 3 min; ≥ 80% rating "easy" / "very easy" | Task-based usability testing with ≥ 10 students (`QA Plan §2.3`) | ISO 9241-11 / ISO 25010 |
| `DT_NFR3.2` | `NFR-07` | `HL_NFR3` Usability, Accessibility & i18n | The UI shall conform to WCAG 2.1 Level AA on primary views and operate cleanly across 360 px–1920 px viewports without horizontal overflow. | Lighthouse Accessibility ≥ 90; 0 horizontal overflow across 360–1920 px | Chrome Lighthouse audit (**100/100** desktop & mobile verified in PA-3) + keyboard/viewport checks | W3C WCAG 2.1 AA |
| `DT_NFR3.3` | `NFR-08` | `HL_NFR3` Usability, Accessibility & i18n | The SPA shall function properly on the latest two versions of Chrome, Firefox, Safari, and Edge. | 100% core UC1–UC4 flows passing across all 4 browser families | Cross-browser checklist (scheduled before final demo) | W3C HTML5 / CSS3 |
| `DT_NFR3.4` | `NFR-12` | `HL_NFR3` Usability, Accessibility & i18n | The user interface and error messages shall be fully available in Turkish (default) and English with persistent language preference (`unihelp_lang`). | 100% UI strings & RFC 9457 error mappings localized in TR & EN | Automated RTL tests (`UniHelpFlows.test.jsx` #1, #5–#10, #14–#15) + manual walkthrough | ISO/IEC 25010 |
| `DT_NFR4.1` | `NFR-09` | `HL_NFR4` Availability & Maintainability | The production evaluation deployment shall achieve at least 95% uptime during the evaluation window (21-12-2026 – 15-01-2027). | Uptime ≥ 95% over evaluation period | External uptime monitor report (post-demo evaluation phase) | ISO/IEC 25010 |
| `DT_NFR4.2` | `NFR-10` | `HL_NFR4` Availability & Maintainability | The backend shall follow a layered modular-monolith architecture (`controller → service → repository`) with automated quality gates and peer-reviewed merges. | Service-layer line coverage ≥ 70% (`M1`); cyclomatic complexity ≤ 10 (`M2`); 100% PR-reviewed merges (`M3`) | GitHub Actions dual-job CI (76 backend + 27 frontend tests) + JaCoCo report + GitHub PR audit | ISO/IEC 25010 |

---

## 5. Assumptions and Constraints

*Section vs. Appendix Note:* In accordance with course guidelines, project constraints are defined and justified in this main section, whereas the complete requirement-to-design-to-test mapping matrix is provided in **Appendix A** and cross-referenced in §8.

### 5.1 Assumptions

- **A1 (Single Campus Baseline):** Version 1.0/1.1 serves TOBB ETÜ (`@etu.edu.tr`), while supporting administrator-configured multi-domain expansion through `ALLOWED_EMAIL_DOMAINS`.
- **A2 (Active University E-mail):** Every eligible student holds an active university mailbox capable of receiving verification and notification links (demo mode falls back to masked backend log output via `MAIL_ENABLED=false`).
- **A3 (Trusted System Owner):** Administrator accounts are provisioned out-of-band by the system owner (`ADMIN_EMAIL`/`ADMIN_PASSWORD`); no public endpoint can mint administrator privileges.

### 5.2 Requirement Constraints

*Requirement constraints define mandatory conditions and boundaries that the UniHelp system **must satisfy** regardless of internal implementation choices:*

| ID | Category | Requirement Constraint | Rationale / Impact |
|---|---|---|---|
| **RC-01** | Legal / Privacy | **KVKK Data Minimization & Anonymity:** Personal data is strictly restricted to university e-mail, password hash, and system-generated display alias (`NFR-04`); no peer-visible endpoint or UI page may expose any user's e-mail address (`FR-04`, `FR-20`). | Protects student privacy in sensitive lost-and-found and roommate coordination scenarios under Turkish Law No. 6698 (KVKK). |
| **RC-02** | Access Control | **Strict Campus Exclusivity:** Non-university domains and look-alike suffixes (`@gmail.com`, `@mail.etu.edu.tr`, `@etu.edu.tr.example.com`) must be rejected (`FR-01`); guests cannot query posts (`NFR-03`). | Prevents external spam, scams, and unauthorized scraping of campus activity. |
| **RC-03** | Security | **Cryptographic & OWASP Baseline:** Passwords must use salted BCrypt (`cost ≥ 12`), private messages must be encrypted at rest (`AES-256-GCM`), and release candidates must have `0` High OWASP ZAP alerts (`NFR-02`, `NFR-03`). | Mitigates credential compromise, database-dump exposure, XSS, CSRF, and broken access control. |
| **RC-04** | Performance & UX | **Campus Responsiveness & Bilingual Accessibility:** Feed/search latency must stay `< 2,000 ms` at `p95` under 50 concurrent users (`NFR-05`), and UI must satisfy WCAG 2.1 AA (`Lighthouse ≥ 90`, `360–1920 px`) in both Turkish and English (`NFR-07`, `NFR-12`). | Ensures usability for TOBB ETÜ's bilingual student body on both mobile phones and laptops. |
| **RC-05** | Budget & Schedule | **Zero-Budget Semester Scope:** The platform must operate with zero paid licensing/cloud fees and deliver the four core demo scenarios (UC1–UC4) within the Fall 2026 semester by a four-student team. | Constrains infrastructure to open-source tooling and motivates MoSCoW prioritization of UC1–UC4. |

### 5.3 Design Constraints

*Design constraints restrict **how** the technical solution may be architected, implemented, and deployed:*

| ID | Category | Design Constraint | Justification |
|---|---|---|---|
| **DC-01** | Architecture Style | **Modular Monolith Backend (`Spring Boot 3.5` / `Java 21`):** All backend modules (`auth`, `post`, `message`, `report`, `admin`, `notification`) reside in one deployable JAR with strict cross-module interface boundaries (`UserQuery`, `PostQuery`, `PostModeration`). | Fits a 4-developer semester schedule with simple deployment and transactional consistency while keeping clean seams for future extraction (`Design Document §4.1`). |
| **DC-02** | Frontend & Proxy | **Static React 18 / Vite 6 SPA behind `nginx` Reverse Proxy:** The SPA is compiled into static assets and served on the same origin as `/api/*` via `nginx` (`frontend/nginx.conf`), eliminating cross-origin cookie/CSRF complexity. | Enables `HttpOnly; SameSite=Lax` session cookies and `XSRF-TOKEN` double-submit CSRF protection without permissive CORS headers. |
| **DC-03** | Data & Session Persistence | **PostgreSQL 16 + Spring Session JDBC + Private `post-images` Volume:** Relational data, sessions (`spring_session`), and encrypted message ciphertexts reside in PostgreSQL (`db-data`); uploaded images reside in a private server-side volume served only through authenticated `GET /api/posts/{id}/image`. | Allows immediate session revocation upon suspension (`FR-28`), prevents direct public URL guessing of uploaded images (`FR-10`), and requires no separate Redis broker. |
| **DC-04** | Packaging & Secrets | **3-Container Docker Compose & Externalized `.env` Secrets:** The full stack (`db`, `backend`, `frontend`) must start reproducibly via `./scripts/deploy.sh` with `MESSAGE_ENCRYPTION_KEY` (and optional `ADMIN_*` / `SMTP_*`) injected exclusively via host `.env` (excluded from Git). | Guarantees identical demo environments across machines and enforces fail-fast startup when encryption keys are absent (`V6`). |
| **DC-05** | API Error Contract | **RFC 9457 Problem Details (`application/problem+json`):** All backend error responses must emit standardized Problem Details carrying user-facing text in `detail`. | Decouples backend validation from frontend TR/EN error rendering across all modules (`Deployment Plan §3.6, C2`). |

---

## 6. Applicable Standards, Regulations and References

| Standard / Regulation | Scope in UniHelp | Linked Requirements |
|---|---|---|
| **KVKK (Law No. 6698 — Turkish Personal Data Protection Law)** | Minimal personal data collection, alias-only public identity, explicit public `/privacy`, `/terms`, `/cookies` disclosures, account anonymization on deletion, retention/purge policy | `FR-04`, `FR-08`, `FR-20`, `FR-30`, `FR-31`, `NFR-04` |
| **OWASP Top 10 (2021) & OWASP ASVS v4.0** | Protection against Broken Access Control (A01), Cryptographic Failures (A02), Injection/XSS (A03), Identification & Authentication Failures (A07), CSRF, and Security Misconfiguration | `FR-01`–`FR-05`, `FR-11`, `FR-13`, `FR-28`, `NFR-01`–`NFR-03` |
| **NIST SP 800-38D (AES-GCM) & RFC 8446 (TLS 1.3)** | Authenticated encryption at rest (`AES-256-GCM`, unique 96-bit IV per message) and encrypted HTTPS transport | `NFR-01`, `NFR-02` |
| **RFC 9457 (Problem Details for HTTP APIs)** | Uniform structured JSON error payloads (`status`, `title`, `detail`, `instance`) consumed by the React SPA | `FR-01`–`FR-28`, `NFR-12` |
| **W3C WCAG 2.1 Level AA** | Keyboard operability, semantic landmarks, ARIA live regions (`role="alert"`), color contrast, and responsive layouts (`360–1920 px`) | `NFR-07` |
| **ISO/IEC 25010:2023 (Systems and Software Quality Models)** | Quality model structuring UniHelp's four primary quality factors: Performance Efficiency, Security, Usability, and Maintainability | `NFR-01`–`NFR-12` |
| **ISO/IEC/IEEE 29148 & NASA Requirements Writing Checklist** | Verifiable, unambiguous requirement phrasing, hierarchical `HL → DT` decomposition, and bidirectional traceability | All `HL_FR` / `DT_FR` / `HL_NFR` / `DT_NFR` |

---

## 7. Future Trends and Post-Course Evolution

Looking beyond the Fall 2026 academic scope, five technological trends directly shape UniHelp's long-term roadmap:

1. **Federated Institutional Identity (OIDC / SAML 2.0 / eduGAIN):** Replacing e-mail verification links with direct university Single Sign-On eliminates verification latency, prevents graduated/inactive account drift, and enables effortless multi-university onboarding across Turkish campuses.
2. **Privacy-Preserving AI Matching for Lost & Found:** Lightweight multimodal embeddings (text + uploaded item photo) run locally or inside a KVKK-compliant campus enclave can automatically suggest candidate matches between newly posted *Lost* and *Found* listings without exposing user identities or training external third-party models on student data.
3. **Progressive Web App (PWA) & Web Push Notifications:** Upgrading the React SPA with Service Workers and Web Push API delivers real-time mobile notifications for new anonymous messages and moderation decisions without App Store/Play Store distribution overhead.
4. **Evolution from Modular Monolith to Selective Microservices:** Following our quality-driven architecture strategy, UniHelp's strict internal module contracts (`PostQuery`, `UserQuery`, `NotificationService`) allow high-burst components (image processing, AI matching, notification dispatch) to be extracted into independently scaled services if multi-campus load exceeds single-node PostgreSQL capacity.
5. **Automated DevSecOps & Managed Secret Rotation:** Extending `.github/workflows/ci.yml` with automated container vulnerability scanning (Trivy), scheduled OWASP ZAP DAST checks, and KMS/Vault-backed encryption key rotation (`envelope encryption`) hardens the platform for continuous production operation.

---

## 8. Traceability Overview

Each high-level Key Feature from the Project Definition Document maps directly to the `HL_FR` / `DT_FR` hierarchy below. For the complete requirement-level traceability to **Design Components**, **Acceptance Criteria**, and **Test Cases**, see **[Appendix A — End-to-End Traceability Matrix](#appendix-a--end-to-end-traceability-matrix)**.

| Key Feature (Project Definition) | High-Level ID | Detailed IDs | Legacy IDs |
|---|---|---|---|
| 1. University e-mail authentication | `HL_FR1` | `DT_FR1.1` – `DT_FR1.7` | `FR-01` – `FR-07` |
| 2. Create and manage posts | `HL_FR2`, `HL_FR3` | `DT_FR2.1` – `DT_FR2.5`, `DT_FR3.5` | `FR-09` – `FR-13`, `FR-18` |
| 3. Search and filter feed | `HL_FR3` | `DT_FR3.1` – `DT_FR3.4` | `FR-14` – `FR-17` |
| 4. Anonymous in-app messaging | `HL_FR4` | `DT_FR4.1` – `DT_FR4.3`, `DT_FR4.6` | `FR-19` – `FR-21`, `FR-24` |
| 5. E-mail notifications | `HL_FR4` | `DT_FR4.4`, `DT_FR4.5` | `FR-22`, `FR-23` |
| 6. Report fraudulent posts | `HL_FR5` | `DT_FR5.1`, `DT_FR5.2` | `FR-25`, `FR-26` |
| 7. Administrator panel | `HL_FR5` | `DT_FR5.3` – `DT_FR5.5` | `FR-27` – `FR-29` |
| 8. Privacy and data lifecycle | `HL_FR1`, `HL_FR6`, `HL_NFR1` | `DT_FR1.4`, `DT_FR1.8`, `DT_FR6.1`, `DT_FR6.2`, `DT_NFR1.4` | `FR-04`, `FR-08`, `FR-30`, `FR-31`, `NFR-04` |

---

## 9. Contribution Table and Task Matrix

### Section-Level Contribution Table

| Document Section | Responsible Team Member(s) | Contribution |
|---|---|---|
| Cover, Change Record, Contributors & ToC (v1.1) | Muhammed Taha Kaya | Version control, revision history, formatting & PDF export |
| 1. Introduction & 2. User Roles | Efe Deniz Kahvecioğlu (v1.0), Muhammed Taha Kaya (v1.1) | Initial definitions/roles (v1.0); numbering scheme & public legal pages update (v1.1) |
| 3. Functional Requirements (`HL_FR → DT_FR`) | Furkan Yılmaz, Enis Talha Öztepe, Muhammed Taha Kaya, Efe Deniz Kahvecioğlu | Domain elicitation (v1.0); `HL_FR → DT_FR` decomposition & status alignment (v1.1 — Taha) |
| 4. Non-Functional Requirements (`HL_NFR → DT_NFR`) | Efe Deniz Kahvecioğlu (v1.0), Muhammed Taha Kaya (v1.1) | Initial NFRs (v1.0); `HL_NFR → DT_NFR` metrics, standards & verification status (v1.1) |
| 5. Assumptions, Requirement & Design Constraints | Efe Deniz Kahvecioğlu, Enis Talha Öztepe (v1.0), Muhammed Taha Kaya (v1.1) | Initial list (v1.0); formal Requirement vs. Design Constraints split & justifications (v1.1) |
| 6. Standards & Regulations · 7. Future Trends | Muhammed Taha Kaya | Standards/KVKK/OWASP/ISO mapping and post-course technological roadmap (v1.1) |
| 8. Traceability Overview & Appendix A Matrix | Muhammed Taha Kaya | Full `HL_FR → DT_FR → Design → AC/TC` end-to-end traceability matrix (v1.1) |

### Document-Specific Task Matrix

**R** = Responsible (wrote/maintained the section), **C** = Contributed / reviewed.

| Task (Requirements Document v1.0 → v1.1) | Furkan Yılmaz | Efe Deniz Kahvecioğlu | Enis Talha Öztepe | Muhammed Taha Kaya |
|---|:-:|:-:|:-:|:-:|
| Requirements elicitation from Concept Note & PA-1 meetings (v1.0) | C | R | C | C |
| Introduction, definitions and user roles | | R | | C |
| FR: Authentication & account management (`HL_FR1` / `FR-01`–`FR-08`) | R | C | | C |
| FR: Post management & feed/search (`HL_FR2–3` / `FR-09`–`FR-18`) | | C | R | C |
| FR: Messaging, notifications & lifecycle (`HL_FR4`, `HL_FR6` / `FR-19`–`FR-24`, `FR-30`–`FR-31`) | | C | C | R |
| FR: Reporting & moderation (`HL_FR5` / `FR-25`–`FR-29`) | R | | C | C |
| Non-functional requirements (`HL_NFR1–4` / `NFR-01`–`NFR-12`) | C | R | C | C |
| v1.1: `HL_FR → DT_FR` & `HL_NFR → DT_NFR` alignment, Constraints split, Standards, Future Trends, Appendix A | C | C | C | R |
| Testability review, Change Record, formatting & PDF export | | C | | R |

---

## Appendix A — End-to-End Traceability Matrix

This matrix establishes bidirectional traceability across **Requirements (`HL → DT → Legacy ID`) → Design Component (`Design Document`) → Verification / Acceptance Artifacts (`QA Plan TC` · `Acceptance Tests AC/AT` · Automated Tests)** and serves as the shared reference baseline for `Design Document v1.1`, `QA Plan v1.1`, and `Test Results Report v1.1`.

### A.1 Functional Requirements Traceability (`HL_FR1`–`HL_FR6`)

| High-Level ID | Detailed ID | Legacy ID | Design Component (`Design Doc`) | Acceptance Criteria / Test Case | Automated Test Suite | Status |
|---|---|---|---|---|---|---|
| `HL_FR1` | `DT_FR1.1` | `FR-01` | `com.unihelp.auth` (`AuthController`, `AuthServiceImpl`, `AllowedDomain`), `RegisterPage` (§2.2.1, §3.2) | `AC-1.1`, `AT-01` (Step 1), `TC-01` | `AuthServiceImplTest`, `AuthFlowIntegrationTest`, `UniHelpFlows.test.jsx` (#5–#6) | Verified (Pass) |
| `HL_FR1` | `DT_FR1.2` | `FR-02` | `AuthServiceImpl`, `RegisterPage` (§3.2) | `AC-1.2`, `AT-01` (Steps 2–3) | `AuthServiceImplTest`, `AuthFlowIntegrationTest`, `UniHelpFlows.test.jsx` (#6) | Verified (Pass) |
| `HL_FR1` | `DT_FR1.3` | `FR-03` | `AuthServiceImpl`, `VerificationToken`, `NotificationService`, `/verify` (§3.2) | `AC-1.3`, `AC-1.4`, `AT-01` (Steps 3–4, 9) | `AuthServiceImplTest`, `AuthFlowIntegrationTest`, `NotificationServiceImplTest`, RTL #7 | Verified (Pass) |
| `HL_FR1` | `DT_FR1.4` | `FR-04` | `AliasGenerator`, `UserQuery`, `AuthContext` (§2.2.1, §3.2) | `AC-1.5`, `AC-2.8`, `AT-01` (Steps 5–6) | `AuthServiceImplTest`, `AuthDtoPrivacyTest`, RTL #18 | Verified (Pass) |
| `HL_FR1` | `DT_FR1.5` | `FR-05` | `AuthServiceImpl`, `SecurityConfig`, `LoginPage` (§3.2, §4.1.3) | `AC-1.6`–`AC-1.8`, `AT-01` (Steps 5, 7–9), `TC-02` | `AuthServiceImplTest`, `AuthFlowIntegrationTest`, `CsrfBootstrapIntegrationTest`, RTL #8/#21 | Verified (Pass) |
| `HL_FR1` | `DT_FR1.6` | `FR-06` | `com.unihelp.auth` (planned password reset service) | Post-demo | Planned | Post-demo |
| `HL_FR1` | `DT_FR1.7` | `FR-07` | `SecurityConfig` (`60m` Spring Session JDBC), `unihelpApi.js` (§4.1.3) | `AC-1.6`, `AC-1.8` | `application.yml` (`60m`), RTL #4 | Partially verified |
| `HL_FR1` | `DT_FR1.8` | `FR-08` | `com.unihelp.auth` (planned account anonymization service) | Post-demo | Planned | Post-demo |
| `HL_FR2` | `DT_FR2.1` | `FR-09` | `com.unihelp.post` (`PostController`, `PostServiceImpl`, `Post`), `PostFormPage` (§2.3.2, §3.3) | `AC-2.1`, `AC-2.2`, `AT-02` (Steps 1–2) | `PostAcceptanceIntegrationTest`, `PostSessionHttpIntegrationTest`, RTL #22 | Verified (API/RTL); UI Docker pending |
| `HL_FR2` | `DT_FR2.2` | `FR-10` | `PostImages`, `PostImageRepository`, `post-images` volume, `PostFormPage` (§3.3) | `AC-2.3`, `AT-02` (Steps 1, 3–4) | `PostAcceptanceIntegrationTest`, RTL #11 | Verified (API/RTL); restart check pending |
| `HL_FR2` | `DT_FR2.3` | `FR-11` | `PostServiceImpl`, `CurrentActor`, `PostDetailPage`, `PostFormPage` (§3.3) | `AC-2.4`, `AC-2.5`, `AC-2.9`, `AT-02` (Steps 5–6, 11–12), `TC-03` | `PostAcceptanceIntegrationTest`, `PostSessionHttpIntegrationTest`, RTL #12/#23 | Verified (Pass) |
| `HL_FR2` | `DT_FR2.4` | `FR-12` | `PostServiceImpl.resolve`, `MessageServiceImpl`, `PostDetailPage` (§3.3, §3.4.1) | `AC-2.6`, `AC-3.9`, `AT-02` (Steps 8–9), `AT-03` (Step 15) | `PostSessionHttpIntegrationTest`, `MessageServiceImplTest`, RTL #13/#17/#23 | Verified (Pass) |
| `HL_FR2` | `DT_FR2.5` | `FR-13` | `PostServiceImpl` (HTML encoding), React escaped JSX (`PostDetailPage`) (§3.3) | `AC-2.7`, `AT-02` (Step 7) | `PostAcceptanceIntegrationTest`, RTL #24 | Verified (API/RTL); browser check pending |
| `HL_FR3` | `DT_FR3.1` | `FR-14` | `PostController`, `PostRepository`, `FeedPage` (§2.3.2, §3.4) | `AC-3.1`, `AT-03` (Step 1) | `PostAcceptanceIntegrationTest`, `AT-03` Playwright Run 2 | Verified (Pass) |
| `HL_FR3` | `DT_FR3.2` | `FR-15` | `PostRepository`, `PostServiceImpl.search`, `FeedPage` (§3.4) | `AC-3.2`, `AT-03` (Steps 2–4), `TC-06` | `PostAcceptanceIntegrationTest`, `AT-03` Run 2, RTL #9–#10 | Verified (Pass) |
| `HL_FR3` | `DT_FR3.3` | `FR-16` | `PostController` filter params, `PostRepository`, `FeedPage` (§3.4) | `AC-3.3`, `AT-03` (Step 5) | `PostAcceptanceIntegrationTest`, `AT-03` Run 2, RTL #25 | Verified (Pass) |
| `HL_FR3` | `DT_FR3.4` | `FR-17` | `PostController.detail`, `PostDetailPage` (§3.4) | `AC-3.4`, `AT-03` (Step 6) | `PostAcceptanceIntegrationTest`, `AT-03` Run 2, RTL #26 | Verified (Pass) |
| `HL_FR3` | `DT_FR3.5` | `FR-18` | `com.unihelp.post` + planned `"My Posts"` UI route | Post-demo | Author visibility verified in `PostAcceptanceIntegrationTest` | Post-demo |
| `HL_FR4` | `DT_FR4.1` | `FR-19` | `com.unihelp.message` (`MessageController`, `MessageServiceImpl`), `ConversationPage` (§2.3.3, §3.4) | `AC-3.5`–`AC-3.7`, `AT-03` (Steps 7–13) | `MessageServiceImplTest`, `MessageApiErrorFormatTest`, `AT-03` Run 2, RTL #17/#26 | Verified (Pass) |
| `HL_FR4` | `DT_FR4.2` | `FR-20` | `ConversationDto`, `MessageDto`, `PostCardDto`, `ConversationPage` (§2.3.3, §3.4) | `AC-2.8`, `AC-3.8`, `AT-03` (Steps 6, 14), `TC-04` | `MessagingPrivacyIntegrationTest`, `MessageDtoPrivacyTest`, `AT-03` Run 2 | Verified (Pass) |
| `HL_FR4` | `DT_FR4.3` | `FR-21` | `MessageServiceImpl` (`unreadCount`), `ConversationPage.jsx` (§3.4) | `AT-03` observation & PR #12 fix | `MessageServiceImplTest`, RTL #17 & #27 (`BUG-05` regression) | Verified (Pass) |
| `HL_FR4` | `DT_FR4.4` | `FR-22` | `com.unihelp.notification` (`NotificationServiceImpl`, `NotificationEventListener`) | `AT-01`/`AT-04` log checks | `NotificationServiceImplTest` | Partially verified (admin hook pending) |
| `HL_FR4` | `DT_FR4.5` | `FR-23` | `AuthController` (`/me/notifications`), `NotificationServiceImpl` | Backend unit/integration | `NotificationServiceImplTest` | Backend verified |
| `HL_FR4` | `DT_FR4.6` | `FR-24` | `com.unihelp.message` (planned block list) | Post-demo | Planned | Post-demo |
| `HL_FR5` | `DT_FR5.1` | `FR-25` | `com.unihelp.report` (`ReportController`, `ReportServiceImpl`), `ReportDialog` (§2.2.4, §3.5) | `AC-4.1`, `AC-4.2`, `AT-04` (Steps 1–2), `TC-05` | `ReportServiceIntegrationTest`, `AT-04` Docker Run, RTL #14–#15 | Verified (Pass) |
| `HL_FR5` | `DT_FR5.2` | `FR-26` | `ReportServiceImpl` (`SELECT FOR UPDATE`), `PostModerationImpl`, `AdminReportsPage` (§2.2.4, §3.5) | `AC-4.3`–`AC-4.5`, `AT-04` (Steps 3–4, 6), `TC-05` | `ReportServiceIntegrationTest`, `AT-04` Docker Run, RTL #16 | Verified (Pass) |
| `HL_FR5` | `DT_FR5.3` | `FR-27` | `com.unihelp.admin` (`AdminController`, `AdminServiceImpl`), `AdminReportsPage` (§2.3.4, §3.5) | `AC-4.6`, `AC-4.7`, `AT-04` (Steps 5–8) | `PostAcceptanceIntegrationTest`, `AT-04` Docker Run, RTL #16/#18 | Verified (Pass) |
| `HL_FR5` | `DT_FR5.4` | `FR-28` | `AuthServiceImpl.setSuspended`, `SessionRevoker` (`spring_session`) (§3.5.3, §4.1.3) | `AC-4.8`, `AT-04` (Step 9) | `AuthServiceImplTest`, `AuthFlowIntegrationTest`, `AT-04` Docker Run | Verified (Pass) |
| `HL_FR5` | `DT_FR5.5` | `FR-29` | `AuditEntry`, `AuditRepository`, `AdminServiceImpl`, `AdminReportsPage` (§2.3.4) | `AC-4.6`, `AT-04` (Step 10) | `PostAcceptanceIntegrationTest`, `AT-04` Docker Run, RTL #16 | Verified (Pass) |
| `HL_FR6` | `DT_FR6.1` | `FR-30` | `com.unihelp.post` (planned daily archive scheduler) | Post-demo | `ARCHIVED` visibility verified in `PostAcceptanceIntegrationTest` | Post-demo |
| `HL_FR6` | `DT_FR6.2` | `FR-31` | `com.unihelp.post` (planned 6-month purge scheduler) | Post-demo | Planned | Post-demo |

### A.2 Non-Functional Requirements Traceability (`HL_NFR1`–`HL_NFR4`)

| High-Level ID | Detailed ID | Legacy ID | Design / Infrastructure Mechanism | Verification / Test Case | Status (v1.1) |
|---|---|---|---|---|---|
| `HL_NFR1` | `DT_NFR1.1` | `NFR-01` | `nginx` reverse proxy + `server.forward-headers-strategy: native` (`Deployment Plan §3.6`) | Production TLS check (`QA Plan §2.2`) | Demo HTTP verified; production TLS config documented |
| `HL_NFR1` | `DT_NFR1.2` | `NFR-02` | `BCrypt` (cost 12) + `AesGcmMessageEncryptor` (`MESSAGE_ENCRYPTION_KEY` in `.env`) | `AT-01` DB dump, `AT-03` Step 16 (`psql`), `AesGcmMessageEncryptorTest` | Verified (Pass) |
| `HL_NFR1` | `DT_NFR1.3` | `NFR-03` | `SecurityConfig` (session + CSRF), `PostServiceImpl` HTML encoding, React JSX escaping | `TC-01`–`TC-05`, RTL #3/#4/#21/#24; OWASP ZAP scan (`QA Plan §2.2`) | Core controls verified; ZAP baseline scheduled pre-demo |
| `HL_NFR1` | `DT_NFR1.4` | `NFR-04` | Alias-only DTOs (`PostCardDto`, `ConversationDto`, `MessageDto`, `AdminReportDto`) | `TC-04`, `AuthDtoPrivacyTest`, `MessageDtoPrivacyTest`, `AT-03` Step 14, `AT-04` Step 10 | Verified (Pass) |
| `HL_NFR2` | `DT_NFR2.1` | `NFR-05` | Indexed PostgreSQL queries, paginated `20/page` feed, `open-in-view: false` | `k6` load test (`QA Plan §2.1`) | Scheduled pre-demo |
| `HL_NFR2` | `DT_NFR2.2` | `NFR-11` | Normalized PostgreSQL 16 schema + composite indexes (`posts`, `reports`, `messages`) | Seeded `k6` load test (`QA Plan §2.1`) | Scheduled pre-demo |
| `HL_NFR3` | `DT_NFR3.1` | `NFR-06` | Guided React SPA flows, inline validation, bilingual feedback | 10-student usability test + satisfaction survey (`QA Plan §2.3`) | Scheduled pre-demo |
| `HL_NFR3` | `DT_NFR3.2` | `NFR-07` | Semantic HTML, ARIA live alerts, focus-visible styling, responsive CSS (`360–1920 px`) | Chrome Lighthouse (**100/100** Desktop & Mobile) + viewport audit (`Test Results §2.5`) | Verified (Pass) |
| `HL_NFR3` | `DT_NFR3.3` | `NFR-08` | Standard ES2022/CSS3 Vite 6 bundle without browser-specific hacks | Cross-browser checklist (Chrome, Edge, Firefox, Safari) | Chrome verified; remaining browsers scheduled pre-demo |
| `HL_NFR3` | `DT_NFR3.4` | `NFR-12` | `LanguageContext` (`unihelp_lang`), `translations.js` + RFC 9457 error map | `UniHelpFlows.test.jsx` (#1, #5–#10, #14–#15) + `AT-01`/`AT-03`/`AT-04` TR UI | Verified (Pass) |
| `HL_NFR4` | `DT_NFR4.1` | `NFR-09` | Docker Compose `db` healthcheck + `scripts/deploy.sh` + `backup.sh`/`restore.sh` | Uptime monitoring during evaluation window (21-12-2026 – 15-01-2027) | Post-demo evaluation phase |
| `HL_NFR4` | `DT_NFR4.2` | `NFR-10` | Modular monolith layering + `.github/workflows/ci.yml` + PR review rule (`M3`) | Dual-job CI (76 backend + 27 frontend tests), JaCoCo (`M1`/`M2`), 17/17 reviewed PRs (`M3`) | Verified (Pass) |
