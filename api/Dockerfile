FROM node:22-alpine
WORKDIR /app
COPY package.json pnpm-lock.yaml ./
RUN corepack enable && pnpm install --prod --frozen-lockfile
COPY src ./src
COPY data ./data
COPY db ./db
ENV NODE_ENV=production
EXPOSE 4100
CMD ["node", "src/server.mjs"]
