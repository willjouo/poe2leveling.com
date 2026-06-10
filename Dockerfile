FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY tsconfig.json ./
COPY scripts/ scripts/
COPY src/ src/
RUN npm run build-prod

FROM node:24-alpine
RUN apk upgrade --no-cache
WORKDIR /app

COPY package.json package-lock.json ./
# Only pino & pino-pretty are external; everything else is bundled by esbuild.
# npm ci --omit=dev installs them (along with unused prod deps, but it stays correct).
RUN npm ci --omit=dev && npm cache clean --force

# dist/ is self-contained: the build script copies data/ and views/ into it.
COPY --from=build /app/dist ./dist
RUN mkdir -p dist/data/logs && chown node:node dist/data/logs

# Run from dist/ so SourceManager finds data/ at process.cwd() == /app/dist
WORKDIR /app/dist
USER node
ENV NODE_ENV=production
EXPOSE 3000
CMD ["node", "server.min.js"]