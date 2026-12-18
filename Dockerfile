# syntax=docker/dockerfile:1
# ---------------------------------------------------------------- build
FROM node:22-alpine AS build
WORKDIR /app

COPY package.json package-lock.json* ./
COPY apps/phonebook/package.json apps/phonebook/
COPY server/package.json server/

RUN npm ci --workspaces --include-workspace-root

COPY apps ./apps
COPY server ./server
RUN npm run build

# ---------------------------------------------------------------- runtime
# Node slim, usuario no root. El backend sirve la API y el frontend ya
# construido. MongoDB NO va dentro de la imagen: es un servicio aparte
# (docker-compose), igual que en el despliegue real.
FROM node:22-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3001

COPY package.json package-lock.json* ./
COPY apps/phonebook/package.json apps/phonebook/
COPY server/package.json server/

RUN npm ci --omit=dev --workspaces --include-workspace-root && npm cache clean --force

COPY --from=build /app/apps/phonebook/dist apps/phonebook/dist
COPY server/src server/src
COPY server/mongo.js server/mongo.js

RUN useradd --system --uid 10001 --create-home appuser \
 && chown -R appuser:appuser /app
USER appuser

EXPOSE 3001

HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:3001/healthz').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "server/src/index.js"]
