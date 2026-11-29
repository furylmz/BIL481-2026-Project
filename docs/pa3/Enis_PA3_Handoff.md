# Enis PA-3: post management, search and acceptance evidence

Replaces the post and admin PA-2 stubs with transactional operations for UC2 and the
feed/search part of UC3. Adds validated private image storage, author checks, resolve,
combined filters/pagination and admin restore/remove/audit operations. Suspension delegates
to the existing AuthService contract rather than implementing another authentication system.

## Scope and files

- `backend/src/main/java/com/unihelp/post/`: persistence mutations, row locking, validated multipart uploads, HTML-encoded text, combined literal-substring search, alias-only DTO mapping, authenticated image delivery and dependent-record deletion.
- `backend/src/main/java/com/unihelp/admin/`: admin role checks, report queue, restore/review, removal, audit metadata and AuthService suspension delegation.
- `backend/src/main/java/com/unihelp/common/`: trusted-principal boundary and 400 query-validation error handling.
- `backend/src/main/java/com/unihelp/report/Report.java`: additive `markReviewed()` method needed by restore; report submission implementation remains Furkan's.
- `docker-compose.yml`, `backend/src/main/resources/application.yml`: persistent image volume/path, multipart envelope and Problem Details.
- `docs/acceptance/UniHelp_Acceptance_Tests.md`: Enis AC-2.1–2.9, AT-02, criterion mapping, traceability and Task Matrix.
- `docs/deployment/UniHelp_Deployment_Plan.md`: Enis image/database configuration, fixtures and integration boundary (§3.5.2).
- `docs/test-results/UniHelp_Test_Results_Report.md` and `logs/AT-02-*.txt`: actual module results, observed blockers and analysis.

## Current integration update

Main `f5f1e5d` has been merged into this branch, including Efe's messaging and PA-3
skeleton documents. Conflicts in Compose and the three documents were resolved preserving
Enis's filled sections and the other contributors' content. Message encryption and private
image volumes both remain configured. Post-merge Maven verify passed **50 tests**, with
0 failures/errors/skips. See `docs/test-results/logs/AT-02-merged-main-verify.txt`.
The original 26-test run below is historical, before Efe's merged tests were included.

## Validation

Maven verify passed: **26 tests, 0 failures, 0 errors, 0 skipped**. This includes 14 new
post/admin API integration cases, one unmocked guest/readiness diagnostic and 11 existing
cases. Real post/admin services, H2 and private filesystem are exercised. AuthService
alias/suspension operations and servlet principals are fixtures in the module suite.

JaCoCo: post package 196/207 lines (94.7%); admin package 62/64 (96.9%). The executable
JAR and JaCoCo report were generated. See the committed Maven output and test-case summary.
No Docker, browser, live PostgreSQL or load-test result is claimed.

The local runner used Java 25 (project target 21), an offline Maven cache and a preloaded
Mockito agent because dynamic JVM attachment is restricted there. CI uses the repository's
Java 21 workflow; no build dependency or global JVM configuration was changed.

## Full-demo acceptance is still blocked

**AT-02 is Fail (blocked), not Pass.** On this main snapshot, unmocked login returns 501,
and guest post reads return 401. Browser login, real session/CSRF behaviour and integrated
resolved-post messaging cannot be accepted from module fixtures.

Before the final demo run:

1. Furkan implements UC1 and publishes a trusted servlet principal whose name is the numeric
   database user id (or adapts `CurrentActor` to the agreed principal type). It must be set
   by authentication/security filters, never by a client header or form field. ACTIVE/ADMIN
   status is rechecked against the database in this boundary.
2. AuthService implements `getDisplayAlias` and `setSuspended` (including session invalidation).
   These existing contracts remain stubs on the tested main. Reporting/auto-hide remains
   Furkan's implementation; admin restore already marks all stored reports reviewed.
3. Efe's messaging and deployment prerequisites are now merged; keep the backend image volume.
   The three PA-3 document skeletons were read from `origin/docs/efe-pa3` at `3379357`;
   they have since been merged on main (`f5f1e5d`). Their other authors' sections/TODOs are preserved. Coordinate
   document merges with that branch rather than replacing the whole files with an old copy.
4. Deploy the integrated main with PostgreSQL, create test accounts through real UC1 and
   repeat all AT-02 steps. Record browser/XSS checks, real messaging rejection and restart
   persistence. Only then update the blocked end-to-end result.

## Reproduction

On a normal developer machine with cached/network dependencies:

```bash
mvn -B -f backend/pom.xml verify
```

Individual module API checks:

```bash
mvn -B -f backend/pom.xml -Dtest=PostAcceptanceIntegrationTest test
```

Post images are private under `POST_IMAGE_DIRECTORY`; they are not checked into Git. Keep
the Docker `post-images` and `db-data` volumes together across restarts. No production seed,
privileged default account, secret or extra frontend implementation is added.

## Contribution

Enis Talha Öztepe (`@enisoztepe`): implementation and automated evidence above, UC2 acceptance
criteria/test and analysis, post deployment configuration. Efe's original document sections
remain attributed to Efe; Furkan/Taha TODOs are intentionally retained. Review and merge
through a teammate after CI; this branch is not merged automatically.
