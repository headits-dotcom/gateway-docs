# Deployment Guide

Gateway Docs supports three deployment modes from the **same codebase**, switched purely by
environment variables:

1. **Campus LAN only** (no internet dependency) — PostgreSQL + local disk storage.
2. **Hybrid** — PostgreSQL on Supabase, files on local disk (or vice versa).
3. **Full internet deployment** — Vercel (frontend) + Railway/Render (backend) + Supabase (DB & storage).

---

## 1. Local / LAN Deployment (Docker Compose)

Best for a campus intranet with no external internet dependency.

```bash
git clone <your-repo-url> gateway-docs
cd gateway-docs
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env

# Edit backend/.env: set STORAGE_PROVIDER=LOCAL, generate strong JWT secrets
# Edit frontend/.env: set VITE_API_BASE_URL to the server's LAN IP, e.g.
#   VITE_API_BASE_URL=http://192.168.1.10:4000/api/v1

docker compose up -d --build
docker compose exec backend npm run seed
```

The app will be available at `http://<server-ip>:5173` to any device on the campus network.
Uploaded files persist in the `uploads_data` Docker volume.

To move to Supabase later, you only need to change environment variables — no code changes.

---

## 2. Manual (non-Docker) local setup

**Backend**
```bash
cd backend
cp .env.example .env      # edit DATABASE_URL, JWT secrets, STORAGE_PROVIDER
npm install
npm run prisma:migrate
npm run seed
npm run dev                # http://localhost:4000
```

**Frontend**
```bash
cd frontend
cp .env.example .env       # set VITE_API_BASE_URL
npm install
npm run dev                 # http://localhost:5173
```

---

## 3. Production Internet Deployment

### 3.1 Database & Storage — Supabase

1. Create a project at https://supabase.com.
2. Copy the **Connection string** (Settings → Database) into `DATABASE_URL` and `DIRECT_URL`.
3. Create a Storage bucket (e.g. `institutional-documents`), set it to public (or configure signed
   URLs if confidentiality requires it).
4. Copy the **Project URL** and **service_role key** (Settings → API) into `SUPABASE_URL` and
   `SUPABASE_SERVICE_ROLE_KEY`.
5. Set `STORAGE_PROVIDER=SUPABASE` and `SUPABASE_STORAGE_BUCKET=institutional-documents`.

### 3.2 Backend — Railway (or Render)

1. Push this repository to GitHub.
2. In Railway: **New Project → Deploy from GitHub Repo**, select the `backend` directory as root
   (Railway supports monorepos via the service's "Root Directory" setting).
3. Add all variables from `backend/.env.example` to the service's environment variables, using your
   Supabase connection string and credentials.
4. Railway will build using the provided `Dockerfile`, which runs `prisma migrate deploy` on start.
5. Note the generated public URL, e.g. `https://gateway-docs-backend.up.railway.app`.

Render alternative: create a **Web Service**, root directory `backend`, build command
`npm ci && npm run build && npx prisma generate`, start command
`npx prisma migrate deploy && npm start`.

### 3.3 Frontend — Vercel

1. In Vercel: **New Project**, import the same GitHub repo, set **Root Directory** to `frontend`.
2. Framework preset: Vite (auto-detected via `vercel.json`).
3. Add environment variable `VITE_API_BASE_URL` pointing to your Railway/Render backend URL, e.g.
   `https://gateway-docs-backend.up.railway.app/api/v1`.
4. Deploy. Vercel will give you a URL such as `https://gateway-docs.vercel.app`.
5. Back in the backend's environment variables, set `CORS_ORIGINS` and `APP_PUBLIC_URL` to this
   Vercel URL so CORS and QR codes point to the correct place.

### 3.4 GitHub Actions CI/CD

Two workflows are included:

- `.github/workflows/ci.yml` — runs on every push/PR: type-checks and builds both apps, and runs
  Prisma migrations against a throwaway Postgres service container.
- `.github/workflows/deploy.yml` — runs on push to `main`, deploying the backend to Railway and the
  frontend to Vercel, if the corresponding secrets are configured:
  - `RAILWAY_TOKEN`
  - `VERCEL_TOKEN`

Add these under **Repo Settings → Secrets and variables → Actions**.

---

## 4. Post-deployment checklist

- [ ] Change all default seeded passwords immediately (`ChangeMe@123`).
- [ ] Rotate `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` to strong random values in every environment.
- [ ] Set `CORS_ORIGINS` to your actual frontend domain (avoid `*` in production).
- [ ] Confirm `APP_PUBLIC_URL` matches your live frontend URL (used in QR codes and notification links).
- [ ] Enable HTTPS at your reverse proxy / hosting provider for both frontend and backend.
- [ ] Configure Supabase Storage bucket policies according to your confidentiality requirements.
- [ ] Set up periodic database backups (Supabase provides automatic backups on paid tiers).
