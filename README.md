# Sparkle Dance Studio, Nelamangala — Studio Management Platform

A complete, full-stack, responsive SaaS platform for managing dance studio operations: students, instructors, batches, attendance, timetables with conflict prevention, enquiry pipelines, events, student progress, announcements, gallery media, reporting (PDF & Excel), role-based access control, and a connected public studio website.

> **Scope Note:** This is strictly an operational and data management platform (zero payment gateways, billing, invoices, or fee tracking).

## Tech Stack
- **Frontend & Backend:** Next.js 16 (App Router, TypeScript)
- **Styling:** Tailwind CSS v4 + Inter & Poppins typography
- **ORM & Database:** Prisma ORM (`prisma/schema.prisma` for local SQLite; `prisma/schema.postgres.prisma` for PostgreSQL/Netlify)
- **Authentication & RBAC:** Signed HTTP-only JWT sessions (`jose`) + `bcryptjs` password hashing + Next.js `src/proxy.ts` route protection (`OWNER`, `INSTRUCTOR`, `PARENT_STUDENT`)
- **Charts & Exports:** Recharts, `jspdf` + `jspdf-autotable` (PDF), `xlsx` (Excel)
- **Media Storage:** Netlify Blobs (`studio-media` store served via `/api/media/[...key]`) in Netlify production, with automatic local `public/uploads/` fallback in development.

## Demo Login Credentials
| Role | Email | Password | Portal |
|---|---|---|---|
| **Owner / Admin** | `owner@danceflowpro.com` | `DanceFlow2026!` | `/dashboard` |
| **Instructor** | `elena@danceflowpro.com` | `Instructor2026!` | `/dashboard` |
| **Parent / Student** | `parent@danceflowpro.com` | `Student2026!` | `/portal` |

Demonstration records are tagged `isDemo = true` and can be cleared safely at any time from **Settings & Logs → Clear All Demo Records** without affecting real studio data.

## Local Setup
1. Install dependencies:
   ```bash
   npm install
   ```
2. Configure `.env`:
   ```env
   DATABASE_URL="file:./dev.db"
   AUTH_SECRET="replace-with-strong-random-secret"
   ```
3. Push database schema & seed demo data:
   ```bash
   npx prisma db push
   npx tsx prisma/seed.ts
   ```
4. Start the development server:
   ```bash
   npm run dev
   ```

## Deploying to Netlify (PostgreSQL + Netlify Blobs)
The repository includes `netlify.toml`, `prisma/schema.postgres.prisma`, and automatic **Netlify Blobs** media storage:

1. **Create a PostgreSQL database** (e.g., Netlify DB powered by Neon, Neon, or Supabase) and copy its connection string (`DATABASE_URL`).
2. **Push the PostgreSQL tables & initial data** once from your machine:
   ```powershell
   $env:DATABASE_URL="postgresql://YOUR_CLOUD_DB_URL"
   npx prisma db push --schema=prisma/schema.postgres.prisma
   npx tsx prisma/seed.ts
   ```
3. **Push to GitHub** and import the repository in **Netlify** (https://app.netlify.com).
   - `netlify.toml` automatically switches Prisma to `schema.postgres.prisma`, runs `npx prisma generate && npm run build`, and configures `@netlify/plugin-nextjs`.
4. **Set Environment Variables in Netlify** (**Site configuration → Environment variables**):
   - `DATABASE_URL` = your PostgreSQL connection string
   - `AUTH_SECRET` = a strong random 32+ character secret
5. **Deploy site** — uploaded photos and videos will automatically save to **Netlify Blobs** and serve via `/api/media/...`.
