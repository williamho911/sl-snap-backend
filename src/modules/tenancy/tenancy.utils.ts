import type { Connection } from 'typeorm';
import { createConnection, getConnectionManager } from 'typeorm';
import type { PostgresConnectionOptions } from 'typeorm/driver/postgres/PostgresConnectionOptions';

import { connectionConfig, tenantConnectionConfig } from '../../connection';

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
    poolSize: 20,
  });
}

export async function getPublicConnection() {
  //return new DataSource({...(connectionConfig as PostgresConnectionOptions), name: 'public', schema: 'public', poolSize: 5,});

  const connectionManager = getConnectionManager();

  if (connectionManager.has('public')) {
    const connection = connectionManager.get('public');

    return connection.isConnected ? connection : connection.connect();
  }

  return createConnection({
    ...(connectionConfig as PostgresConnectionOptions),
    name: 'public',
    schema: 'public',
    poolSize: 20,
  });
}
