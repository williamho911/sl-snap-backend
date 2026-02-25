// main function invocation
import { DataSource, DataSourceOptions } from 'typeorm';
import { connectionConfig, tenantConnectionConfig } from '../connection';
import dotenv from 'dotenv';

dotenv.config();

runTenantedMigrations().catch((err) => {
  throw err;
});

async function runTenantedMigrations() {
  // Step 1: Connect to public schema to fetch all tenants
  const publicDataSource = new DataSource({
    ...connectionConfig,
    schema: 'public',
  } as DataSourceOptions);

  await publicDataSource.initialize();

  const tenants: { slug: string }[] = await publicDataSource.query(
    `SELECT slug FROM tenants WHERE is_active = true ORDER BY created_at ASC`,
  );

  await publicDataSource.destroy();

  if (tenants.length === 0) {
    console.log(
      'No tenants found. Run `yarn tenant:create` first to create a tenant.',
    );
    process.exit(1);
  }

  console.log(`Found ${tenants.length} tenant(s): ${tenants.map((t) => t.slug).join(', ')}\n`);

  // Step 2: Run migrations for each tenant schema
  let hasErrors = false;

  for (const tenant of tenants) {
    const schemaName = `tenant_${tenant.slug}`;
    console.log(`--- Running migrations for: ${schemaName} ---`);

    try {
      const tenantDataSource = new DataSource({
        ...tenantConnectionConfig,
        schema: schemaName,
      } as DataSourceOptions);

      await tenantDataSource.initialize();
      const migrations = await tenantDataSource.runMigrations();

      if (migrations.length > 0) {
        console.log(`  Successfully ran ${migrations.length} migration(s):`);
        migrations.forEach((m) => console.log(`    - ${m.name}`));
      } else {
        console.log(`  No pending migrations. Up to date.`);
      }

      await tenantDataSource.destroy();
    } catch (error) {
      console.error(`  Error running migrations for ${schemaName}:`, error);
      hasErrors = true;
    }
  }

  if (hasErrors) {
    console.error('\nSome tenant migrations failed. Check errors above.');
    process.exit(1);
  }

  console.log('\nAll tenant migrations completed successfully.');
}
