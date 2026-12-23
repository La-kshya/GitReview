FROM node:20-alpine AS build
WORKDIR /app

COPY package.json package-lock.json ./
COPY backend/package.json ./backend/package.json
COPY frontend/package.json ./frontend/package.json
RUN npm ci --workspace=@gitreview/backend --workspace=@gitreview/frontend

COPY backend/tsconfig.json ./backend/tsconfig.json
COPY backend/src ./backend/src
COPY frontend/angular.json frontend/tsconfig.json frontend/tsconfig.app.json ./frontend/
COPY frontend/public ./frontend/public
COPY frontend/src ./frontend/src
RUN npm run build --workspace=@gitreview/backend \
    && npm run build --workspace=@gitreview/frontend

FROM node:20-alpine AS runtime
ENV NODE_ENV=production
WORKDIR /app

COPY package.json package-lock.json ./
COPY backend/package.json ./backend/package.json
COPY frontend/package.json ./frontend/package.json
RUN npm ci --omit=dev --workspace=@gitreview/backend && npm cache clean --force
COPY --from=build /app/backend/dist ./backend/dist
COPY --from=build /app/frontend/dist/gitreview-ai/browser ./frontend-dist

USER node
EXPOSE 3000
CMD ["node", "backend/dist/src/server.js"]
