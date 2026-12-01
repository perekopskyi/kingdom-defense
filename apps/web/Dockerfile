# syntax=docker/dockerfile:1
# Build context: repository root (docker build -f apps/web/Dockerfile .)

# The build output is static files, so build natively on the build machine even when
# targeting another platform (and avoid building on CPUs without WebAssembly SIMD).
FROM --platform=$BUILDPLATFORM node:22-alpine AS build
RUN corepack enable
WORKDIR /repo
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
COPY packages/shared/package.json packages/shared/
RUN pnpm install --frozen-lockfile --filter "@kd/web..."
COPY tsconfig.base.json ./
COPY packages/shared packages/shared
COPY apps/web apps/web
RUN pnpm --filter @kd/web build

FROM nginxinc/nginx-unprivileged:1.27-alpine AS runtime
# API_UPSTREAM is substituted into the template by the nginx image's entrypoint.
ENV API_UPSTREAM=http://api:3000
COPY apps/web/nginx/default.conf.template /etc/nginx/templates/default.conf.template
COPY --from=build /repo/apps/web/dist /usr/share/nginx/html
EXPOSE 8080
HEALTHCHECK --interval=10s --timeout=3s --retries=3 \
  CMD wget -qO- http://127.0.0.1:8080/ >/dev/null || exit 1
