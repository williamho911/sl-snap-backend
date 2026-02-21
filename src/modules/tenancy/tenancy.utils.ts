import { DataSource } from 'typeorm';
import type { PostgresConnectionOptions } from 'typeorm/driver/postgres/PostgresConnectionOptions';
import { Logger } from '@nestjs/common';

import { connectionConfig, tenantConnectionConfig } from '../../connection';

const logger = new Logger('TenancyUtils');

const dataSources = new Map<string, DataSource>();

const poolSize = (): number | undefined => {
  switch (process.env.NODE_ENV) {
    case 'test': {
      return 10;
    }

    default: {
      return 5;
    }
  }
};

export async function getTenantConnection(
  tenantName: string,
): Promise<DataSource> {
  const connectionName = `tenant_${tenantName}`;

  if (dataSources.has(connectionName)) {
    const ds = dataSources.get(connectionName)!;

    return ds.isInitialized ? ds : ds.initialize();
  }

  const ds = new DataSource({
    ...(tenantConnectionConfig as PostgresConnectionOptions),
    name: connectionName,
    schema: connectionName,
    poolSize: poolSize(),
  });

  dataSources.set(connectionName, ds);
  return ds.initialize();
}

export async function getPublicConnection(): Promise<DataSource> {
  if (dataSources.has('public')) {
    const ds = dataSources.get('public')!;

    return ds.isInitialized ? ds : ds.initialize();
  }

  const ds = new DataSource({
    ...(connectionConfig as PostgresConnectionOptions),
    name: 'public',
    schema: 'public',
    poolSize: 10,
  });

  dataSources.set('public', ds);
  return ds.initialize();
}

function generateLockId(lockName: string): number {
  let hash = 0;
  for (let i = 0; i < lockName.length; i++) {
    const char = lockName.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash = hash & hash;
  }
  return Math.abs(hash);
}

export async function runMigrationsWithLock(
  dataSource: DataSource,
  lockName: string,
): Promise<void> {
  const lockId = generateLockId(lockName);
  logger.log(`Attempting to acquire migration lock: ${lockName} (ID: ${lockId})`);

  try {
    const lockResult = await dataSource.query(
      'SELECT pg_try_advisory_lock($1) as acquired',
      [lockId],
    );

    if (!lockResult[0]?.acquired) {
      logger.log(
        `Migration lock already held by another instance for: ${lockName}. Skipping migrations.`,
      );
      return;
    }

    logger.log(`Migration lock acquired for: ${lockName}. Running migrations...`);

    const migrations = await dataSource.runMigrations({ transaction: 'all' });

    if (migrations.length > 0) {
      logger.log(
        `Successfully ran ${migrations.length} migration(s) for: ${lockName}`,
      );
      migrations.forEach((migration) => {
        logger.log(`  - ${migration.name}`);
      });
    } else {
      logger.log(`No pending migrations for: ${lockName}`);
    }
  } catch (error) {
    logger.error(`Migration error for ${lockName}:`, error);
    throw error;
  } finally {
    try {
      await dataSource.query('SELECT pg_advisory_unlock($1)', [lockId]);
      logger.log(`Migration lock released for: ${lockName}`);
    } catch (unlockError) {
      logger.error(`Failed to release migration lock for ${lockName}:`, unlockError);
    }
  }
}

export function getConnectionStats() {
  return Array.from(dataSources.values()).map((ds) => {
    const driver = ds.driver as any;
    const master = driver?.master;

    return {
      name: ds.options.database,
      schema: (ds.options as any)?.schema || 'public',
      isConnected: ds.isInitialized,
      poolSize: master?.poolSize || 0,
      totalCount: master?.pool?.totalCount || 0,
      idleCount: master?.pool?.idleCount || 0,
      waitingCount: master?.pool?.waitingCount || 0,
    };
  });
}

export async function closeAllConnections(): Promise<void> {
  logger.log(`Closing ${dataSources.size} database connection(s)...`);

  for (const [name, ds] of dataSources) {
    if (ds.isInitialized) {
      try {
        await ds.destroy();
        logger.log(`Closed connection: ${name}`);
      } catch (error) {
        logger.error(`Error closing connection ${name}:`, error);
      }
    }
  }

  dataSources.clear();
  logger.log('All database connections closed');
}
