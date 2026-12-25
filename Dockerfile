# syntax=docker/dockerfile:1
# Two images from one file:
#   --target app   the admin API, the site publisher and database migrations (one image, three commands)
#   --target web   Caddy: serves the published site and the photo library, passes /api and /admin to the API
ARG NODE_IMAGE=node:22-alpine

# ---- Site and admin dependencies --------------------------------------------------
FROM ${NODE_IMAGE} AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm npm ci --no-audit --no-fund

# ---- The admin dashboard (static files the API serves at /admin/) -----------------
FROM deps AS admin
COPY tsconfig.json ./
COPY admin ./admin
COPY src ./src
RUN npm run build:admin

# ---- API dependencies and the generated database client --------------------------
FROM ${NODE_IMAGE} AS server-deps
# hadolint ignore=DL3018
RUN apk add --no-cache openssl
WORKDIR /app/server
COPY server/package.json server/package-lock.json ./
RUN --mount=type=cache,target=/root/.npm npm ci --no-audit --no-fund
COPY server/prisma ./prisma
COPY server/prisma.config.ts ./
# generate reads the schema only; the address is a placeholder the config insists on.
RUN DATABASE_URL=postgresql://build@localhost/build node_modules/.bin/prisma generate

# ---- Visitor location and network databases (DB-IP City Lite and ASN Lite, CC BY 4.0, credited in the dashboard)
FROM alpine:3.22 AS geo
# hadolint ignore=DL3018
RUN apk add --no-cache curl
# Empty means this month's files, or last month's while this month's are not out yet.
ARG DBIP_MONTH=
RUN set -eu; mkdir /out; \
    this=${DBIP_MONTH:-$(date -u +%Y-%m)}; \
    last=$(date -u -d "@$(( $(date -u +%s) - 32 * 86400 ))" +%Y-%m); \
    for db in city asn; do \
      for m in "$this" "$last"; do \
        if curl -fsSL --retry 3 "https://download.db-ip.com/free/dbip-$db-lite-$m.mmdb.gz" -o /tmp/$db.gz; then break; fi; \
      done; \
      gunzip -c /tmp/$db.gz > /out/dbip-$db-lite.mmdb; \
    done; \
    test "$(wc -c < /out/dbip-city-lite.mmdb)" -gt 10000000; \
    test "$(wc -c < /out/dbip-asn-lite.mmdb)" -gt 1000000

# ---- app: API, publisher, migrations ------------------------------------------------
FROM ${NODE_IMAGE} AS app
# Security fixes released since the base image was built. npm, npx and corepack are removed: nothing in
# this image uses them (the publisher runs vite through node), and their bundled packages carry advisories.
# hadolint ignore=DL3018
RUN apk upgrade --no-cache && apk add --no-cache openssl \
 && rm -rf /usr/local/lib/node_modules/npm /usr/local/lib/node_modules/corepack /usr/local/bin/npm /usr/local/bin/npx /usr/local/bin/corepack
WORKDIR /app
# The site source and its build tools: the publisher builds the site from them.
COPY --from=deps /app/node_modules ./node_modules
COPY package.json package-lock.json index.html vite.config.ts tsconfig.json ./
COPY src ./src
COPY public ./public
COPY content ./content
COPY scripts ./scripts
# The API.
COPY --from=server-deps /app/server/node_modules ./server/node_modules
COPY server/package.json server/prisma.config.ts server/tsconfig.json ./server/
COPY server/prisma ./server/prisma
COPY server/src ./server/src
COPY --from=server-deps /app/server/src/generated ./server/src/generated
COPY --from=admin /app/dist-admin ./dist-admin
COPY --from=geo /out/ ./geo/
# Volumes: /site (published releases, shared with the web server) and /media (uploads and renders).
# The publisher works inside /site so a finished build moves into place with one rename.
RUN mkdir -p /site /media && chown node:node /site /media

ARG CODE_VERSION=dev
ARG VCS_REF=unknown
LABEL org.opencontainers.image.title="GAAP admin" \
      org.opencontainers.image.description="GAAP admin API, visit counter and site publisher" \
      org.opencontainers.image.source="https://github.com/saryXXX/AUtomated_doors" \
      org.opencontainers.image.revision="${VCS_REF}"
ENV NODE_ENV=production \
    PORT=8787 \
    SITE_SOURCE=/app \
    SITE_DIR=/site \
    WORK_DIR=/site/.work \
    MEDIA_DIR=/media \
    ADMIN_DIR=/app/dist-admin \
    GEO_DB=/app/geo/dbip-city-lite.mmdb \
    ASN_DB=/app/geo/dbip-asn-lite.mmdb \
    CODE_VERSION=${CODE_VERSION}
USER 1000:1000
WORKDIR /app/server
EXPOSE 8787
# Other commands from the same image:
#   node_modules/.bin/prisma migrate deploy      apply database migrations
#   node src/publisher.ts                        the site publisher
#   node src/cli.ts create-user ...              account tasks
CMD ["node", "src/main.ts"]

# ---- Caddy, compiled here with the current Go release and patched libraries --------
# Bump the --replace versions when the CI vulnerability scan names a newer fix.
FROM golang:1.27-alpine AS caddy
ARG CADDY_VERSION=v2.11.9
ARG XCADDY_VERSION=v0.4.7
# hadolint ignore=DL3018
RUN apk add --no-cache mailcap \
 && go install github.com/caddyserver/xcaddy/cmd/xcaddy@${XCADDY_VERSION}
RUN --mount=type=cache,target=/go/pkg/mod --mount=type=cache,target=/root/.cache/go-build \
    CGO_ENABLED=0 xcaddy build ${CADDY_VERSION} --output /out/caddy \
      --replace golang.org/x/net=golang.org/x/net@v0.64.0 \
      --replace github.com/klauspost/compress=github.com/klauspost/compress@v1.20.2
COPY deploy/caddy/Caddyfile deploy/caddy/site.caddy /etc/caddy/
RUN /out/caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile \
 && mkdir -p /out/data /out/config

# ---- web: no shell, no package manager, nothing but the server and the photo library ---
FROM gcr.io/distroless/static-debian13:nonroot AS web
COPY --from=caddy /out/caddy /usr/bin/caddy
COPY --from=caddy /etc/mime.types /etc/mime.types
COPY --from=caddy --chown=10001:10001 /out/data /data
COPY --from=caddy --chown=10001:10001 /out/config /config
COPY deploy/caddy/Caddyfile deploy/caddy/site.caddy /etc/caddy/
# The films and photos that ship with the code. Releases leave them out, so a publish writes 1 MB, not 95.
COPY public/media /static/media

ARG VCS_REF=unknown
LABEL org.opencontainers.image.title="GAAP website" \
      org.opencontainers.image.description="GAAP Portes Automatiques website, served by Caddy" \
      org.opencontainers.image.source="https://github.com/saryXXX/AUtomated_doors" \
      org.opencontainers.image.revision="${VCS_REF}"
ENV XDG_DATA_HOME=/data \
    XDG_CONFIG_HOME=/config \
    API_UPSTREAM=api:8787
USER 10001:10001
EXPOSE 8080
# Health is checked over HTTP at /healthz by Kubernetes (and Compose); the image has no shell to run a check in.
ENTRYPOINT ["/usr/bin/caddy"]
CMD ["run", "--config", "/etc/caddy/Caddyfile", "--adapter", "caddyfile"]
