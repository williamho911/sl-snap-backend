FROM node:20.17.0-alpine

RUN apk add --no-cache bash
RUN yarn add -g @nestjs/cli typescript ts-node

COPY package*.json /tmp/app/
RUN cd /tmp/app && yarn install

COPY . /usr/src/app
RUN cp -a /tmp/app/node_modules /usr/src/app

WORKDIR /usr/src/app
RUN if [ ! -f .env ]; then cp .env.example .env; fi
RUN yarn build:prod

RUN yarn start:prod
