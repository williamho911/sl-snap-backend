ARG NODE_VERSION=22.21.1

# ---------------------------------- Build ---------------------------------- #
FROM node:$NODE_VERSION-alpine AS builder

RUN apk add --no-cache tzdata
ENV TZ=Asia/Hong_Kong

WORKDIR /usr/src/app

# Install build dependencies and setup Yarn 4
RUN apk update && apk add --no-cache g++ make python3 ca-certificates \
  && corepack enable \
  && corepack prepare yarn@4.4.0 --activate

# Copy Yarn config and lock files first for better layer caching
COPY package.json yarn.lock .yarnrc.yml ./
COPY .yarn .yarn

# Install dependencies
RUN yarn install --immutable

# Copy source code
COPY . .

# Build application
RUN yarn build:prod


# ---------------------------------- Deploy ---------------------------------- #
FROM node:$NODE_VERSION-alpine AS deploy

RUN apk add --no-cache tzdata
# ENV TZ=Asia/Hong_Kong

RUN addgroup -g 1001 -S nodejs \
  && adduser -S nestjs -u 1001

WORKDIR /usr/src/app

# Enable Yarn 4 in production stage
RUN corepack enable \
  && corepack prepare yarn@4.4.0 --activate

# Copy Yarn configuration
COPY --from=builder --chown=nestjs:nodejs /usr/src/app/.yarnrc.yml ./
COPY --from=builder --chown=nestjs:nodejs /usr/src/app/.yarn .yarn

# Copy package files and install production dependencies only
COPY --from=builder --chown=nestjs:nodejs /usr/src/app/package.json /usr/src/app/yarn.lock ./
RUN yarn workspaces focus --production && yarn cache clean

# Copy built application and necessary runtime files
COPY --from=builder --chown=nestjs:nodejs /usr/src/app/dist ./dist
COPY --from=builder --chown=nestjs:nodejs /usr/src/app/tsconfig.json ./
COPY --from=builder --chown=nestjs:nodejs /usr/src/app/tsconfig.build.json ./

# Copy source files needed at runtime (for migrations, etc.)
COPY --from=builder --chown=nestjs:nodejs /usr/src/app/src ./src

USER nestjs

CMD ["node", "dist/main.js"]
