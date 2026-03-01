# Server-Build Deploy (Clone + Build on VPS)

> For architecture overview, port planning, Nginx, backups, and troubleshooting, see [README.md](README.md).
> For creating store repos from the base repo, see [UPSTREAM_SYNC.md](UPSTREAM_SYNC.md).
> For building locally and uploading images instead, see [DEPLOY_LOCAL_BUILD.md](DEPLOY_LOCAL_BUILD.md).

## When to Use This Method

- VPS has enough CPU/RAM to run `docker compose build`
- You want a simpler workflow (git pull + build on server)
- You don't need identical pre-built images across environments

---

## VPS Layout

```bash
/opt/vi-commerce/
  infra-repo/            # base repo clone (only used for infra/ folder)
    infra/
      .env
      docker-compose.yml
  store1/                # clone of store1 repo
  store2/                # clone of store2 repo
  backups/               # db/volume backups
```

One-time setup:
```bash
sudo mkdir -p /opt/vi-commerce/{store1,store2,backups}
sudo chown -R $USER:$USER /opt/vi-commerce
```

---

## Phase 1: Deploy (IP + Ports, No DNS Yet)

Access via VPS IP and unique ports:
- Store1: backend `http://<VPS_IP>:9001`, storefront `http://<VPS_IP>:8001`
- Store2: backend `http://<VPS_IP>:9002`, storefront `http://<VPS_IP>:8002`

### 1) Shared Infrastructure (run once)

Copy the `infra/` folder from the base repo to VPS, or clone the base repo and use its `infra/` directory:

```bash
cd /opt/vi-commerce
# Option A: clone base repo and use its infra/ folder
git clone <your-base-repo-url> infra-repo
# Option B: or just scp the infra/ folder from your local machine
# scp -r infra/ user@<VPS_IP>:/opt/vi-commerce/infra-repo/infra/

cd infra-repo
cp infra/.env.example infra/.env
nano infra/.env
# Set: POSTGRES_PASSWORD=<strong_secret>
# Keep bind IPs as 127.0.0.1

docker compose -f infra/docker-compose.yml up -d
docker ps
# Expected: vi-commerce-postgres, vi-commerce-redis
```

### 2) Deploy Store1

```bash
cd /opt/vi-commerce
git clone <STORE1_REPO_URL> store1
cd store1

# Regenerate lockfiles (required after clone)
cd vi-commerce && pnpm install && cd ..
cd vi-commerce-storefront && pnpm install && cd ..
```

**Backend env** (`vi-commerce/.env`):

```bash
cp vi-commerce/.env.example vi-commerce/.env
nano vi-commerce/.env
```

Set store1 backend values:
- `STORE_NAME=store1`
- `BACKEND_PORT=9001`
- `POSTGRES_PASSWORD=<same as infra>`
- `JWT_SECRET=<unique, generated with openssl rand -hex 32>`
- `COOKIE_SECRET=<unique, generated with openssl rand -hex 32>`
- `STORE_CORS=http://<VPS_IP>:8001`
- `ADMIN_CORS=http://<VPS_IP>:9001`
- `AUTH_CORS=http://<VPS_IP>:9001,http://<VPS_IP>:8001`
- `MEDUSA_ADMIN_BACKEND_URL=http://<VPS_IP>:9001`
- `MEDUSA_BACKEND_URL=http://<VPS_IP>:9001`

**Build and start backend:**

```bash
cd vi-commerce
docker compose up -d --build backend
docker compose logs -f backend
# Wait for "Starting Medusa server", then Ctrl+C
```

**First-time bootstrap:**

```bash
docker compose exec backend sh -c "cd /app/.medusa/server && /app/node_modules/.bin/medusa exec ./src/scripts/seed.js"
docker compose exec backend sh -c "cd /app/.medusa/server && /app/node_modules/.bin/medusa user --email admin@store1.com --password <strong_password>"
cd ..
```

**Storefront env** (`vi-commerce-storefront/.env`):

```bash
cp vi-commerce-storefront/.env.example vi-commerce-storefront/.env
nano vi-commerce-storefront/.env
```

Set store1 storefront values:
- `STORE_NAME=store1`
- `STOREFRONT_PORT=8001`
- `BACKEND_PORT=9001`
- `NEXT_PUBLIC_BASE_URL=http://<VPS_IP>:8001`
- `NEXT_PUBLIC_MEDUSA_BACKEND_URL=http://<VPS_IP>:9001`
- `NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY=<from admin Settings → Publishable API Keys>`

**Build and start storefront:**

```bash
cd vi-commerce-storefront
docker compose up -d --build storefront
cd ..
```

### 3) Deploy Store2

Repeat the same steps in `/opt/vi-commerce/store2` with:
- `STORE_NAME=store2`
- Ports `9002` / `8002`
- CORS and URLs using `http://<VPS_IP>:9002` and `http://<VPS_IP>:8002`
- Different `JWT_SECRET` and `COOKIE_SECRET` from store1

---

## Phase 2: Move to DNS + Nginx + HTTPS

When ready:

1. Point DNS A records to VPS IP
2. Set up Nginx reverse proxy (see [README.md — Nginx Reverse Proxy](README.md#nginx-reverse-proxy))
3. Update `.env` URLs from `http://<VPS_IP>:...` to `https://yourdomain.com`
4. Recreate backend containers, **rebuild** storefront containers (NEXT_PUBLIC_* changed)

---

## Upgrade Workflow

### 1) Prepare release locally

In each store repo on your dev machine:

```bash
git checkout main
# Verify code, run tests/build
git push origin main
```

### 2) Backup before upgrading

```bash
mkdir -p /opt/vi-commerce/backups
docker exec vi-commerce-postgres pg_dump -U vicommerce store1 | gzip > /opt/vi-commerce/backups/store1-$(date +%F-%H%M).sql.gz
```

See [README.md — Database Backups](README.md#database-backups) for full backup procedures.

### 3) Deploy upgrades store-by-store

Always deploy store1 first, verify, then store2. No code edits on VPS.

```bash
cd /opt/vi-commerce/store1
git pull origin main

# Regenerate lockfiles if dependencies changed
cd vi-commerce && pnpm install && cd ..
cd vi-commerce-storefront && pnpm install && cd ..

# Rebuild and restart
cd vi-commerce
docker compose up -d --build backend
cd ../vi-commerce-storefront
docker compose up -d --build storefront
cd ..
```

Verify:

```bash
curl -f http://127.0.0.1:9001/health
curl -I http://127.0.0.1:8001
```

If healthy, repeat for store2.

### 4) Rollback

If a release fails:

```bash
cd /opt/vi-commerce/store1
git log --oneline -n 5
git checkout <PREVIOUS_COMMIT_SHA>

cd vi-commerce
docker compose up -d --build backend
cd ../vi-commerce-storefront
docker compose up -d --build storefront
cd ..
```

If migration/data problems occur, restore from database backups.

When ready to return to latest:

```bash
git checkout main
git pull origin main
```

---

## Operational Rules

- Keep `POSTGRES_PASSWORD` identical across infra and all stores
- Keep `JWT_SECRET` and `COOKIE_SECRET` unique per store
- Upgrade store1 first, then store2
- Record the deployed commit SHA per store for rollback tracking
- Keep VPS as deploy-only: no direct code edits on server
- Always backup before upgrading
