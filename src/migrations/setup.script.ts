// main function invocation
import { getTenantConnection } from '../modules/tenancy/tenancy.utils';
import * as process from 'process';

setup().catch((err) => {
  throw err;
});

async function setup() {
  const connection = await getTenantConnection(`tenant_cmrs`);
  await connection.query(`CREATE SCHEMA IF NOT EXISTS "tenant_cmrs"`);
  const tenants: { id: string; slug: string }[] = await connection.query(
    `SELECT id, slug from public.tenants`,
  );
  for (const tenant of tenants) {
    const connection = await getTenantConnection(tenant.slug);
    await connection.runMigrations();
  }

  await connection.destroy();

  console.log('Setup initialized successfully...');
  process.exit(0);
}
