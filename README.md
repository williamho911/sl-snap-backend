# CMRS AMA API

## Getting started
We use branch `dev` as a development branch.
Please switch to `dev` branch before installation.

```bash
# 0. Setup tech stack
docker compose up -d

# 1. Create Environment variables file.
cp .env.example .env

# 2. Install dependencies. We use yarn v4.4.0.
yarn set version 4.4.0
yarn

# 4. Run database migration
yarn migration:run:public
yarn migration:run:tenant

# 5. Seed database
yarn task:seed
```

## Setup

<details>
  <summary>Node Development</summary>

### Scripts

```bash
# 5. Run development server and open http://localhost:3000
yarn start:dev
```

### Swagger Documentation
Swagger docs are located in `/documentation`

### Build

To build the App, run

```bash
yarn build:prod
```

And you will see the generated file in `dist` that ready to be served.

</details>
