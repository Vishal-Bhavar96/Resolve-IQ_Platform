# ResolveIQ – Intelligent Incident Detection, Root-Cause Analysis & Resolution Platform

> **"From Production Incident to Verified Resolution."**  
> An enterprise software incident management platform powered by AI diagnosis, sensitive evidence sanitization, developer patch review, pytest engine execution, QA validation, and client resolution confirmation.

---

## 📐 System Architecture Diagram

```mermaid
flowchart TB
    subgraph CLIENT_LAYER ["User Portals & Interfaces (React 18 + Vite @ Port 5173)"]
        CLIENT_PORTAL["Client Portal\n(Report Issue, Attach Evidence, Confirm Resolution)"]
        ADMIN_PORTAL["Admin & Triage Portal\n(Severity Engine, Priority, Assign Dev/QA, SLA Monitor)"]
        DEV_PORTAL["Developer Portal\n(Logs, Stack Traces, AI Diagnosis, Patch Diff Review)"]
        QA_PORTAL["QA Portal\n(Testing Queue, Regression Verification, QA Control Deck)"]
    end

    subgraph API_LAYER ["FastAPI Backend Engine (Python 3.10+ @ Port 8000)"]
        AUTH_MODULE["OAuth2 & JWT Security\n(Passlib / Bcrypt & RBAC Enforcement)"]
        INCIDENT_ROUTER["/api/incidents\n(State Machine & Lifecycle Transitions)"]
        SANITY_ENGINE["Sensitive Data Redactor\n(Password, Token & API Key Redaction)"]
        LOG_PARSER["Log & Stack Trace Analyzer\n(Frequency Aggregation & Frame Extraction)"]
        AI_DIAGNOSIS["AI Diagnosis & RCA Engine\n(Confidence Scoring & Code Patch Generator)"]
        TEST_ENGINE["ResolveIQ Test Engine\n(pytest Automation Runner)"]
        SLA_ENGINE["SLA Policy Engine\n(Countdown Timer & Breach Risk Monitor)"]
    end

    subgraph STORAGE_LAYER ["Persistence & Organizational Learning"]
        DB[(PostgreSQL / SQLite ORM\nDomain Models)]
        KB[(Knowledge Base Engine\nVector & Jaccard Similarity Search)]
        AUDIT[(Immutable Audit Log\nSecurity & Compliance Trail)]
    end

    CLIENT_PORTAL --> AUTH_MODULE
    ADMIN_PORTAL --> INCIDENT_ROUTER
    DEV_PORTAL --> LOG_PARSER
    DEV_PORTAL --> AI_DIAGNOSIS
    QA_PORTAL --> TEST_ENGINE

    INCIDENT_ROUTER --> SANITY_ENGINE
    SANITY_ENGINE --> DB
    LOG_PARSER --> AI_DIAGNOSIS
    AI_DIAGNOSIS --> TEST_ENGINE
    TEST_ENGINE --> DB
    INCIDENT_ROUTER --> SLA_ENGINE
    INCIDENT_ROUTER --> AUDIT
    INCIDENT_ROUTER --> KB
```

---

## 🔄 Complete Incident Lifecycle Flow

```mermaid
graph TD
    A[CLIENT / ADMIN] -->|Report Issue & Upload Evidence| B(NEW INCIDENT)
    B -->|Triage & Set Severity/Priority| C(TRIAGED)
    C -->|Assign Developer & QA| D(ASSIGNED)
    D -->|Analyze Evidence Logs & Stack Trace| E(INVESTIGATING)
    E -->|AI Diagnosis & Root Cause Synthesis| F(ROOT_CAUSE_IDENTIFIED)
    F -->|Developer Reviews & Accepts Patch| G(FIX_IN_PROGRESS)
    G -->|Run pytest Suite| H{Test Engine}
    H -->|FAIL| G
    H -->|PASS| I(READY_FOR_TESTING)
    I -->|QA Review & Verification| J{QA Control Deck}
    J -->|REJECT| G
    J -->|APPROVE| K(RESOLVED)
    K -->|Notify Client| L[Client Resolution Confirmation]
    L -->|CONFIRM| M(CLOSED & CATALOGED IN KB)
    L -->|REOPEN| N(REOPENED → DEVELOPER)
```

