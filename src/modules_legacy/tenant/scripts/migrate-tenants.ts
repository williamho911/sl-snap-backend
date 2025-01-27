import type { DataSourceOptions } from 'typeorm';
import { DataSource } from 'typeorm';

import { tenantDataSource2 } from '../../../../tenant-ormconfig.ts';

async function migrateTenants() {
  console.log('trigger');
  await tenantDataSource2.initialize();
  const tenants = await tenantDataSource2.query(
    'select schema_name as name from information_schema.schemata;',
  );

  for (const tenant of tenants) {
    if (tenant.name.startsWith('tenant_')) {
      const tenantDataSource = new DataSource({
        ...tenantDataSource2.options,
        schema: tenant.name,
      } as DataSourceOptions);
      await tenantDataSource.initialize();
      await tenantDataSource.runMigrations();
      await tenantDataSource.destroy();
    }
  }

  await tenantDataSource2.destroy();
}

migrateTenants().catch((error) => {
  console.error(error);
  process.exit(1);
});
