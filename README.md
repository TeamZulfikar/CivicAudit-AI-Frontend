# CivicAudit AI — Forensic Audit Console (Frontend)

> **Live Deployment:** [civic-audit.vercel.app](https://civic-audit.vercel.app/) · **Companion Backend:** [`TeamZulfikar/CivicAudit-AI-Backend`](https://github.com/TeamZulfikar/CivicAudit-AI-Backend)  
> **Stack:** Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS 4 · Better Auth · Prisma + PostgreSQL

<p align="center">
  <a href="https://civic-audit.vercel.app/"><img src="https://img.shields.io/badge/Live%20App-civic--audit.vercel.app-19c7e8?style=for-the-badge&logo=vercel&logoColor=white" alt="Live App"></a>
  <a href="https://civic-audit.vercel.app/docs"><img src="https://img.shields.io/badge/Docs-%2Fdocs%20Reference-009688?style=for-the-badge" alt="Public Docs"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-blue.svg?style=for-the-badge" alt="License: MIT"></a>
</p>

---

## 📌 Overview

The **CivicAudit AI Frontend** is the forensic oversight workbench and persistent audit ledger paired with [`CivicAudit-AI-Backend`](https://github.com/TeamZulfikar/CivicAudit-AI-Backend). Procurement officers, auditors, and oversight judges upload Bills of Quantities (PDF, XLSX, CSV, JSON, or raw text), select explicit **`BDT (৳)` / `USD ($)`** currency mode, stream live multi-agent tribunal cross-examinations over Server-Sent Events (SSE), inspect visual capital-allocation anomalies, and archive tamper-evident **UNCAC Article 9** / **PPA 2006** compliance dossiers in PostgreSQL.

---

## 🏗️ Full-Stack Architecture

```mermaid
flowchart LR
    B["Browser UI (Next.js 16 / React 19)"] --> R["App Router Pages (/tribunal, /docs, /audit/[id], /admin/users)"]
    R --> A["Better Auth Session & Role Guard"]
    A --> DB["Prisma ORM -> PostgreSQL Ledger"]
    R -- "SSE Stream & REST" --> API["FastAPI Backend (:8000)"]
    API --> VER["PWD SoR 2022 + Serper -> Obscura/HTTP JSON-LD"]
    VER --> COU["3-Agent Tribunal (Scout / Advocate / Arbiter)"]
```

---

## ✨ Core Features

- **Autonomous Tribunal Workbench (`/tribunal`):** Drag-and-drop PDF/XLSX/CSV/JSON upload, raw text BoQ intake, bundled demo dockets, explicit **`BDT (৳)` / `USD ($)`** currency mode toggle, and real-time SSE log + progress telemetry.
- **Forensic Analytics & Visualizations:** Vendor billed vs. Consensus Fair ceiling bar modeling, legitimate vs. overcharge capital split, item-level anomaly matrix (`COMPLIANT`, `WARNING >+30%`, `CRITICAL >+75%`, `UNVERIFIED`), and dynamic risk-score badges.
- **Multi-Agent Debate Inspector:** Expandable per-item Tribunal cards displaying Scout wholesale floors, Advocate statutory buffers, Chief Forensic Auditor rulings, clickable source URLs, and explicit `Market Spread` / `Low-Bid` / `BOQ Math` notices.
- **Dossier Vault (`Cmd/Ctrl+K`) & Export:** Persistent PostgreSQL archive (`/audit/[id]`), Markdown `.md` UNCAC Article 9 oversight report downloads, and SHA-256 verification metadata.
- **Public Documentation (`/docs`):** Interactive operator documentation, 8-stage pipeline breakdown, guardrails, token optimizations, honest limitations, and live backend health telemetry.
- **Role-Based Admin Operations (`/admin/users`):** Better Auth user/session management, role assignment, and audit ledger controls.

---

## 🧭 Application Routes

| Route | Access | Purpose |
| :--- | :--- | :--- |
| `/` | Public | Overview landing page and navigation to `/docs` and `/tribunal` |
| `/docs` | Public | Architecture, 8-stage data flow, guardrails, token optimization & honest limitations |
| `/tribunal` | Authenticated | Live SSE audit console, sample/file/text ingestion, BDT/USD toggle & charts |
| `/audit/[id]` | Owner / Admin | Saved forensic audit dossier viewer & Markdown exporter |
| `/admin/users` | Admin only | RBAC user management, session pruning & oversight controls |
| `/login`, `/register` | Public | Better Auth email/password sign-in and registration |

---

## ⚡ Quickstart

### 1. Install Dependencies
```bash
pnpm install
```

### 2. Configure `.env.local`
```env
# FastAPI Forensic Backend URL
NEXT_PUBLIC_API_URL=http://127.0.0.1:8000
NEXT_PUBLIC_APP_URL=http://localhost:3000

# PostgreSQL + Prisma (Required for Auth, Audit History, and Admin RBAC)
DATABASE_URL=postgresql://USER:PASSWORD@localhost:5432/civicaudit

# Better Auth (Generate with: openssl rand -hex 32)
BETTER_AUTH_SECRET=replace-with-a-strong-32-char-secret
BETTER_AUTH_URL=http://localhost:3000

# Local Dev ONLY — keep unset/false in production!
NEXT_PUBLIC_LOCAL_BYPASS_AUTH=false

# Demo seeding guard (disabled in production unless explicitly true)
ENABLE_DEMO_SEED=false
```

### 3. Prepare Database & Prisma Client
```bash
pnpm exec prisma generate
pnpm exec prisma db push
```

### 4. Verify & Run
```bash
# Development server (http://localhost:3000)
pnpm run dev

# Verification & production build
npx tsc --noEmit
pnpm run lint
pnpm run build
pnpm run start
```

---

## 🔐 Security Notes

- API handlers (`/api/audits`, `/api/audits/[id]`, `/api/admin/*`, `/api/auth/set-role`) enforce Better Auth sessions and ownership/admin RBAC checks via Prisma.
- `/api/auth/seed` is disabled in production (`NODE_ENV=production`) unless `ENABLE_DEMO_SEED=true`.
- Edge proxy (`src/proxy.ts`) checks session cookie presence; authoritative database session verification runs inside server API handlers.
- Always configure persistent `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_API_URL`, and `DATABASE_URL` in Vercel/production.

---

## 📜 License

Distributed under the **MIT License**. See [`LICENSE`](LICENSE).
