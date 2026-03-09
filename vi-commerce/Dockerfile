FROM node:20.20.1-alpine AS builder
RUN apk add --no-cache python3 make g++
WORKDIR /app

RUN corepack enable && corepack prepare pnpm@9.15.4 --activate

COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile

COPY . .
RUN pnpm medusa build

FROM node:20.20.1-alpine AS production
WORKDIR /app

RUN apk add --no-cache curl postgresql-client su-exec

RUN addgroup -g 1001 -S nodejs && adduser -S medusa -u 1001

RUN corepack enable && corepack prepare pnpm@9.15.4 --activate

# Copy and setup entrypoint script
COPY docker-entrypoint.sh /usr/local/bin/
RUN chmod +x /usr/local/bin/docker-entrypoint.sh

# Make /app writable (fast because /app is empty now)
RUN chown -R medusa:nodejs /app

COPY package.json pnpm-lock.yaml ./

RUN pnpm install --frozen-lockfile --prod \
  && pnpm store prune

COPY --from=builder --chown=medusa:nodejs /app/.medusa ./.medusa

# Create static directory for file uploads with correct ownership
RUN mkdir -p /app/.medusa/server/static && \
    chown -R medusa:nodejs /app/.medusa/server/static

EXPOSE 9000

HEALTHCHECK --interval=30s --timeout=10s --start-period=40s --retries=3 \
  CMD curl -fsS http://127.0.0.1:9000/health || exit 1

CMD ["docker-entrypoint.sh"]
