# CMRS AMA API — Developer quickstart

This repository runs a NestJS + TypeORM multi-tenant backend. The README below explains how to get a working local environment and the recommended migration/initialization order.

Note: the project uses a `dev` development branch as the main development target — switch to that branch before making changes.

## Prerequisites

- Node.js (the repo uses asdf for runtime management; see `.tool-versions` if present)
- Yarn
- Docker & docker-compose (for running local Postgres + pgAdmin + optional services such as MinIO)

## Quick start (fresh local database)

1. Copy the example environment file and edit values where needed:

```fish
cp .env.example .env
```

2. Start local services (Postgres, pgAdmin, MinIO if you use object storage):

```fish
docker compose up -d postgres pgadmin minio
```

3. Apply public migrations (this creates the `public` schema and `public.tenants`):

```fish
yarn migration:run:public
```

4. (Optional) Run central tenant migrations explicitly (applies tenant migrations for `tenant_cmrs`):

```fish
yarn migration:run:auto
```

5. Initialize tenants (creates tenant schemas and runs tenant migrations for every tenant found in `public.tenants`):

```fish
yarn setup:init
```

6. Seed public data (subscription plans and other global seed data):

```fish
yarn task:seed
```

7. Create a tenant superuser (defaults to the central tenant `tenant_cmrs` — runs tenant migrations if the tenant schema is missing):

```fish
yarn superuser:init
```

## Notes about the order and `migration:run:auto`

- `yarn migration:run:public` should be run first on a fresh DB — it creates core public tables (including `public.tenants`).
- `yarn migration:run:auto` runs tenant migrations for `tenant_cmrs`. It is now safe to run it even on a fresh DB because the migration runner creates the tenant schema before applying migrations; however we still recommend running public migrations first so `public.tenants` exists.
- `yarn setup:init` is the convenient multi-tenant initializer: it ensures `tenant_cmrs` exists, reads `public.tenants` and runs tenant migrations for every tenant (useful for fully initializing or after restoring from backup).

## Development

Run the app locally in development mode (hot reload):

```fish
yarn
yarn start:dev
```

Open API docs (when ENABLE_DOCUMENTATION=true) at:

http://localhost:3000/documentation

## Migration and tenant notes

- `yarn migration:run:public` — apply migrations in `src/migrations/public` (public schema).
- `yarn migration:run:auto` — run tenant migrations for the default tenant schema `tenant_cmrs` (useful when you want the central tenant schema ready right away).
- `yarn setup:init` — initializes tenants from `public.tenants`, creates tenant schemas and runs tenant migrations for each tenant record.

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

```fish
yarn build:prod
yarn start:prod
```

You can also build and run the provided Docker image using the included `Dockerfile`.

## Contributing / First tasks

- Get the app running locally following the Quick start above.
- Run `yarn setup:init` then `yarn task:seed` and `yarn superuser:init` to initialize sample tenants and accounts.
- Add tests for new features and open a small PR labelled with the issue number.

If you'd like, I can add a convenience script (e.g. `scripts/setup-dev.sh`) that runs the full sequence for first-time developers and add a CI job that smoke-tests migrations & initialization against a fresh DB.
