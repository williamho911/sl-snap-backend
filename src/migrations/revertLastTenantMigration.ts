import { DataSource, DataSourceOptions } from 'typeorm';
import { tenantConnectionConfig } from '../connection';
import dotenv from 'dotenv';

dotenv.config();

const defaultSchema = 'tenant_cmrs';
revertLastTenantMigration().catch((err) => {
  throw err;
});

async function revertLastTenantMigration() {
  try {
    const tenantDataSource = new DataSource({
      ...tenantConnectionConfig,
      schema: defaultSchema,
    } as DataSourceOptions);

    await tenantDataSource.initialize();
    await tenantDataSource.undoLastMigration();

    console.log('Successfully reverted last tenant migration.');

    await tenantDataSource.destroy();
  } catch (error) {
    console.log('Error reverting tenant migration:', error);
    process.exit(1);
  }
}
