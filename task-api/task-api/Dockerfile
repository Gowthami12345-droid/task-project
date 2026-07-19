# --- Task API (Express + Mongoose) ---
# Single-stage build: this is a plain Node server with no compile step.
FROM node:20-alpine

# Run as a non-root user for better container security.
RUN addgroup -S nodegroup && adduser -S nodeuser -G nodegroup

WORKDIR /usr/src/app

# Install dependencies first (better layer caching -- only re-runs npm ci
# when package*.json actually changes, not on every source edit).
COPY package*.json ./
RUN npm ci --omit=dev

# Now copy the rest of the source.
COPY . .

# Logs directory used by winston's file transports must be writable by the
# non-root user.
RUN mkdir -p logs && chown -R nodeuser:nodegroup /usr/src/app

USER nodeuser

ENV NODE_ENV=production
EXPOSE 3000

# Basic container health check hitting the app's own /health endpoint.
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "require('http').get('http://localhost:3000/health', res => process.exit(res.statusCode === 200 ? 0 : 1)).on('error', () => process.exit(1))"

CMD ["node", "src/server.js"]
