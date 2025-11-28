// main function invocation
import { DataSource, DataSourceOptions } from 'typeorm';
import { tenantConnectionConfig } from '../connection';
import dotenv from 'dotenv';

dotenv.config();

const defaultSchema = 'tenant_cmrs';
runTenantedMigrations().catch((err) => {
  throw err;
});

async function runTenantedMigrations() {
  try {
    const tenantDataSource = new DataSource({
      ...tenantConnectionConfig,
      schema: defaultSchema,
    } as DataSourceOptions);
    await tenantDataSource.initialize();
    await tenantDataSource.runMigrations();
    await tenantDataSource.destroy();
  } catch (error) {
    console.log(error);
    process.exit(1);
  }
}
