# --- Task Board frontend (React + Vite) ---
# Stage 1: build the static production bundle.
FROM node:20-alpine AS build

WORKDIR /usr/src/app

COPY package*.json ./
RUN npm ci

COPY . .

# Vite inlines VITE_* env vars into the JS bundle at BUILD time, not at
# container start time -- so this must be a build ARG, not a runtime
# environment variable. Override it with --build-arg when building the
# image (docker-compose.yml does this for you).
ARG VITE_API_BASE_URL=http://localhost:3000
ENV VITE_API_BASE_URL=$VITE_API_BASE_URL

RUN npm run build

# Stage 2: serve the built static files with a small Nginx image.
FROM nginx:1.27-alpine

COPY --from=build /usr/src/app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
  CMD wget -q -O /dev/null http://localhost:80/ || exit 1

CMD ["nginx", "-g", "daemon off;"]
