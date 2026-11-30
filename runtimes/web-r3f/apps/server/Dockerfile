# Build context is the repo root: the server needs the shared package and spec/.
FROM node:22-alpine AS base
RUN corepack enable
WORKDIR /app
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY runtimes/web-r3f/package.json runtimes/web-r3f/
COPY runtimes/web-r3f/apps/client/package.json runtimes/web-r3f/apps/client/
COPY runtimes/web-r3f/apps/server/package.json runtimes/web-r3f/apps/server/
COPY runtimes/web-r3f/packages/shared/package.json runtimes/web-r3f/packages/shared/

FROM base AS build
RUN pnpm install --frozen-lockfile --filter @teahouse/server...
COPY runtimes/web-r3f/packages/shared runtimes/web-r3f/packages/shared
COPY runtimes/web-r3f/apps/server runtimes/web-r3f/apps/server
RUN pnpm --filter @teahouse/server build

FROM base AS runtime
ENV NODE_ENV=production PORT=2567
RUN pnpm install --frozen-lockfile --prod --filter @teahouse/server...
# The shared package is TypeScript source, loaded through tsx at runtime.
COPY runtimes/web-r3f/packages/shared runtimes/web-r3f/packages/shared
COPY --from=build /app/runtimes/web-r3f/apps/server/dist runtimes/web-r3f/apps/server/dist
COPY spec spec
WORKDIR /app/runtimes/web-r3f/apps/server
USER node
EXPOSE 2567
CMD ["node", "--import", "tsx", "dist/index.js"]
