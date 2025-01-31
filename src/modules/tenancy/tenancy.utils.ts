import type { Connection } from 'typeorm';
import { createConnection, getConnectionManager } from 'typeorm';
import type { PostgresConnectionOptions } from 'typeorm/driver/postgres/PostgresConnectionOptions';

import { tenantConnectionConfig } from '../../connection';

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
    poolSize: 10,
  });
}
