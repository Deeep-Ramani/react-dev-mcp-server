# Build stage
FROM node:22-alpine AS build
WORKDIR /app
COPY package*.json tsconfig.json ./
RUN npm ci
COPY src ./src
RUN npm run build

# Runtime stage: only production deps + compiled JS
FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production PORT=3333 PROJECT_ROOT=/workspace
COPY package*.json ./
RUN npm ci --omit=dev
COPY --from=build /app/dist ./dist
USER node
EXPOSE 3333
HEALTHCHECK CMD wget -qO- http://localhost:3333/health || exit 1
CMD ["node", "dist/index.js", "--http"]
