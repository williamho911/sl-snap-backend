# CMRS AMA API — Developer quickstart

This repository runs a NestJS + TypeORM multi-tenant backend. The README below explains how to get a working local environment and the recommended migration/initialization order.

Note: the project uses a `dev` development branch as the main development target — switch to that branch before making changes.

## Prerequisites

- Node.js (the repo uses asdf for runtime management; see `.tool-versions` if present)
- Yarn
- Docker & docker-compose (for running local Postgres + pgAdmin + optional services such as MinIO)

## Quick start (fresh local database)

1. Copy the example environment file and edit values where needed:

```sh
cp .env.example .env
```

2. Start local services (Postgres, pgAdmin, MinIO if you use object storage):

```sh
docker compose up -d
```

3. Apply public migrations and fully initialize a fresh local DB

```sh
# runs public migrations, seeds public-level data, creates the central tenant (cmrs),
# boots the tenant schema, creates the tenant superuser and runs tenant migrations
yarn setup:init
```

## Development

Run the app locally in development mode (hot reload):

```sh
yarn
yarn start:dev
```

Open API docs (when ENABLE_DOCUMENTATION=true) at:

http://localhost:3000/documentation

## Migration and tenant notes

- `yarn migration:run:public` — apply migrations in `src/migrations/public` (public schema).
- `yarn migration:run:auto` — run tenant migrations for the default tenant schema `tenant_cmrs` (useful when you want the central tenant schema ready right away).

> **Note:** Before running `yarn migration:run:auto` to initialize the central tenant schema, you must first run the `tenant:create` command to create the `tenant_cmrs` schema in the database. If the schema does not exist, migration commands will fail.

## Seeding

- `yarn task:seed` — seed public-level data (subscription plans etc.). Some tenant-level seeds are available as separate tasks.

## Docker

This repo includes a `docker-compose.yaml` file that brings up Postgres and pgAdmin (and MinIO). The default ports used in `.env.example` are configured to work with the included compose file.

## Testing & Lint

- Run unit tests: `yarn test`
- Run e2e tests: `yarn test:e2e`
- Lint the repo: `yarn lint`
- Auto-fix lint: `yarn lint:fix`

## Build & run (production)

Build a production bundle and run:

```sh
yarn build:prod
yarn start:prod
```

You can also build and run the provided Docker image using the included `Dockerfile`.

## Contributing / First tasks

- Get the app running locally following the Quick start above.
- Run `yarn setup:init` then `yarn task:seed` and `yarn superuser:init` to initialize sample tenants and accounts.
- Add tests for new features and open a small PR labelled with the issue number.

If you'd like, I can add a convenience script (e.g. `scripts/setup-dev.sh`) that runs the full sequence for first-time developers and add a CI job that smoke-tests migrations & initialization against a fresh DB.
