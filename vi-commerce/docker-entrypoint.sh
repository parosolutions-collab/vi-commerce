#!/bin/sh
set -e

# Colors for output (use printf instead of echo for proper color rendering)
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

printf "${GREEN}==================================${NC}\n"
printf "${GREEN}Medusa Backend Startup${NC}\n"
printf "${GREEN}==================================${NC}\n"

# Security check for default secrets
if [ "$JWT_SECRET" = "supersecret" ] || [ "$COOKIE_SECRET" = "supersecret" ]; then
  echo ""
  printf "${RED}⚠️  WARNING: INSECURE CONFIGURATION DETECTED! ⚠️${NC}\n"
  printf "${RED}==================================${NC}\n"
  printf "${RED}You are using default secrets!${NC}\n"
  printf "${YELLOW}JWT_SECRET: $([ "$JWT_SECRET" = "supersecret" ] && echo "DEFAULT (INSECURE)" || echo "✓ Custom")${NC}\n"
  printf "${YELLOW}COOKIE_SECRET: $([ "$COOKIE_SECRET" = "supersecret" ] && echo "DEFAULT (INSECURE)" || echo "✓ Custom")${NC}\n"
  echo ""
  printf "${YELLOW}Generate secure secrets with:${NC}\n"
  printf "${YELLOW}  openssl rand -hex 32${NC}\n"
  printf "${RED}==================================${NC}\n"

  if [ "$NODE_ENV" = "production" ]; then
    printf "${RED}FATAL: Cannot start in production with default secrets!${NC}\n"
    printf "${RED}Update JWT_SECRET and COOKIE_SECRET in your .env file${NC}\n"
    exit 1
  else
    printf "${YELLOW}Continuing in development mode...${NC}\n"
    sleep 3
  fi
  echo ""
fi

# Extract database connection details from DATABASE_URL
# Format: postgres://user:password@host:port/database
DB_HOST=$(echo "$DATABASE_URL" | sed -n 's#.*@\([^:]*\):.*#\1#p')
DB_PORT=$(echo "$DATABASE_URL" | sed -n 's#.*:\([0-9]*\)/.*#\1#p')
DB_NAME=$(echo "$DATABASE_URL" | sed -n 's#.*/\([^?]*\).*#\1#p')
DB_USER=$(echo "$DATABASE_URL" | sed -n 's#.*://\([^:]*\):.*#\1#p')
DB_PASSWORD=$(echo "$DATABASE_URL" | sed -n 's#.*://[^:]*:\([^@]*\)@.*#\1#p')
DB_NAME_LITERAL=$(printf "%s" "$DB_NAME" | sed "s/'/''/g")
DB_NAME_IDENTIFIER=$(printf '%s' "$DB_NAME" | sed 's/"/""/g')

printf "${YELLOW}Checking database: ${DB_NAME}${NC}\n"

# Ensure static directory exists and has correct permissions
printf "${YELLOW}Setting up file storage directory...${NC}\n"
mkdir -p /app/.medusa/server/static
chown -R medusa:nodejs /app/.medusa/server/static
chmod -R 755 /app/.medusa/server/static
printf "${GREEN}File storage directory ready${NC}\n"

cd /app/.medusa/server

# Wait for database to be ready (with timeout - 3 minutes total)
printf "${YELLOW}Waiting for database connection...${NC}\n"
RETRIES=60
until PGPASSWORD="$DB_PASSWORD" psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "postgres" -c '\q' 2>/dev/null || [ $RETRIES -eq 0 ]; do
  echo "Waiting for postgres server, $((RETRIES--)) remaining attempts..."
  sleep 3
done

if [ $RETRIES -eq 0 ]; then
  printf "${RED}Failed to connect to database${NC}\n"
  exit 1
fi

printf "${GREEN}Database connection established${NC}\n"

# Check if database exists, if not create it
DB_EXISTS=$(PGPASSWORD="$DB_PASSWORD" psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "postgres" -tAc "SELECT 1 FROM pg_database WHERE datname='${DB_NAME_LITERAL}'")

if [ "$DB_EXISTS" != "1" ]; then
  printf "${YELLOW}Database '$DB_NAME' does not exist. Creating...${NC}\n"
  PGPASSWORD="$DB_PASSWORD" psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "postgres" -c "CREATE DATABASE \"${DB_NAME_IDENTIFIER}\""
  printf "${GREEN}Database created${NC}\n"
fi

# Check if database has been migrated (check for store table which is created by migrations)
TABLE_COUNT=$(PGPASSWORD="$DB_PASSWORD" psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" -tAc "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = 'public' AND table_type = 'BASE TABLE'")

if [ "$TABLE_COUNT" -eq "0" ]; then
  printf "${YELLOW}==================================${NC}\n"
  printf "${YELLOW}First run detected!${NC}\n"
  printf "${YELLOW}Running database migrations...${NC}\n"
  printf "${YELLOW}==================================${NC}\n"

  /app/node_modules/.bin/medusa db:migrate

  printf "${GREEN}==================================${NC}\n"
  printf "${GREEN}Migrations completed successfully!${NC}\n"
  printf "${GREEN}==================================${NC}\n"
else
  printf "${GREEN}Database already initialized (${TABLE_COUNT} tables found)${NC}\n"
  printf "${YELLOW}Skipping migrations. To run migrations manually, use:${NC}\n"
  printf "${YELLOW}  docker exec <container-name> /app/node_modules/.bin/medusa db:migrate${NC}\n"
fi

echo ""
printf "${GREEN}==================================${NC}\n"
printf "${GREEN}Starting Medusa server...${NC}\n"
printf "${GREEN}==================================${NC}\n"

# Start Medusa as medusa user
exec su-exec medusa:nodejs /app/node_modules/.bin/medusa start
