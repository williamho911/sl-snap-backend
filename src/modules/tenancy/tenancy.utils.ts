import type { DataSourceOptions } from 'typeorm';
import { DataSource } from 'typeorm';
import { tenantDataSourceOptions } from '../../tenants-orm.config.ts';

export let tenantConnections: Record<string, DataSource> = {};

export async function getTenantConnection(
  tenantId: string,
): Promise<DataSource> {
  const connectionName = `tenant_${tenantId}`;
  if (tenantConnections[connectionName]) {
    return tenantConnections[connectionName];
  }

  return new DataSource({
    ...tenantDataSourceOptions,
    schema: connectionName,
    poolSize: 10,
  } as DataSourceOptions);
}
