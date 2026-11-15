FROM node:22-slim AS build
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY tsconfig.json ./
COPY src ./src
RUN npm run build

FROM node:22-slim
WORKDIR /app
ENV NODE_ENV=production
COPY package*.json ./
RUN apt-get update \
    && apt-get install -y --no-install-recommends proxychains4 shadowsocks-libev \
    && setcap -r /usr/bin/ss-local \
    && rm -rf /var/lib/apt/lists/* \
    && npm install --omit=dev
COPY --from=build /app/dist ./dist
COPY docker/entrypoint.sh /usr/local/bin/cove-entrypoint
RUN chmod 0755 /usr/local/bin/cove-entrypoint
EXPOSE 8787
ENTRYPOINT ["/usr/local/bin/cove-entrypoint"]
CMD ["node", "dist/src/server.js"]
