# One file, two images: `api` runs the server, `web` serves the built page.
FROM node:24-alpine AS base
WORKDIR /app
COPY package.json package-lock.json ./

# Both images start from this one download: two at once made npm lose connections.
FROM base AS dependencies
# --ignore-scripts: the Git hooks that `prepare` installs are useless in an image.
RUN npm ci --ignore-scripts

FROM dependencies AS build
COPY index.html vite.config.js ./
COPY public ./public
COPY src ./src
RUN npm run build

FROM dependencies AS production-dependencies
RUN npm prune --omit=dev --ignore-scripts

FROM base AS api
ENV NODE_ENV=production
COPY --from=production-dependencies /app/node_modules ./node_modules
COPY src ./src
COPY server ./server
USER node
EXPOSE 3000
CMD ["node", "server/main.js"]

FROM nginxinc/nginx-unprivileged:stable-alpine AS web
COPY deploy/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 8080
