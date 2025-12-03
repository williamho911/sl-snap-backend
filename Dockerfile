ARG NODE_VERSION=22.21.1

# ---------------------------------- Build ---------------------------------- #
FROM node:$NODE_VERSION-alpine AS builder

RUN apk add --no-cache tzdata
# ENV TZ=Asia/Hong_Kong

WORKDIR /usr/src/app

# Install build dependencies and setup Yarn 4
RUN apk update && apk add --no-cache g++ make python3 ca-certificates \
  && corepack enable \
  && corepack prepare yarn@4.4.0 --activate

# Copy Yarn config and lock files first for better layer caching
COPY package.json yarn.lock .yarnrc.yml ./

# Install ALL dependencies (needed for build)
RUN yarn install --immutable

# Copy source code
COPY . .

# Build application
RUN yarn build:prod

# Remove dev dependencies after build, keeping only production dependencies
RUN yarn workspaces focus --all --production && yarn cache clean


# ---------------------------------- Deploy ---------------------------------- #
FROM node:$NODE_VERSION-alpine AS deploy

RUN apk add --no-cache tzdata
# ENV TZ=Asia/Hong_Kong

RUN addgroup -g 1001 -S nodejs \
  && adduser -S nestjs -u 1001

WORKDIR /usr/src/app

# Copy package files
COPY --from=builder --chown=nestjs:nodejs /usr/src/app/package.json /usr/src/app/yarn.lock ./

# Copy node_modules from builder (already contains all dependencies)
COPY --from=builder --chown=nestjs:nodejs /usr/src/app/node_modules ./node_modules

# Copy built application and necessary runtime files
COPY --from=builder --chown=nestjs:nodejs /usr/src/app/dist ./dist
COPY --from=builder --chown=nestjs:nodejs /usr/src/app/tsconfig.json ./
COPY --from=builder --chown=nestjs:nodejs /usr/src/app/tsconfig.build.json ./

# Copy source files needed at runtime (for migrations, etc.)
COPY --from=builder --chown=nestjs:nodejs /usr/src/app/src ./src

# Copy RDS certificates for SSL connections
COPY --from=builder --chown=nestjs:nodejs /usr/src/app/certs ./certs

USER nestjs

CMD ["node", "dist/main.js"]
