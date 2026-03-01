# Local-Build Deploy (Build Locally, Upload to VPS)

> For architecture overview, port planning, Nginx, backups, and troubleshooting, see [README.md](README.md).
> For creating store repos from the base repo, see [UPSTREAM_SYNC.md](UPSTREAM_SYNC.md).
> For building on the VPS instead, see [DEPLOY_SERVER_BUILD.md](DEPLOY_SERVER_BUILD.md).

## When to Use This Method

- VPS has limited CPU/RAM (can't handle Docker builds)
- You want identical pre-built images across environments
- You want faster deploys on VPS (no build step)

---

## Architecture Rules

- Shared infra (Postgres + Redis) runs once on VPS
- Each store repo deploys its own backend + storefront containers
- Backend env changes: recreate container (no rebuild needed)
- `NEXT_PUBLIC_*` changes: **rebuild storefront image** (baked in at build time)

---

## Paths

**Local machine:**
```
~/work/store1-repo/
~/work/store2-repo/
~/work/artifacts/
```

**VPS:**
```
/opt/vi-commerce/
  infra-repo/            # base repo clone (only used for infra/ folder)
    infra/
      .env
      docker-compose.yml
  store1/                # compose files + .env (no full repo needed)
    vi-commerce/
    vi-commerce-storefront/
  store2/
  artifacts/             # uploaded image tars
  backups/               # db/volume backups
```

One-time setup on VPS:
```bash
sudo mkdir -p /opt/vi-commerce/{store1/vi-commerce,store1/vi-commerce-storefront,store2/vi-commerce,store2/vi-commerce-storefront,artifacts,backups}
sudo chown -R $USER:$USER /opt/vi-commerce
```

---

## 1) One-Time VPS Infra Deploy

```bash
cd /opt/vi-commerce
# Clone base repo (only need the infra/ folder)
git clone <your-base-repo-url> infra-repo
# Or: scp -r infra/ user@<VPS_IP>:/opt/vi-commerce/infra-repo/infra/

cd infra-repo
cp infra/.env.example infra/.env
nano infra/.env
# Set: POSTGRES_PASSWORD=<strong_secret>

docker compose -f infra/docker-compose.yml up -d
# Expected: vi-commerce-postgres, vi-commerce-redis
```

---

## 2) Local Build (per store)

Run these for each store repo separately.

### 2.1 Set env before build

**Backend env** (`vi-commerce/.env`) — runtime public URLs:
- `MEDUSA_ADMIN_BACKEND_URL`
- `MEDUSA_BACKEND_URL`
- `STORE_CORS`, `ADMIN_CORS`, `AUTH_CORS`

**Storefront env** (`vi-commerce-storefront/.env`) — build-time public URLs:
- `NEXT_PUBLIC_BASE_URL`
- `NEXT_PUBLIC_MEDUSA_BACKEND_URL`
- `NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY`
- `NEXT_PUBLIC_STRIPE_KEY` (if used)

No DNS yet example (store1):
```env
NEXT_PUBLIC_BASE_URL=http://<VPS_IP>:8001
NEXT_PUBLIC_MEDUSA_BACKEND_URL=http://<VPS_IP>:9001
```

### 2.2 Regenerate lockfiles

```bash
cd ~/work/store1-repo/vi-commerce && pnpm install && cd ..
cd vi-commerce-storefront && pnpm install && cd ..
```

### 2.3 Build images locally

```bash
cd ~/work/store1-repo/vi-commerce
docker compose build backend

cd ../vi-commerce-storefront
docker compose build storefront
```

### 2.4 Export images to tar

Image names come from `STORE_NAME` in `vi-commerce/.env` (also set in `vi-commerce-storefront/.env`).

```bash
mkdir -p ~/work/artifacts
docker save -o ~/work/artifacts/store1-backend-prod.tar store1-backend:prod
docker save -o ~/work/artifacts/store1-storefront-prod.tar store1-storefront:prod
```

Repeat for store2 with `store2-backend:prod` / `store2-storefront:prod`.

### 2.5 Upload artifacts to VPS

```bash
scp ~/work/artifacts/store1-backend-prod.tar user@<VPS_IP>:/opt/vi-commerce/artifacts/
scp ~/work/artifacts/store1-storefront-prod.tar user@<VPS_IP>:/opt/vi-commerce/artifacts/
```

Also upload compose files and `.env` if this is the first deploy:
```bash
scp vi-commerce/docker-compose.yml user@<VPS_IP>:/opt/vi-commerce/store1/vi-commerce/
scp vi-commerce/.env user@<VPS_IP>:/opt/vi-commerce/store1/vi-commerce/
scp vi-commerce-storefront/docker-compose.yml user@<VPS_IP>:/opt/vi-commerce/store1/vi-commerce-storefront/
scp vi-commerce-storefront/.env user@<VPS_IP>:/opt/vi-commerce/store1/vi-commerce-storefront/
```

---

## 3) VPS Deploy (no build)

### 3.1 Load images

```bash
cd /opt/vi-commerce
docker load -i artifacts/store1-backend-prod.tar
docker load -i artifacts/store1-storefront-prod.tar
```

If `docker load` shows only an image ID (untagged), tag it manually:
```bash
docker tag <IMAGE_ID> store1-backend:prod
```

### 3.2 Recreate containers

```bash
cd /opt/vi-commerce/store1/vi-commerce
docker compose up -d --no-build backend

cd ../vi-commerce-storefront
docker compose up -d --no-build storefront
```

### 3.3 First-time bootstrap (first deploy only)

```bash
cd /opt/vi-commerce/store1/vi-commerce
docker compose exec backend sh -c "cd /app/.medusa/server && /app/node_modules/.bin/medusa exec ./src/scripts/seed.js"
docker compose exec backend sh -c "cd /app/.medusa/server && /app/node_modules/.bin/medusa user --email admin@store1.com --password <strong_password>"
```

Then get the publishable key from admin, update storefront `.env`, and rebuild storefront locally with the key.

### 3.4 Verify

```bash
curl -f http://127.0.0.1:9001/health
curl -I http://127.0.0.1:8001
docker ps --filter "name=store1-backend|store1-storefront"
```

Repeat for store2 with ports `9002/8002`.

---

## 4) Upgrade Flow

For each store:

### 4.1 Backup before upgrading

```bash
# On VPS
docker exec vi-commerce-postgres pg_dump -U vicommerce store1 | gzip > /opt/vi-commerce/backups/store1-$(date +%F-%H%M).sql.gz
```

See [README.md — Database Backups](README.md#database-backups) for full backup procedures.

### 4.2 Build and upload

On local machine:
```bash
git checkout main && git pull origin main

# Build, export, upload (same as Section 2)
cd vi-commerce && docker compose build backend && cd ..
cd vi-commerce-storefront && docker compose build storefront && cd ..

docker save -o ~/work/artifacts/store1-backend-prod.tar store1-backend:prod
docker save -o ~/work/artifacts/store1-storefront-prod.tar store1-storefront:prod

scp ~/work/artifacts/store1-*.tar user@<VPS_IP>:/opt/vi-commerce/artifacts/
```

### 4.3 Deploy on VPS

```bash
cd /opt/vi-commerce
docker load -i artifacts/store1-backend-prod.tar
docker load -i artifacts/store1-storefront-prod.tar

cd store1/vi-commerce
docker compose up -d --no-build backend
cd ../vi-commerce-storefront
docker compose up -d --no-build storefront
```

Verify store1 first, then deploy store2.

---

## 5) URL Changes and Rebuild Rules

| What changed | Action needed |
|---|---|
| Backend secret (`STRIPE_API_KEY`, etc.) | Recreate backend container (no rebuild) |
| Backend CORS/URL env | Recreate backend container (no rebuild) |
| `NEXT_PUBLIC_STRIPE_KEY` | **Rebuild** storefront image |
| `NEXT_PUBLIC_BASE_URL` or `NEXT_PUBLIC_MEDUSA_BACKEND_URL` | **Rebuild** storefront image |
| `NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY` | **Rebuild** storefront image |

---

## 6) Rollback

Keep previous tar files with versioned names for easy rollback.

**Artifact naming convention:**
```bash
# Current release
store1-backend-prod.tar
store1-storefront-prod.tar

# Before uploading new version, rename the old one
mv artifacts/store1-backend-prod.tar artifacts/store1-backend-prev.tar
mv artifacts/store1-storefront-prod.tar artifacts/store1-storefront-prev.tar
```

**To rollback:**
```bash
docker load -i artifacts/store1-backend-prev.tar
docker load -i artifacts/store1-storefront-prev.tar

cd /opt/vi-commerce/store1/vi-commerce
docker compose up -d --no-build backend
cd ../vi-commerce-storefront
docker compose up -d --no-build storefront
```

If migration/data problems occur, restore from database backups.

---

## 7) Platform Check

Local build architecture must match VPS architecture. If building on Apple Silicon (arm64) for an amd64 VPS:

```bash
export DOCKER_DEFAULT_PLATFORM=linux/amd64
```

Set this **before** running `docker compose build`.
