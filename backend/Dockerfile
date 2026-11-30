FROM node:22-alpine AS builder

WORKDIR /app

# Build tools for native better-sqlite3 addon if prebuilt binary is unavailable
RUN apk add --no-cache python3 make g++

COPY package*.json ./
RUN npm install

COPY tsconfig.json ./
COPY src ./src

RUN npm run build && cp src/db/schema.sql dist/db/schema.sql

FROM node:22-alpine

WORKDIR /app

ENV NODE_ENV=production
ENV PORT=5001
ENV DATABASE_PATH=/app/data/bolkhata.sqlite

COPY --from=builder /app/package*.json ./
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/dist ./dist

RUN mkdir -p /app/data

EXPOSE 5001

CMD ["node", "dist/server.js"]
