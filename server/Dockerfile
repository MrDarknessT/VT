FROM node:22-bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends openssl && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY package*.json ./
COPY prisma/schema.prisma ./prisma/schema.prisma
RUN npm ci && npx prisma generate
COPY prisma ./prisma
COPY src ./src
COPY scripts ./scripts
COPY openapi.yaml ./
RUN mkdir /data && chown node:node /data
USER node
ENV NODE_ENV=production DATABASE_URL=file:/data/blog.db PORT=5174
EXPOSE 5174
CMD ["sh","-c","node scripts/prepare-db.js && npx prisma migrate deploy && node prisma/seed.js && node src/server.js"]
