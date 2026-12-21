FROM node:24-bookworm-slim AS build
WORKDIR /build
COPY package*.json ./
ENV ONNXRUNTIME_NODE_INSTALL=skip
RUN npm ci
COPY src ./src
COPY public ./public
COPY index.html ./
COPY scripts ./scripts
COPY models ./models
RUN npm run build && npm prune --omit=dev

FROM node:24-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /build/node_modules ./node_modules
COPY --from=build /build/dist ./dist
COPY package*.json ./
COPY --from=build /build/models ./models
COPY server ./server
USER node
EXPOSE 4317
CMD ["node","server/index.js"]
