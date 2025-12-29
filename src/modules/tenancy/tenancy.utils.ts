import type { Connection } from 'typeorm';
import { createConnection, getConnectionManager } from 'typeorm';
import type { PostgresConnectionOptions } from 'typeorm/driver/postgres/PostgresConnectionOptions';
import { Logger } from '@nestjs/common';

import { connectionConfig, tenantConnectionConfig } from '../../connection';

const logger = new Logger('TenancyUtils');

const poolSize = (): number | undefined => {
  switch (process.env.NODE_ENV) {
    case 'test': {
      return 10;
    }

    default: {
      // Optimized for 20 tenants across 3 ECS instances with db.t3.large (500 connections)
      // Calculation: 500 max_connections * 0.8 / (3 instances * 20 tenants) ≈ 6.6
      // Using 5 for balanced performance and connection efficiency
      return 5;
    }
  }
};

export async function getTenantConnection(
  tenantName: string,
): Promise<Connection> {
  const connectionName = `tenant_${tenantName}`;
  const connectionManager = getConnectionManager();

  if (connectionManager.has(connectionName)) {
    const connection = connectionManager.get(connectionName);

    return connection.isConnected ? connection : connection.connect();
  }

  return createConnection({
    ...(tenantConnectionConfig as PostgresConnectionOptions),
    name: connectionName,
    schema: connectionName,
    poolSize: poolSize(),
  });
}

export async function getPublicConnection() {
  const connectionManager = getConnectionManager();

  if (connectionManager.has('public')) {
    const connection = connectionManager.get('public');

    return connection.isConnected ? connection : connection.connect();
  }

  return createConnection({
    ...(connectionConfig as PostgresConnectionOptions),
    name: 'public',
    schema: 'public',
    poolSize: 10,
  });
}

/**
 * Generate a consistent numeric lock ID from a string
 * PostgreSQL advisory locks require bigint (64-bit integer)
 */
function generateLockId(lockName: string): number {
  let hash = 0;
  for (let i = 0; i < lockName.length; i++) {
    const char = lockName.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash = hash & hash; // Convert to 32bit integer
  }
  // Ensure positive integer within PostgreSQL bigint range
  return Math.abs(hash);
}

/**
 * Run migrations with distributed locking to prevent race conditions
 * across multiple ECS instances
 */
export async function runMigrationsWithLock(
  connection: Connection,
  lockName: string,
): Promise<void> {
  const lockId = generateLockId(lockName);
  logger.log(`Attempting to acquire migration lock: ${lockName} (ID: ${lockId})`);

  try {
    // Try to acquire PostgreSQL advisory lock (non-blocking check)
    const lockResult = await connection.query(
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

    // Run migrations while holding the lock
    const migrations = await connection.runMigrations({ transaction: 'all' });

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
    // Always release the lock
    try {
      await connection.query('SELECT pg_advisory_unlock($1)', [lockId]);
      logger.log(`Migration lock released for: ${lockName}`);
    } catch (unlockError) {
      logger.error(`Failed to release migration lock for ${lockName}:`, unlockError);
    }
  }
}

/**
 * Get connection pool statistics for monitoring
 */
export function getConnectionStats() {
  const connectionManager = getConnectionManager();
  const connections = connectionManager.connections;

  return connections.map((conn) => {
    const driver = conn.driver as any;
    const master = driver?.master;

    return {
      name: conn.name,
      schema: (conn.options as any)?.schema || 'public',
      isConnected: conn.isConnected,
      poolSize: master?.poolSize || 0,
      totalCount: master?.pool?.totalCount || 0,
      idleCount: master?.pool?.idleCount || 0,
      waitingCount: master?.pool?.waitingCount || 0,
    };
  });
}

/**
 * Close all database connections gracefully
 */
export async function closeAllConnections(): Promise<void> {
  const connectionManager = getConnectionManager();
  const connections = connectionManager.connections;

  logger.log(`Closing ${connections.length} database connection(s)...`);

  for (const connection of connections) {
    if (connection.isConnected) {
      try {
        await connection.close();
        logger.log(`Closed connection: ${connection.name}`);
      } catch (error) {
        logger.error(`Error closing connection ${connection.name}:`, error);
      }
    }
  }

  logger.log('All database connections closed');
}
