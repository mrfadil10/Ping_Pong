# Frontend image, built from this repo (no third-party base image).
#   dev  (default in docker-compose.yml): Vite dev server, source mounted from ./frontend
#   prod (docker-compose.prod.yml): static build served by nginx

FROM node:18-bookworm-slim AS base
WORKDIR /home/frontend
RUN apt-get update && apt-get install -y --no-install-recommends openssl \
    && rm -rf /var/lib/apt/lists/*
COPY package.json package-lock.json ./
RUN npm ci
COPY index.html vite.config.js eslint.config.js ./
# Self-signed certificate for the hop from the WAF (nginx) to this container.
RUN mkdir -p ssl && openssl req -x509 -newkey rsa:2048 -nodes -days 365 \
    -keyout ssl/private.key -out ssl/certificate.crt -subj "/CN=react"

FROM base AS dev
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0", "--port", "5173"]

FROM base AS build
# The only value baked into the bundle: the public Google client ID for the sign-in button.
ARG VITE_GOOGLE_CLIENT_ID
ENV VITE_GOOGLE_CLIENT_ID=$VITE_GOOGLE_CLIENT_ID
COPY frontend ./src
RUN npm run build

FROM nginx:1.27-alpine AS prod
COPY --from=build /home/frontend/dist /usr/share/nginx/html
COPY --from=base /home/frontend/ssl /etc/nginx/ssl
COPY nginx-spa.conf /etc/nginx/conf.d/default.conf
EXPOSE 5173
