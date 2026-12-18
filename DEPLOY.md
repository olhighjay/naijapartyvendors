# Production deploy (Namecheap 1GB VPS + go54 + Cloudflare R2)

Native stack (no Docker on the VPS): **Node 20 + Postgres + Caddy**. Media lives on **Cloudflare R2**. Local/dev still uses Docker Compose.

## 1. Object storage (Tigris recommended — no card for private buckets)

Cloudflare R2 and some “make bucket public” flows require a payment method. You can keep the bucket **private**.

1. Create a [Tigris](https://www.tigrisdata.com) account and bucket (e.g. `naija-party-vendors`) — leave it **private**.
2. Create Access Key ID + Secret.
3. Note the S3 endpoint (often `https://fly.storage.tigris.dev`).
4. Do **not** set `S3_PUBLIC_BASE_URL`. The app serves media via `/api/media/...` → signed redirect to Tigris (files never live on the VPS disk).

## 2. DNS (go54)

Point the domain (and `www` if used) to the VPS:

| Type | Name | Value        |
| ---- | ---- | ------------ |
| A    | `@`  | VPS public IP |
| A    | `www`| VPS public IP |

Wait for propagation before expecting HTTPS.

## 3. Server bootstrap

SSH in as root, then:

```bash
# After cloning/copying the repo somewhere temporary, or curl the script:
bash deploy/setup-server.sh
```

Create the app DB user (adjust password):

```bash
sudo -u postgres psql <<'SQL'
CREATE USER naija WITH PASSWORD 'change-me-strong';
CREATE DATABASE naija_party_vendors OWNER naija;
GRANT ALL PRIVILEGES ON DATABASE naija_party_vendors TO naija;
SQL
```

Optional Postgres memory tuning for 1GB (`/etc/postgresql/*/main/postgresql.conf`):

```
shared_buffers = 128MB
work_mem = 4MB
maintenance_work_mem = 64MB
effective_cache_size = 256MB
```

Then `systemctl restart postgresql`.

## 4. App install

```bash
sudo mkdir -p /var/www/naija-party-vendors
sudo chown -R "$USER":www-data /var/www/naija-party-vendors
cd /var/www/naija-party-vendors
# git clone … .   OR rsync/scp the project here

cp .env.example .env
nano .env
```

Minimum production `.env`:

```bash
DATABASE_URL="postgresql://naija:change-me-strong@127.0.0.1:5432/naija_party_vendors?schema=public"
AUTH_SECRET="generate-a-long-random-string"
SESSION_SECRET="generate-another-long-random-string"
APP_URL="https://your.domain.com"
SEED_DEMO_DATA="false"
SEED_SUPER_ADMIN_EMAIL="you@example.com"
SEED_SUPER_ADMIN_PASSWORD="long-admin-password"
SEED_SUPER_ADMIN_NAME="Super Admin"

S3_ENDPOINT="https://fly.storage.tigris.dev"
S3_REGION="auto"
S3_ACCESS_KEY_ID="..."
S3_SECRET_ACCESS_KEY="..."
S3_BUCKET="naija-party-vendors"
# Leave unset for private bucket + signed /api/media URLs:
# S3_PUBLIC_BASE_URL=""

# Brevo free-tier SMTP (https://app.brevo.com → SMTP & API → SMTP)
SMTP_HOST="smtp-relay.brevo.com"
SMTP_PORT="587"
SMTP_USER="your-brevo-login-email"
SMTP_PASS="your-brevo-smtp-key"
SMTP_FROM="Naija Party Vendors <noreply@your.domain.com>"
```

### Email (Brevo)

1. Sign up at [Brevo](https://www.brevo.com) (free tier ≈ 300 emails/day).
2. **SMTP & API → SMTP**: create an SMTP key. Login is usually your Brevo account email (confirm in the dashboard).
3. **Senders**: verify `noreply@your.domain.com` (or the whole domain via DNS). Use that exact address in `SMTP_FROM`.
4. Put host/user/pass/from in `.env` as above. No code change — the app already uses nodemailer SMTP.
5. Restart the app after editing `.env` (`systemctl restart naija-party-vendors`).

Build and migrate:

```bash
npm ci
npx prisma generate
npx prisma migrate deploy
SEED_DEMO_DATA=false npx prisma db seed   # creates super admin only when demo off
npm run build
sudo chown -R www-data:www-data /var/www/naija-party-vendors
```

## 5. systemd + Caddy

```bash
sudo cp deploy/naija-party-vendors.service /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable --now naija-party-vendors

# Edit domain in Caddyfile first
sudo cp deploy/Caddyfile /etc/caddy/Caddyfile
sudo nano /etc/caddy/Caddyfile
sudo systemctl reload caddy
```

Check:

```bash
systemctl status naija-party-vendors
curl -I https://your.domain.com
```

Upload a vendor logo/photo and confirm the `storagePath` is an R2 URL (not `/uploads/...`).

## 6. Updates

```bash
cd /var/www/naija-party-vendors
git pull   # or rsync
npm ci
npx prisma generate
npx prisma migrate deploy
npm run build
sudo systemctl restart naija-party-vendors
```

## Notes

- Do **not** store media on the VPS disk when R2 env vars are set.
- Docker Compose remains for local development only.
- If RAM gets tight later, move Postgres to Neon free and keep Next on the VPS.
