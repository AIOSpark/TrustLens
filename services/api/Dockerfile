FROM node:20-slim AS builder

WORKDIR /app

# Install dependencies
COPY package.json package-lock.json ./
COPY packages/contracts/package.json packages/contracts/
COPY packages/risk-engine/package.json packages/risk-engine/
COPY apps/mobile/package.json apps/mobile/

RUN npm ci --ignore-scripts

# Copy source and build
COPY . .
RUN npx tsc --noEmit --project services/api/tsconfig.json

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

# Copy built application
COPY --from=builder /app/services/api/dist ./dist
COPY --from=builder /app/services/api/package.json ./package.json
COPY --from=builder /app/services/api/package-lock.json ./package-lock.json
COPY --from=builder /app/services/api/node_modules ./node_modules
COPY --from=builder /app/packages/contracts/dist ./packages/contracts/dist
COPY --from=builder /app/packages/risk-engine/dist ./packages/risk-engine/dist

# Copy scripts
COPY --from=builder /app/services/api/scripts ./scripts

# Create non-root user ownership
RUN chown -R appuser:appuser /app

# Switch to non-root user
USER appuser

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
  CMD node -e "require('http').get('http://localhost:3000/api/v1/health', (r) => { process.exit(r.statusCode === 200 ? 0 : 1) }).on('error', () => process.exit(1))"

EXPOSE 3000

# Start command
CMD ["node", "dist/server.js"]
