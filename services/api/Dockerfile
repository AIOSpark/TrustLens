FROM node:20-slim AS builder

WORKDIR /app

# Workspace manifests first, so the dependency install is cached.
COPY package.json package-lock.json ./
COPY apps/mobile/package.json apps/mobile/
COPY apps/web/package.json apps/web/
COPY services/api/package.json services/api/
COPY packages/contracts/package.json packages/contracts/
COPY packages/risk-engine/package.json packages/risk-engine/
COPY packages/shared-types/package.json packages/shared-types/
COPY packages/prompt-library/package.json packages/prompt-library/

# Scripts must run: argon2 and similar packages need their install step.
RUN npm ci

# Copy source and compile TypeScript (workspace packages first, then the API).
COPY . .
RUN npm run build --workspace=packages/contracts --workspace=packages/risk-engine --workspace=services/api

# The workspace packages point "main" at their TypeScript sources. Repoint them
# at the compiled files, because node cannot load .ts files at runtime.
RUN node -e "const fs = require('fs'); for (const dir of ['packages/contracts', 'packages/risk-engine']) { const file = dir + '/package.json'; const pkg = JSON.parse(fs.readFileSync(file, 'utf8')); pkg.main = 'dist/index.js'; pkg.types = 'dist/index.d.ts'; fs.writeFileSync(file, JSON.stringify(pkg, null, 2) + '\n'); }"

# Production image
FROM node:20-slim

# Create non-root user
RUN groupadd -r appuser && useradd -r -g appuser -d /app -s /sbin/nologin appuser

WORKDIR /app

# Install OCR engine (tesseract) and PDF tools
RUN apt-get update && apt-get install -y --no-install-recommends \
    tesseract-ocr \
    tesseract-ocr-eng \
    poppler-utils \
    imagemagick \
    && rm -rf /var/lib/apt/lists/* \
    && apt-get clean

# Compiled API and its dependencies
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/services/api/package.json ./package.json
COPY --from=builder /app/services/api/package-lock.json ./package-lock.json
COPY --from=builder /app/services/api/dist ./dist

# Compiled workspace packages. node_modules/@trustlens links point here.
COPY --from=builder /app/packages/contracts/package.json ./packages/contracts/package.json
COPY --from=builder /app/packages/contracts/dist ./packages/contracts/dist
COPY --from=builder /app/packages/risk-engine/package.json ./packages/risk-engine/package.json
COPY --from=builder /app/packages/risk-engine/dist ./packages/risk-engine/dist

# Copy scripts
COPY --from=builder /app/services/api/scripts ./scripts

# Create non-root user ownership
RUN chown -R appuser:appuser /app

# Switch to non-root user
USER appuser

# Health check. Render sets PORT; 3000 is the local default.
HEALTHCHECK --interval=30s --timeout=10s --start-period=10s --retries=3 \
  CMD node -e "const port = process.env.PORT || 3000; require('http').get({ host: '127.0.0.1', port, path: '/api/v1/health' }, (r) => { process.exit(r.statusCode === 200 ? 0 : 1); }).on('error', () => process.exit(1));"

EXPOSE 3000

# Start the compiled server, not the dev server.
CMD ["node", "dist/server.js"]
