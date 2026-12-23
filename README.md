# 🏛️ CivicAudit AI — Next.js Frontend

> **Stack:** Next.js 16 (App Router) · React 19 · Tailwind CSS 4 · Better Auth · Prisma + PostgreSQL  
> **Architecture:** Decoupled Client-Server (Frontend `:3000` ↔ FastAPI Backend `:8000` — [CivicAudit-AI-Backend](https://github.com/TeamZulfikar/CivicAudit-AI-Backend))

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

# PostgreSQL + Prisma (Required for Auth, Audit History, and Admin RBAC)
DATABASE_URL=postgresql://USER:PASSWORD@localhost:5432/civicaudit

# Better Auth (Generate a strong random 32+ char secret for production)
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

### 4. Run Development or Production Build
```bash
# Development server (http://localhost:3000)
pnpm run dev

# Verification & production build
pnpm exec tsc --noEmit
pnpm run lint
pnpm run build
pnpm run start
```

---

## 🧭 Application Routes

| Route | Access | Purpose |
| :--- | :--- | :--- |
| `/` | Public | Overview landing page and navigation to docs & audit console |
| `/docs` | Public | Architecture, data flow, guardrails, token optimization & honest limitations |
| `/tribunal` | Authenticated | Live SSE audit console, file/text/sample upload, BDT/USD mode, multi-agent debate |
| `/audit/[id]` | Owner / Admin | Saved forensic audit dossier and markdown report viewer |
| `/admin/users` | Admin only | RBAC user management, session pruning, and telemetry console |
| `/login`, `/register` | Public | Better Auth email/password authentication |

---

## 🔐 Security Notes
- Server API routes (`/api/audits`, `/api/audits/[id]`, `/api/admin/*`, `/api/auth/set-role`) enforce Better Auth sessions and ownership/admin role checks via Prisma.
- `/api/auth/seed` is disabled in production (`NODE_ENV=production`) unless `ENABLE_DEMO_SEED=true`.
- Edge proxy (`src/proxy.ts`) checks cookie presence only; authoritative session verification runs inside API route handlers.
- Always configure a persistent `BETTER_AUTH_SECRET` in production so sessions survive server restarts.
