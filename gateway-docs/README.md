# Gateway Docs

**Institutional Document Management System for Gateway Group of Institutions**

A production-ready, enterprise-grade web application for managing SOPs, Policies, MOUs, Notices,
Circulars, HR documents, Academic documents, Finance documents, NAAC/NBA/AICTE documents, and other
institutional PDFs — with role-based access control, full version history, QR codes, audit logging,
and notifications.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18 + TypeScript + Tailwind CSS + Vite |
| Backend | Node.js + Express.js + TypeScript |
| Database | PostgreSQL (Supabase-compatible) |
| ORM | Prisma |
| Auth | JWT (access + refresh) with Role-Based Access Control |
| Storage | Pluggable: Supabase Storage **or** local filesystem (LAN mode) — switched via one env var |
| Search | Full-text-style filtering across title, description, keywords, tags |
| QR Codes | Generated per document, linking to its public view page |

---

## Repository Structure

```
gateway-docs/
├── backend/                  # Express + TypeScript API
│   ├── prisma/
│   │   ├── schema.prisma     # Full data model
│   │   └── seed.ts           # Demo users, departments, categories
│   ├── src/
│   │   ├── config/           # env, prisma client, logger
│   │   ├── controllers/      # Route handlers
│   │   ├── middleware/       # auth, RBAC, validation, error handling, uploads
│   │   ├── routes/           # Express routers
│   │   ├── services/         # storage abstraction, audit, notifications, QR
│   │   ├── utils/            # jwt, password hashing, validators
│   │   ├── app.ts
│   │   └── server.ts
│   ├── Dockerfile
│   └── .env.example
├── frontend/                 # React + TypeScript SPA
│   ├── src/
│   │   ├── components/
│   │   ├── context/           # zustand auth store
│   │   ├── hooks/
│   │   ├── layouts/
│   │   ├── pages/
│   │   ├── services/          # axios API clients
│   │   └── types/
│   ├── Dockerfile
│   ├── nginx.conf
│   └── .env.example
├── docs/
│   ├── API.md
│   └── DEPLOYMENT.md
├── .github/workflows/
│   ├── ci.yml
│   └── deploy.yml
└── docker-compose.yml         # Full local/LAN stack (Postgres + backend + frontend)
```

---

## Core Features

1. **Secure login & RBAC** — Super Admin, Department Admin, Faculty, Student.
2. **Admin dashboard** with document counts, category/department breakdowns, and recent activity.
3. **Upload, edit, publish, archive, restore, and version** every document.
4. **Unlimited categories and departments**, including nested category hierarchies.
5. **Advanced search & filters** — text, category, department, status, tags.
6. **Full version history** for every document, with rollback.
7. **QR code** auto-generated per document, linking to its public view URL.
8. **Responsive UI** for desktop, tablet, and mobile.
9. **Audit trail** for logins, uploads, edits, publishes, archives, role changes, downloads.
10. **Notifications** delivered in-app when new documents are published, with optional email notifications via SMTP (any provider — Gmail, Office 365, SendGrid, Amazon SES, etc.) when `EMAIL_NOTIFICATIONS_ENABLED=true`.
11. **Environment-based configuration** — the same code runs on a campus LAN or the public internet,
    switched entirely through `.env` values (`STORAGE_PROVIDER=LOCAL|SUPABASE`).
12. **OCR-ready full-text search** — native PDF text layers are extracted and indexed automatically on
    upload; documents with no extractable text (i.e. scanned/image-only PDFs) are flagged `needsOcr`
    and surfaced on the dashboard for OCR follow-up, without any code changes required to plug in an
    OCR engine later (see `src/services/textExtraction.service.ts`).
13. **Bulk import tool** for migrating an existing folder-based document archive
    (`Department/Category/file.pdf`) straight into the system — see below.

---

## Quick Start (Docker)

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
docker compose up -d --build
docker compose exec backend npm run seed
```

Visit `http://localhost:5173`.

**Demo credentials** (change immediately after first login):

| Role | Email | Password |
|---|---|---|
| Super Admin | admin@gatewaygroup.edu.in | ChangeMe@123 |
| Department Admin | cse.admin@gatewaygroup.edu.in | ChangeMe@123 |
| Faculty | faculty@gatewaygroup.edu.in | ChangeMe@123 |
| Student | student@gatewaygroup.edu.in | ChangeMe@123 |

See [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md) for manual setup, Vercel/Railway/Supabase deployment,
and CI/CD configuration. See [`docs/API.md`](docs/API.md) for the full API reference.

---

## Migrating an Existing Document Archive

If you already have documents organized in folders on a shared drive or server, use the bulk
import tool instead of uploading one by one through the UI:

```bash
# Arrange your existing files as:
#   archive/
#     Computer Science & Engineering/
#       Notices/
#         exam-schedule-2026.pdf
#     Human Resources/
#       Policies/
#         leave-policy.pdf

cd backend
npm run bulk-import -- /path/to/archive --uploader=admin@gatewaygroup.edu.in --dry-run   # preview first
npm run bulk-import -- /path/to/archive --uploader=admin@gatewaygroup.edu.in             # import as DRAFT
npm run bulk-import -- /path/to/archive --uploader=admin@gatewaygroup.edu.in --publish   # import and publish immediately
```

Departments and categories are matched by name (case-insensitive) and auto-created if missing.
Each imported file gets full-text extraction, a QR code, and version 1 of its history, exactly as if
it had been uploaded through the web UI.

---

## Development Phases (as delivered)

- **Phase 1** — Data model (Prisma schema), auth & RBAC, environment/config architecture, pluggable storage layer.
- **Phase 2** — Document lifecycle: upload, versioning, publish/archive/restore, search, QR codes, notifications, audit logging.
- **Phase 3** — Admin surfaces: users, departments, categories, dashboard analytics, audit log viewer.
- **Phase 4** — Frontend application: responsive layout, all pages wired to the API, PDF viewer, RBAC-aware UI.
- **Phase 5** — DevOps: Dockerfiles, docker-compose, GitHub Actions CI/CD, deployment guide, seed data.

## License

Proprietary — Gateway Group of Institutions. All rights reserved.
