import { DataSource, DataSourceOptions } from 'typeorm';
import { connectionConfig, tenantConnectionConfig } from '../connection';
import dotenv from 'dotenv';

dotenv.config();

revertLastTenantMigration().catch((err) => {
  throw err;
});

async function revertLastTenantMigration() {
  // Step 1: Connect to public schema to fetch all tenants
  const publicDataSource = new DataSource({
    ...connectionConfig,
    schema: 'public',
  } as DataSourceOptions);

  let tenants: { slug: string }[];
  try {
    await publicDataSource.initialize();

    tenants = await publicDataSource.query(
      `SELECT slug FROM public.tenants WHERE is_active = true AND deleted_at IS NULL ORDER BY created_at ASC`,
    );
  } finally {
    await publicDataSource.destroy();
  }

  if (tenants.length === 0) {
    console.log(
      'No tenants found. Run `yarn tenant:create` first to create a tenant.',
    );
    process.exit(1);
  }

  console.log(`Found ${tenants.length} tenant(s): ${tenants.map((t) => t.slug).join(', ')}\n`);

  // Step 2: Revert last migration for each tenant schema
  let hasErrors = false;

  for (const tenant of tenants) {
    const schemaName = `tenant_${tenant.slug}`;
    console.log(`--- Reverting last migration for: ${schemaName} ---`);

    const tenantDataSource = new DataSource({
      ...tenantConnectionConfig,
      schema: schemaName,
    } as DataSourceOptions);

    try {
      await tenantDataSource.initialize();
      await tenantDataSource.undoLastMigration();

      console.log(`  Successfully reverted last migration.`);
    } catch (error) {
      console.error(`  Error reverting migration for ${schemaName}:`, error);
      hasErrors = true;
    } finally {
      await tenantDataSource.destroy();
    }
  }

  if (hasErrors) {
    console.error('\nSome tenant migration reverts failed. Check errors above.');
    process.exit(1);
  }

  console.log('\nAll tenant migration reverts completed successfully.');
}
