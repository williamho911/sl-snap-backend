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
    const migrations = await tenantDataSource.runMigrations();

    if (migrations.length > 0) {
      console.log(`Successfully ran ${migrations.length} migration(s):`);
      migrations.forEach((m) => console.log(`  - ${m.name}`));
    } else {
      console.log('No pending migrations to run. Database is up to date.');
    }

    await tenantDataSource.destroy();
  } catch (error) {
    console.log(
      'Error running tenant migrations:',
      error,
      '\n\nIf this is a fresh database, please run `yarn tenant:create` before running this command to create the tenant_cmrs schema.',
    );
    process.exit(1);
  }
}
