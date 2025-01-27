// import type { DataSourceOptions } from 'typeorm';
// import { DataSource } from 'typeorm';
//
// import { tenantConfig } from '../../tenant-ormconfig.ts';
//
// export let tenantConnections: Record<string, DataSource>;
//
// export async function getTenantConnection(
//   tenantId: string,
// ): Promise<DataSource> {
//   const connectionName = `tenant_${tenantId}`;
//
//   if (tenantConnections[connectionName]) {
//     const connection = tenantConnections[connectionName];
//
//     return connection;
//   }
//
//   const dataSource = new DataSource({
//     ...tenantConfig,
//     name: connectionName,
//     schema: connectionName,
//     poolSize: 100,
//   } as DataSourceOptions);
//
//   await dataSource.initialize();
//
//   tenantConnections[connectionName] = dataSource;
//
//   return dataSource;
// }
