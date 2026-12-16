FROM node:22-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm test && npm run build

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production PORT=8080
COPY --from=build /app/dist ./dist
COPY --from=build /app/server.mjs ./
COPY --from=build /app/package.json ./
COPY --from=build /app/src/spec.js ./src/spec.js
USER node
EXPOSE 8080
CMD ["node", "server.mjs"]
