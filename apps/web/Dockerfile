FROM node:22-bookworm-slim AS deps
WORKDIR /app
COPY package.json package-lock.json* tsconfig.base.json ./
COPY apps/web/package.json apps/web/package.json
COPY packages/core/package.json packages/core/package.json
RUN npm install --include-workspace-root --workspace @peptidecheck/web --workspace @peptidecheck/core

FROM deps AS build
COPY packages/core packages/core
COPY apps/web apps/web
RUN npm -w @peptidecheck/web run build

FROM node:22-bookworm-slim AS runner
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /app/node_modules node_modules
COPY --from=build /app/package.json package.json
COPY --from=build /app/apps/web/node_modules apps/web/node_modules
COPY --from=build /app/packages/core packages/core
COPY --from=build /app/apps/web/dist apps/web/dist
EXPOSE 4321
CMD ["node", "apps/web/dist/server/entry.mjs"]
