// main function invocation
import { getTenantConnection } from '../modules/tenancy/tenancy.utils';
import * as process from 'process';

setup().catch((err) => {
  throw err;
});

async function setup() {
  // seed public schema data before setup:init
  const connection = await getTenantConnection(`tenant_cmrs`);
  await connection.query(`CREATE SCHEMA IF NOT EXISTS "tenant_cmrs"`);
  const tenants: { id: string; slug: string }[] = await connection.query(
    `SELECT id, slug from public.tenants WHERE deleted_at IS NULL`,
  );
  for (const tenant of tenants) {
    const connection = await getTenantConnection(tenant.slug);

    // Make sure the tenant schema exists before attempting to run migrations.
    // If tenant rows are present in public.tenants but the physical schema hasn't
    // been created yet, runMigrations would fail with `schema "tenant_..." does not exist`.
    const tenantSchemaName = `tenant_${tenant.slug}`;
    await connection.query(`CREATE SCHEMA IF NOT EXISTS "${tenantSchemaName}"`);

    await connection.runMigrations();
  }

  await connection.destroy();

  console.log('Setup initialized successfully...');
  process.exit(0);
}
