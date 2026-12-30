# syntax=docker/dockerfile:1

FROM node:26.13.1-trixie-slim AS node
ENV FABULA_CATALOG_ROOT=/catalog FABULA_READER_ROOT=/reader
RUN install --directory --owner node --group node /reader

FROM node AS sources
COPY --from=ghcr.io/pnpm/pnpm:12.30.1 /opt/pnpm /opt/pnpm
RUN ln -s /opt/pnpm/pnpm /usr/local/bin/pnpm
WORKDIR /app
COPY --chmod=a+rX . .

FROM sources AS tools
RUN --mount=type=cache,id=pnpm,target=/var/cache/pnpm \
    pnpm install --store-dir /var/cache/pnpm --frozen-lockfile
USER node

FROM tools AS build
USER root
RUN pnpm --filter @fabula/web build

FROM sources AS worker
ENV NODE_ENV=production
RUN --mount=type=cache,id=pnpm,target=/var/cache/pnpm \
    pnpm install --store-dir /var/cache/pnpm --frozen-lockfile --prod \
    --filter "@fabula/reader-worker..."
WORKDIR /app/apps/reader-worker
USER node
CMD ["node", "--import", "tsx", "src/main.ts"]

FROM node AS web
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build /app/apps/web/.output .output
USER node
EXPOSE 3000
CMD ["node", ".output/server/index.mjs"]
