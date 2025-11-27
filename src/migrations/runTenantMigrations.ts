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

    // Ensure the tenant schema exists before running migrations. Running
    // tenant migrations against a fresh DB will otherwise fail with
    // `schema "<tenant>" does not exist` when TypeORM tries to create its
    // migrations table inside the tenant schema.
    await tenantDataSource.query(
      `CREATE SCHEMA IF NOT EXISTS "${defaultSchema}"`,
    );

    await tenantDataSource.runMigrations();
    await tenantDataSource.destroy();
  } catch (error) {
    console.log(error);
    process.exit(1);
  }
}
