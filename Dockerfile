# ============================================================
# Stage 1: Base — shared node_modules and build tooling
# ============================================================
FROM node:20-alpine AS base

WORKDIR /app

COPY package*.json ./

# ============================================================
# Stage 2: Development — hot-reload, source maps, dev tools
# ============================================================
FROM base AS development

RUN npm ci

COPY . .

EXPOSE 3000

CMD ["npm", "run", "start:dev"]

# ============================================================
# Stage 3: Builder — compile TypeScript to JavaScript
# ============================================================
FROM base AS builder

RUN npm ci

COPY . .

RUN npm run build

# ============================================================
# Stage 4: Production — minimal image, only compiled output
#
# Multi-stage ensures the final image contains no TypeScript
# compiler, source files, or dev dependencies — keeping the
# attack surface and image size minimal.
# ============================================================
FROM node:20-alpine AS production

WORKDIR /app

# Install only production dependencies
COPY package*.json ./
RUN npm ci --omit=dev && npm cache clean --force

# Copy compiled output from the builder stage
COPY --from=builder /app/dist ./dist

# Run as a non-root user for security
RUN addgroup -S nestapp && adduser -S nestapp -G nestapp
USER nestapp

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=10s --start-period=30s --retries=3 \
  CMD wget -qO- http://localhost:3000 || exit 1

CMD ["node", "dist/main"]
