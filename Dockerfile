ARG NODE_VERSION=22.11.0

FROM node:$NODE_VERSION-alpine AS base

WORKDIR /usr/src/app
#RUN adduser -S nestjs -u 1001 -G users
RUN apk update && apk add --no-cache g++ make python3 ca-certificates \
  && corepack enable \
  && corepack prepare yarn@4.4.0 --activate
RUN apk add --no-cache bash
#RUN chown -R nestjs:users /usr/src/app

FROM base AS builder

COPY package*.json yarn.lock /tmp/app/
RUN npm install -g @nestjs/cli typescript ts-node
RUN cd /tmp/app && yarn install --frozen-lockfile

COPY . /usr/src/app
RUN cp -a /tmp/app/node_modules /usr/src/app

#USER nestjs

RUN yarn build:prod

FROM builder AS deploy

WORKDIR /usr/src/app
#USER root
#COPY certs/ /usr/local/share/ca-certificates/
#ENV NODE_EXTRA_CA_CERTS=/usr/local/share/ca-certificates/ap-southeast-1-bundle.pem
#RUN update-ca-certificates
#USER nestjs
CMD ["yarn", "start:prod"]
