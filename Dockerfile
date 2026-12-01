# Production image for Nepal News Live (Next.js standalone server).
#
#   docker build -t nepal-news-live --build-arg NEXT_PUBLIC_SITE_URL=https://your-site.example .
#   docker run -p 3000:3000 nepal-news-live
#
# Hosts such as Render pass the service's environment variables in as build
# args, so set NEXT_PUBLIC_SITE_URL there. The server listens on $PORT.

# ── 1. Install dependencies ────────────────────────────────────────────────
FROM node:26-slim AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

# ── 2. Build ───────────────────────────────────────────────────────────────
# Needs internet: next/font downloads the fonts and the build prerenders the
# front pages from the newsrooms' RSS feeds.
FROM node:26-slim AS build
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1 \
    BUILD_STANDALONE=1
# Used for canonical links, the sitemap and share previews.
ARG NEXT_PUBLIC_SITE_URL
ENV NEXT_PUBLIC_SITE_URL=${NEXT_PUBLIC_SITE_URL}
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

# ── 3. Run ─────────────────────────────────────────────────────────────────
FROM node:26-slim AS run
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    HOSTNAME=0.0.0.0 \
    PORT=3000

RUN groupadd --system --gid 1001 nodejs && useradd --system --uid 1001 --gid nodejs nextjs

# The standalone server plus the static files it serves. .next must be
# writable: cached pages and resized images are stored there at runtime.
COPY --from=build --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=build --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --from=build --chown=nextjs:nodejs /app/public ./public

USER nextjs
EXPOSE 3000
CMD ["node", "server.js"]
