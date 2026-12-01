# BIL481 — Fall 2026 Term Project

## Group Name

**UniHelp**

## Group Members

| Full Name             | GitHub Username | Email                       | School Number |
| --------------------- | --------------- | --------------------------- | ------------- |
| Furkan Yılmaz         | @furylmz        | furkan.yilmaz@etu.edu.tr    | 231101012     |
| Efe Deniz Kahvecioğlu | @efed3n1z       | ekahvecioglu@etu.edu.tr     | 241101072     |
| Enis Talha Öztepe     | @enisoztepe     | eoztepe@etu.edu.tr          | 231101033     |
| Muhammed Taha Kaya    | @mt-kaya,@m-tkaya| muhammedtahakaya@etu.edu.tr | 241104083     |

## Quick Start (Demo Deployment)

UniHelp runs as three Docker containers (`db`, `backend`, `frontend` nginx reverse proxy) via Docker Compose:

```bash
# On Windows, run in Git Bash or WSL (requires Docker Desktop)
./scripts/deploy.sh
```

Once started, open `http://localhost:8081` in your browser. See the [Deployment Plan](docs/deployment/UniHelp_Deployment_Plan.md) for prerequisites, environment variables (`.env.example`), backup/restore scripts (`scripts/backup.sh`, `scripts/restore.sh`), and troubleshooting.

## Running Automated Tests

```bash
# Backend unit & integration tests + JaCoCo report (Java 21)
mvn -B -f backend/pom.xml verify

# Frontend Vitest + React Testing Library flow tests & production build (Node 22)
cd frontend
npm ci
npx vitest run
npm run build
```

Both test suites run automatically on every pull request via `.github/workflows/ci.yml`.

## Project Documentation

### Project Assignment 3 (29-11-2026)
- **Deployment Plan:** [Markdown](docs/deployment/UniHelp_Deployment_Plan.md) · [PDF](docs/deployment/UniHelp_Deployment_Plan_29-11-2026.pdf) · [Deployment Logs](docs/deployment/logs/)
- **Acceptance Tests and Acceptance Criteria:** [Markdown](docs/acceptance/UniHelp_Acceptance_Tests.md) · [PDF](docs/acceptance/UniHelp_Acceptance_Tests_29-11-2026.pdf)
- **Test Results Report:** [Markdown](docs/test-results/UniHelp_Test_Results_Report.md) · [PDF](docs/test-results/UniHelp_Test_Results_Report_29-11-2026.pdf) · [Test Logs](docs/test-results/logs/)

### Project Assignment 2 (15-11-2026)
- **Design Document:** [Markdown](docs/design/UniHelp_Design_Document.md) · [PDF](docs/design/UniHelp_Design_Document_15-11-2026.pdf)
- **QA Plan:** [Markdown](docs/qa/UniHelp_QA_Plan.md) · [PDF](docs/qa/UniHelp_QA_Plan_15-11-2026.pdf)

### Project Assignment 1 (01-11-2026 · Updated v1.1 on 01-12-2026)
- **Requirements Document:** [v1.1 Markdown (01-12-2026)](docs/requirements/UniHelp_Requirements_Document.md) · [v1.1 PDF (01-12-2026)](docs/UniHelp_Requirements_Document_v1.1_01-12-2026.pdf) · [v1.0 PDF (01-11-2026, preserved)](docs/UniHelp_Requirements_Document_01-11-2026.pdf)
- [Project Definition Document (PDF)](docs/UniHelp_Project_Definition_Document_01-11-2026.pdf)
- [Project Plan Document (PDF)](docs/UniHelp_Project_Plan_Document_01-11-2026.pdf)
