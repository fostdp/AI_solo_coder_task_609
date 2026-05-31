FROM node:20-alpine AS base
WORKDIR /app

FROM base AS deps
COPY package.json package-lock.json* ./
RUN npm ci

FROM base AS builder
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

FROM base AS runner
ENV NODE_ENV=production
ENV PORT=3002

COPY --from=deps /app/node_modules ./node_modules
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/server ./server
COPY --from=builder /app/package.json ./

RUN mkdir -p /app/data

EXPOSE 3002 5173

HEALTHCHECK --interval=30s --timeout=3s CMD curl -f http://localhost:3002/api/health || exit 1

CMD ["node", "--import", "tsx", "server/index.ts"]