---

## 👑 Role-Based Access Control (RBAC)

| Feature / Action | CLIENT | ADMIN | DEVELOPER | QA_ENGINEER | SYSTEM_ADMIN |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **Report Incident & Upload Evidence** | ✅ | ✅ | ✅ | ✅ | ✅ |
| **Track Own Incidents** | ✅ | ✅ | ✅ | ✅ | ✅ |
| **Confirm Resolution / Reopen** | ✅ | ❌ | ❌ | ❌ | ✅ |
| **Triage Severity & Priority** | ❌ | ✅ | ❌ | ❌ | ✅ |
| **Assign Developer & QA** | ❌ | ✅ | ❌ | ❌ | ✅ |
| **Trigger AI Diagnosis & Code Patch** | ❌ | ✅ | ✅ | ❌ | ✅ |
| **Accept / Reject Proposed Patch** | ❌ | ❌ | ✅ | ❌ | ✅ |
| **Execute Test Engine (pytest)** | ❌ | ✅ | ✅ | ✅ | ✅ |
| **QA Validation (Approve / Reject)** | ❌ | ✅ | ❌ | ✅ | ✅ |
| **View Audit Logs & SLA Analytics** | ❌ | ✅ | ✅ | ❌ | ✅ |
| **Internal Developer Notes** | ❌ | ✅ | ✅ | ✅ | ✅ |

---

## 🔒 Sensitive Data Redaction Rules

All evidence uploaded (`.log`, `.txt`, `.json`, stack traces) passes through `app/services/sanitizer.py` before persistence:

- **Passwords & Credentials**: `db_pass: Secret123` → `db_pass: [REDACTED_SECRET]`
- **API Keys & Bearer Tokens**: `api_key: ak_live_998877` → `api_key: [REDACTED_KEY]`
- **JWT Tokens**: `eyJhbGci...` → `[REDACTED_JWT_TOKEN]`
- **Database URIs**: `postgres://user:pass@host/db` → `postgres://[REDACTED_USER]:[REDACTED_PASSWORD]@host/db`
- **Private Keys**: RSA / OpenSSH Private Keys → `[REDACTED_PRIVATE_KEY]`

---

## 🛠 Tech Stack

- **Backend**: Python 3.10+, FastAPI, SQLAlchemy, Pydantic V2, Passlib (Bcrypt), PyJWT, pytest 9.1.
- **Frontend**: React 18, TypeScript, Vite 8, Lucide Icons, Custom Enterprise SaaS CSS (`#F8FAFC`, `#1E3A5F`, `#2563EB`).
- **Database**: PostgreSQL / SQLite (zero-config local evaluation).

---

## 🚀 Quick Start Guide

### 1. Run Backend FastAPI Server
```bash
cd backend
py -3 -m uvicorn main:app --port 8000
```
- API Base URL: `http://127.0.0.1:8000`
- Interactive OpenAPI Docs: `http://127.0.0.1:8000/docs`

### 2. Run Frontend Web Application
```bash
cd frontend
npm install
npx vite --port 5173
```
- Web Application URL: `http://localhost:5173`

### 3. Run Backend Automated Pytest Suite
```bash
py -3 -m pytest backend/tests
```

---

## 🧪 Demo Scenario (INC-1001 Payment API Failure)

1. **Login as Client** (`client@company.com` / `Client123!`).
2. **Report Issue**: Payment API returns HTTP 500 error after deployment. Upload `error.log` and `stack_trace.txt`.
3. **Switch Role to Admin**: Triage severity to **CRITICAL** / **P1** and assign Developer & QA.
4. **Switch Role to Developer**: Click **Trigger AI Diagnosis**. The system analyzes logs (250 DB timeouts), stack trace (`payment/service.py:142`), and commit `a82f91b`.
5. **Review Patch**: View BEFORE vs AFTER code diff (`pool_size=50`) and click **Accept Recommendation**.
6. **Run Test Engine**: Execute pytest suite (`5/5 passed`).
7. **Switch Role to QA**: Click **19. QA Validation** and **APPROVE FIX**.
8. **Switch Role to Client**: Click **CONFIRM RESOLUTION**. The incident transitions to `CLOSED` and is cataloged in the Knowledge Base!
