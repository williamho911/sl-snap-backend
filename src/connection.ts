import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import dotenv from 'dotenv';
import type { DataSourceOptions, LoggerOptions } from 'typeorm';

import { SnakeNamingStrategy } from './snake-naming.strategy';
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

dotenv.config();

// Control DB SSL from environment so local (docker) Postgres without SSL doesn't
// cause the client to attempt SSL and blow up with "The server does not support
// SSL connections". Set DATABASE_SSL_ENABLED=true in production if DB requires TLS.
const useDbSsl =
  (process.env.DATABASE_SSL_ENABLED || 'false').toLowerCase() === 'true';
const dbRejectUnauthorized =
  (process.env.DATABASE_REJECT_UNAUTHORIZED || 'false').toLowerCase() ===
  'true';

export const loggingLevel = (): LoggerOptions => {
  const trimmed = process.env.DB_LOG_LEVEL?.trim();

  if (trimmed && trimmed.length > 0) {
    if (trimmed === 'all') {
      return 'all';
    }

    return trimmed.split(',').map((levels) => levels as any);
  }

  switch (process.env.NODE_ENV) {
    case 'production': {
      return ['error'];
    }

    case 'test': {
      return ['error'];
    }

    default: {
      return 'all';
    }
  }
};

export const poolSize = (): number | undefined => {
  switch (process.env.NODE_ENV) {
    case 'test': {
      return 10;
    }

    default: {
      return 100;
    }
  }
};

export const connectionConfig: DataSourceOptions = {
  type: 'postgres',
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT),
  username: process.env.DB_USERNAME,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_DATABASE,
  logging: loggingLevel(),
  namingStrategy: new SnakeNamingStrategy(),
  migrations: [join(__dirname, 'migrations', 'public', '*.{ts,js}')],
  entities: [join(__dirname, 'modules', 'public', '**', '*.entity.{ts,js}')],
  poolSize: poolSize(),
  synchronize: false,
  extra: useDbSsl
    ? {
        ssl: {
          rejectUnauthorized: dbRejectUnauthorized,
          ca: process.env.DATABASE_CA,
        },
      }
    : undefined,
};

export const tenantConnectionConfig: DataSourceOptions = {
  type: 'postgres',
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT),
  username: process.env.DB_USERNAME,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_DATABASE,
  logging: loggingLevel(),
  namingStrategy: new SnakeNamingStrategy(),
  migrations: [join(__dirname, 'migrations', 'tenant', '*.{ts,js}')],
  entities: [join(__dirname, 'modules', 'tenant', '**', '*.entity.{ts,js}')],
  poolSize: poolSize(),
  synchronize: false,
  extra: useDbSsl
    ? {
        ssl: {
          rejectUnauthorized: dbRejectUnauthorized,
          ca: process.env.DATABASE_CA,
        },
      }
    : undefined,
};

export default connectionConfig;
