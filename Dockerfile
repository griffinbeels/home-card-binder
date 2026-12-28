FROM node:24-alpine
WORKDIR /app
COPY package.json package-lock.json LICENSE ./
RUN npm ci --omit=dev --ignore-scripts --no-audit --no-fund
COPY radiance-binder/ ./radiance-binder/
RUN mkdir -p radiance-binder/data && chown node:node radiance-binder/data
USER node
CMD ["node", "radiance-binder/server.mjs", "--container"]
