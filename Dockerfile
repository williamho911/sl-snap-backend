ARG NODE_VERSION=22.11.0

FROM node:$NODE_VERSION-alpine AS builder

WORKDIR /usr/src/app

RUN apk update && apk add --no-cache g++ make python3 ca-certificates \
  && corepack enable \
  && corepack prepare yarn@4.4.0 --activate
COPY package*.json yarn.lock /tmp/app/
RUN npm install -g @nestjs/cli typescript ts-node
RUN cd /tmp/app && yarn install --frozen-lockfile
COPY . /usr/src/app
RUN cp -a /tmp/app/node_modules /usr/src/app
RUN yarn build:prod


# ---------------------------------- Deploy ---------------------------------- #
FROM node:$NODE_VERSION-alpine as deploy

RUN addgroup -g 1001 -S nodejs
RUN adduser -S nestjs -u 1001

WORKDIR /app
COPY --from=builder --chown=nestjs:nodejs /app/yarn.lock /app/
COPY --from=builder --chown=nestjs:nodejs /app/package*.json /app/
COPY --from=builder --chown=nestjs:nodejs /app/tsconfig.json/ /app/
COPY --from=builder --chown=nestjs:nodejs /app/tsconfig.build.json/ /app/
COPY --from=builder --chown=nestjs:nodejs /app/dist/ /app/dist/
COPY --from=builder --chown=nestjs:nodejs /app/src/ /app/src/
COPY --from=builder --chown=nestjs:nodejs /app/node_modules/ /app/node_modules/

USER nestjs

CMD ["yarn", "start:prod"]
