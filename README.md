# Naija Party Vendors

Public vendor directory and admin dashboard for event businesses in Nigeria. Built per the Software Design Document in `../docs`.

## Stack

- Next.js (App Router) + TypeScript
- Tailwind CSS
- PostgreSQL + Prisma 7
- Vitest

## Prerequisites

- Docker Desktop (recommended), or Node.js 20+ with a local PostgreSQL 16

## Run with Docker (app + database)

1. Copy environment values:

   ```bash
   cp .env.example .env
   ```

2. Start Postgres and the Next.js app:

   ```bash
   docker compose up --build
   ```

   The `web` container waits for Postgres, runs migrations + seed, then starts `next dev` with hot reload. Source is mounted from your machine.

Open [http://localhost:3000](http://localhost:3000).

Useful Compose commands:

```bash
docker compose up --build -d   # detached
docker compose logs -f web     # app logs
docker compose down            # stop containers
```

### Optional: Axiom logs

App logs are JSON on stdout. To ship the `web` container to [Axiom](https://app.axiom.co) (free Personal tier):

1. Create a dataset and an ingest API token in Axiom.
2. Set `AXIOM_TOKEN` and `AXIOM_DATASET` in `.env` (see `.env.example`).
3. Start with the profile:

   ```bash
   docker compose --profile axiom up -d
   ```

Query in Axiom by `level`, `msg`, `requestId`, etc. Admin → Audit trail stays the source of truth for who changed business data.

### Production-style image

```bash
docker compose build --build-arg …   # or:
docker build --target production -t naija-party-vendors .
```

The Compose `web` service uses the `development` target by default. Switch `target: production` in `docker-compose.yml` when you want the built image.

## Run on the host (optional)

1. `cp .env.example .env` — keep `DATABASE_URL` on `localhost:5432`
2. `docker compose up -d db` — database only
3. `npm install && npx prisma generate && npx prisma migrate deploy && npm run db:seed`
4. `npm run dev`

## Useful URLs

| URL | Purpose |
| --- | --- |
| `/` | Public home (stub) |
| `/vendors` | Vendor directory (stub) |
| `/register` | List your business (stub) |
| `/about` | About (stub) |
| `/admin/login` | Admin sign-in (stub) |
| `/admin` | Admin overview (stub) |
| `/api/health` | Health check `{ ok: true }` |

## Scripts

| Script | Purpose |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` | Production build |
| `npm run lint` | ESLint |
| `npm run format` | Prettier |
| `npm test` | Vitest unit tests |
| `npm run db:migrate` | Create/apply migrations (dev) |
| `npm run db:seed` | Seed Super Admin + starter categories |
| `npm run db:studio` | Prisma Studio |

## Project layout

```text
src/
  app/(public)/     Public pages
  app/admin/        Admin login + dashboard
  components/       Public, admin, and UI stubs
  lib/              Shared helpers (auth, phone, search, …)
  server/           Database client
prisma/             Schema, migrations, seed
tests/              Unit tests
uploads/media/      Vendor images (gitignored contents)
```

## Notes

- Design screens in `../design_screens` guide look and feel; product rules follow `../docs/software-design-document.md`.
- `src/generated/prisma` is produced by `prisma generate` and is gitignored.
- Do not commit `.env`.
