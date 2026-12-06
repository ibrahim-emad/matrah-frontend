# MATRAH demo: static Next.js export served by unprivileged nginx.
# Works with OpenShift's random user IDs (no root, port 8080).

# ---- build ---------------------------------------------------------------
FROM docker.io/library/node:22-bookworm-slim AS build
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1

COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

COPY . .
# Leave empty to serve from the root of the route; e.g. /matrah for a sub-path.
ARG BASE_PATH=""
ENV BASE_PATH=${BASE_PATH}
RUN npm run build

# ---- run -----------------------------------------------------------------
FROM docker.io/nginxinc/nginx-unprivileged:1.27-alpine
ARG BASE_PATH=""

COPY nginx/default.conf /etc/nginx/conf.d/default.conf
COPY nginx/headers.conf /etc/nginx/snippets/headers.conf
COPY --from=build /app/out /usr/share/nginx/html${BASE_PATH}

EXPOSE 8080
USER 101
