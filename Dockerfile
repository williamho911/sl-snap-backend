ARG NODE_VERSION=22.11.0

FROM node:$NODE_VERSION-alpine AS base

RUN apk add --no-cache bash
RUN yarn add -g @nestjs/cli typescript ts-node


FROM base AS builder

COPY package*.json yarn.lock /tmp/app/
RUN cd /tmp/app && yarn install --frozen-lockfile

COPY . /usr/src/app
RUN cp -a /tmp/app/node_modules /usr/src/app

WORKDIR /usr/src/app

RUN yarn build:prod

CMD ["yarn", "start:prod"]
