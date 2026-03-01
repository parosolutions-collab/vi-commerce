# Vi-Commerce — Unified Multi-Store E-Commerce Platform

A production-ready, multi-store e-commerce platform built on **Medusa.js v2** and **Next.js 15**. One codebase, split Docker Compose files — deploy a single store for local dev or scale to multiple isolated stores sharing the same infrastructure.

### Tech Stack

| Layer | Technology |
|-------|-----------|
| **Backend** | [Medusa.js](https://medusajs.com/) 2.13 (Node.js 20, TypeScript, pnpm) |
| **Storefront** | [Next.js](https://nextjs.org/) 15 (React 19, Tailwind CSS, Turbopack) |
| **Database** | PostgreSQL 15 |
| **Cache** | Redis 7 |
| **Payments** | Stripe (via `@medusajs/payment-stripe`) |
| **Email** | Resend (optional) |
| **Containerization** | Docker + Docker Compose (Alpine-based multi-stage builds) |

### Key Features

- **Multi-store isolation** — each store gets its own database, containers, and volumes, controlled by a single `STORE_NAME` variable
- **Shared infrastructure** — all stores connect to one PostgreSQL and one Redis instance
- **Split compose files** — `infra/`, `vi-commerce/`, and `vi-commerce-storefront/` each have their own `docker-compose.yml`
- **Production-ready** — log rotation, health checks, resource limits, 127.0.0.1 port binding, Nginx reverse proxy support
- **Two deploy methods** — build on server or build locally and upload image tars

---

## Documentation Index

| Guide | When to use |
|-------|-------------|
| **This file (README)** | Local development setup, architecture overview, shared production ops (Nginx, backups, logs), troubleshooting |
| [UPSTREAM_SYNC.md](UPSTREAM_SYNC.md) | Creating a new store repo from the base repo, syncing upstream changes |
| [DEPLOY_SERVER_BUILD.md](DEPLOY_SERVER_BUILD.md) | Deploying to VPS by cloning repos and building on the server |
| [DEPLOY_LOCAL_BUILD.md](DEPLOY_LOCAL_BUILD.md) | Building Docker images locally and uploading to VPS (no build on server) |

### Which deploy method should I use?

- **Server-Build** ([DEPLOY_SERVER_BUILD.md](DEPLOY_SERVER_BUILD.md)): Simpler workflow. Clone repo on VPS, build there. Good when VPS has enough CPU/RAM for builds.
- **Local-Build** ([DEPLOY_LOCAL_BUILD.md](DEPLOY_LOCAL_BUILD.md)): Build on your dev machine, upload image tars. Good for low-resource VPS or when you want identical images across environments.

---

## Architecture

```
┌───────────────────────────────────────────────────────────┐
│  Server with Docker                                       │
│                                                           │
│  ┌───────────────────────────────────────────────────┐   │
│  │  Infrastructure (runs once)                       │   │
│  │  - vi-commerce-postgres (shared)                  │   │
│  │  - vi-commerce-redis (shared)                     │   │
│  └───────────────────────────────────────────────────┘   │
│                                                           │
│  ┌────────────────────────┐ ┌────────────────────────┐   │
│  │ Repo Clone 1 (store1)  │ │ Repo Clone 2 (store2)  │   │
│  ├────────────────────────┤ ├────────────────────────┤   │
│  │ .env:                  │ │ .env:                  │   │
│  │ STORE_NAME=store1      │ │ STORE_NAME=store2      │   │
│  │ PORTS=9001/8001        │ │ PORTS=9002/8002        │   │
│  ├────────────────────────┤ ├────────────────────────┤   │
│  │ Containers:            │ │ Containers:            │   │
│  │ • store1-backend       │ │ • store2-backend       │   │
│  │ • store1-storefront    │ │ • store2-storefront    │   │
│  └────────────────────────┘ └────────────────────────┘   │
└───────────────────────────────────────────────────────────┘
```

### How `STORE_NAME` Works

The `STORE_NAME` variable in `.env` controls:
- Database name: `store1`, `store2`, `store3`
- Container names: `store1-backend`, `store2-backend`
- Static file volumes: `store1-static`, `store2-static`
- Redis key prefixes: `store1:*`, `store2:*`

All stores share the **same PostgreSQL and Redis** instances.

### Compose File Layout

- `infra/docker-compose.yml` — shared infrastructure (PostgreSQL + Redis)
- `vi-commerce/docker-compose.yml` — backend service
- `vi-commerce-storefront/docker-compose.yml` — storefront service

---

## Local Development with Docker

**Prerequisites:** Docker, Docker Compose, Git, pnpm

### Step 1: Clone and Generate Secrets

```bash
git clone <your-repo-url>
cd vi-commerce

# Generate secure secrets (REQUIRED!)
# Use hex encoding (avoid base64 as /+= break connection URLs)
openssl rand -hex 32  # Run 3 times, one for each secret below
# Windows: node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### Step 2: Start Infrastructure

```bash
cp infra/.env.example infra/.env
nano infra/.env
# Set: POSTGRES_PASSWORD=<generated secret>

docker compose -f infra/docker-compose.yml up -d
```

### Step 3: Install, Configure, and Start Backend

```bash
# Regenerate lockfile (required after fresh clone)
cd vi-commerce && pnpm install

# Configure env
cp .env.example .env
nano .env
# Set:
#   POSTGRES_PASSWORD=<same as infra>
#   JWT_SECRET=<generated secret>
#   COOKIE_SECRET=<generated secret>
#   NODE_ENV=production  (keep this even for local dev)
#   MINIO_ENDPOINT=      (empty if not using S3)
#   MINIO_ACCESS_KEY=    (empty if not using S3)
#   MINIO_SECRET_KEY=    (empty if not using S3)

# Build and start (database + migrations happen automatically)
docker compose up -d --build

# Monitor logs — wait for "Starting Medusa server", then Ctrl+C
docker compose logs -f backend
cd ..
```

### Step 4: Seed Data and Create Admin User

```bash
cd vi-commerce
docker compose exec backend sh -c "cd /app/.medusa/server && /app/node_modules/.bin/medusa exec ./src/scripts/seed.js"
docker compose exec backend sh -c "cd /app/.medusa/server && /app/node_modules/.bin/medusa user --email admin@test.com --password password123"
cd ..
```

### Step 5: Get Publishable Key

1. Open admin dashboard: http://localhost:9000/app
2. Login with `admin@test.com` / `password123`
3. Navigate to: Settings → Publishable API Keys
4. Copy the key (starts with `pk_`)

### Step 6: Install, Configure, and Start Storefront

```bash
# Regenerate lockfile (required after fresh clone)
cd vi-commerce-storefront && pnpm install

# Configure env
cp .env.example .env
nano .env
# Set: NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY=pk_xxxxxxxxxxxxx
# Other defaults are fine for local dev

# Build and start
docker compose up -d --build storefront
docker compose logs -f storefront
cd ..
```

### Step 7: Access Your Store

- **Admin Dashboard**: http://localhost:9000/app
- **Storefront**: http://localhost:8000

---

## Local Development (pnpm dev)

For active development with hot-reload and better debugging, run the backend and storefront outside Docker using `pnpm dev`. Infrastructure (PostgreSQL + Redis) still runs in Docker.

**Prerequisites:** Docker, Git, pnpm, Node.js 20+

### Step 1: Start Infrastructure

```bash
cp infra/.env.example infra/.env
nano infra/.env
# Set: POSTGRES_PASSWORD=<generated secret>

docker compose -f infra/docker-compose.yml up -d
```

### Step 2: Setup and Start Backend

```bash
cd vi-commerce && pnpm install

cp .env.example .env
nano .env
# Set:
#   POSTGRES_PASSWORD=<same as infra>
#   JWT_SECRET=<generated secret>
#   COOKIE_SECRET=<generated secret>
#   DATABASE_URL=postgres://vicommerce:<your-password>@localhost:5432/vi-commerce?sslmode=disable
#   REDIS_URL=redis://localhost:6379
#   MEDUSA_BACKEND_URL=http://localhost:9000  (keep as localhost, not host.docker.internal)

# Create the database (required before first run — Docker compose does this automatically, pnpm dev does not)
docker exec vi-commerce-postgres createdb -U vicommerce vi-commerce

pnpm dev
# Or start on a custom port (default is 9000):
# pnpm medusa develop -p 9001
# Wait for "Starting Medusa server" before proceeding
```

### Step 3: Seed Data and Create Admin User (first time only)

```bash
# In a new terminal, from vi-commerce/ directory
pnpm medusa exec ./src/scripts/seed.ts
pnpm medusa user --email admin@test.com --password password123
```

### Step 4: Get Publishable Key

1. Open admin dashboard: http://localhost:9000/app
2. Login with `admin@test.com` / `password123`
3. Navigate to: Settings → Publishable API Keys
4. Copy the key (starts with `pk_`)

### Step 5: Start Storefront

```bash
# In a new terminal
cd vi-commerce-storefront && pnpm install

cp .env.example .env
nano .env
# Set: NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY=pk_xxxxxxxxxxxxx
# Defaults are fine — URLs already point to localhost:9000

pnpm dev
# Or start on a custom port (default is 8000, hardcoded in package.json "dev" script):
# pnpm next dev --turbopack -p 8001
```

### Access

- **Admin Dashboard**: http://localhost:9000/app (hot-reload on backend changes)
- **Storefront**: http://localhost:8000 (Turbopack hot-reload)

> **Custom ports:** The backend defaults to port 9000 — use `pnpm medusa develop -p <port>` to change it. The storefront defaults to port 8000 (hardcoded in `package.json`) — use `pnpm next dev --turbopack -p <port>` to change it. When using custom ports, update `STORE_CORS`, `ADMIN_CORS`, and `AUTH_CORS` in `vi-commerce/.env`, and `NEXT_PUBLIC_MEDUSA_BACKEND_URL` / `MEDUSA_BACKEND_URL` in `vi-commerce-storefront/.env` to match.

---

## Production Operations

These sections apply to **both** deploy methods. See the deploy guides for the deployment steps themselves.

### Nginx Reverse Proxy

For production, use Nginx as a reverse proxy for SSL termination, security, and caching.

#### Install Nginx

```bash
sudo apt update && sudo apt install nginx
sudo systemctl start nginx && sudo systemctl enable nginx
```

#### Configure Nginx

```bash
# Copy example config (one per store)
sudo cp nginx.conf.example /etc/nginx/sites-available/vi-commerce-store1

# Edit with your domains and ports
sudo nano /etc/nginx/sites-available/vi-commerce-store1
# Key changes: server_name, upstream ports (127.0.0.1:9001, 127.0.0.1:8001)

# Enable and reload
sudo ln -s /etc/nginx/sites-available/vi-commerce-store1 /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
```

Example structure:
```
/etc/nginx/sites-available/
├── vi-commerce-store1  (admin-store1.com → localhost:9001, store1.com → localhost:8001)
├── vi-commerce-store2  (admin-store2.com → localhost:9002, store2.com → localhost:8002)
```

#### SSL with Let's Encrypt

```bash
sudo apt install certbot python3-certbot-nginx
sudo certbot --nginx -d admin-store1.yourdomain.com -d store1.yourdomain.com
```

After enabling SSL, update CORS/URL values in `vi-commerce/.env` and `vi-commerce-storefront/.env` to `https://`, then rebuild storefront (`NEXT_PUBLIC_*` changes require rebuild).

#### Firewall

```bash
sudo ufw allow 'Nginx Full'
# All services bind to 127.0.0.1 — not exposed to internet directly
```

### Database Backups

```bash
# Single store backup
docker exec vi-commerce-postgres pg_dump -U vicommerce store1 | gzip > backup-store1-$(date +%F-%H%M).sql.gz

# All databases
docker exec vi-commerce-postgres pg_dumpall -U vicommerce | gzip > backup-all-$(date +%F-%H%M).sql.gz
```

**Automated backup script** (save as `backup-db.sh`, run via cron):

```bash
#!/bin/bash
BACKUP_DIR="/backups/vi-commerce"
DATE=$(date +%Y%m%d_%H%M%S)
mkdir -p "$BACKUP_DIR"
docker exec vi-commerce-postgres pg_dumpall -U vicommerce | gzip > "$BACKUP_DIR/all-databases-$DATE.sql.gz"
find "$BACKUP_DIR" -name "*.sql.gz" -mtime +7 -delete
echo "Backup completed: all-databases-$DATE.sql.gz"
```

```bash
# Add to crontab (daily at 2 AM)
crontab -e
0 2 * * * /path/to/backup-db.sh >> /var/log/db-backup.log 2>&1
```

**Restore:**

```bash
# Single store
zcat backup-store1-20260208.sql.gz | docker exec -i vi-commerce-postgres psql -U vicommerce store1

# All databases (overwrites existing data!)
zcat backup-all-20260208.sql.gz | docker exec -i vi-commerce-postgres psql -U vicommerce
```

### Volume Backups (Static Files)

```bash
# Backup
docker run --rm -v store1-static:/data -v $(pwd):/backup alpine tar czf /backup/store1-static-$(date +%Y%m%d).tar.gz -C /data .

# Restore
docker run --rm -v store1-static:/data -v $(pwd):/backup alpine sh -c "cd /data && tar xzf /backup/store1-static-20260208.tar.gz"
```

### Log Rotation

All containers are configured with automatic log rotation (already set in all compose files):

```yaml
x-logging: &default-logging
  driver: "json-file"
  options:
    max-size: "10m"
    max-file: "3"
    compress: "true"
```

Max ~30MB logs per container.

### Disk Space Management

```bash
df -h                      # Overall disk space
docker system df           # Docker disk usage
docker system df -v        # Volume sizes
docker image prune -a      # Remove unused images
docker container prune     # Remove stopped containers
```

---

## Reference

### Port Planning

| Store | Backend | Storefront | Database Name |
|-------|---------|------------|---------------|
| Dev   | 9000    | 8000       | vi-commerce   |
| Store1| 9001    | 8001       | store1        |
| Store2| 9002    | 8002       | store2        |
| Store3| 9003    | 8003       | store3        |

### CORS Configuration for Production

CORS origin matching is strict and includes the protocol. When behind HTTPS:

```env
# WRONG — will cause CORS errors
STORE_CORS=http://store1.yourdomain.com

# CORRECT
STORE_CORS=https://store1.yourdomain.com
ADMIN_CORS=https://admin-store1.yourdomain.com
AUTH_CORS=https://admin-store1.yourdomain.com,https://store1.yourdomain.com
```

### Important Rules

- Keep `POSTGRES_PASSWORD` identical across infra and all stores
- Use different `JWT_SECRET` and `COOKIE_SECRET` per store
- Infrastructure runs once, all stores connect to it
- Each store = separate repo clone with different `.env` files (in `vi-commerce/` and `vi-commerce-storefront/`)
- `NEXT_PUBLIC_*` env changes require storefront **rebuild**
- Backend env changes only require container **recreate**

### Split Compose Commands

```bash
# Infrastructure only
docker compose -f infra/docker-compose.yml up -d

# Backend only (run from vi-commerce/ directory)
cd vi-commerce && docker compose up -d && cd ..

# Storefront only (run from vi-commerce-storefront/ directory)
cd vi-commerce-storefront && docker compose up -d storefront && cd ..
```

### Managing Multiple Stores

```bash
# View all containers
docker ps

# Stop/start specific store
docker stop store1-backend store1-storefront
docker start store1-backend store1-storefront

# View logs
cd vi-commerce && docker compose logs -f backend && cd ..

# List all databases
docker exec vi-commerce-postgres psql -U vicommerce -d postgres -c "\l"
```

---

## Troubleshooting

### "Cannot install with frozen-lockfile"

Regenerate lockfiles locally before building:
```bash
cd vi-commerce && pnpm install && cd ..
cd vi-commerce-storefront && pnpm install && cd ..
```

### "Cannot start in production with default secrets"

Generate and set secure secrets in `vi-commerce/.env`:
```bash
openssl rand -hex 32  # Use for JWT_SECRET
openssl rand -hex 32  # Use for COOKIE_SECRET
# Windows: node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### Database connection failed (pnpm dev)

If you get `KnexTimeoutError` or "Pg connection failed" when running `pnpm dev`, the database likely doesn't exist yet. Docker compose auto-creates it, but `pnpm dev` does not:

```bash
# Create the database manually (replace vi-commerce with your STORE_NAME)
docker exec vi-commerce-postgres createdb -U vicommerce vi-commerce
```

Also verify `DATABASE_URL` and `REDIS_URL` in `vi-commerce/.env` use the correct ports (default: PostgreSQL `5432`, Redis `6379`).

### "Cannot find module 'ts-node'"

Set `NODE_ENV=production` in `vi-commerce/.env` (even for local development).

### MINIO Warnings

Set empty values in `vi-commerce/.env` if not using S3:
```env
MINIO_ENDPOINT=
MINIO_BUCKET=
MINIO_ACCESS_KEY=
MINIO_SECRET_KEY=
```

### Frontend Build Fails — "Cannot fetch from backend"

Backend must be running and healthy **before** building storefront:
```bash
cd vi-commerce && docker compose logs backend && cd ..
# Must show "Starting Medusa server" before building storefront
```

### Images Not Loading in Storefront

1. Check `MEDUSA_BACKEND_URL` is set correctly in `vi-commerce/.env`
2. Check `next.config.js` has the backend hostname in `remotePatterns`
3. Restart storefront after backend hostname changes

### Images Work in Storefront but Not When Opened Directly

Using `host.docker.internal` in production causes this. Update `MEDUSA_BACKEND_URL` in `vi-commerce/.env` to your actual domain or IP:
```env
MEDUSA_BACKEND_URL=https://api-store1.yourdomain.com  # or http://your-vps-ip:9001
```

`host.docker.internal` is only for local development.

### Port Already in Use

```bash
lsof -i :9000                 # Linux/Mac
netstat -ano | findstr :9000  # Windows
# Or change port in .env
```
