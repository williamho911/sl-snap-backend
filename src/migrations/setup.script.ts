// main function invocation
import { getTenantConnection } from '../modules/tenancy/tenancy.utils';

setup().catch((err) => {
  throw err;
});

async function setup() {
  const connection = await getTenantConnection(``);
  await connection.query(`CREATE SCHEMA IF NOT EXISTS "tenant_admin"`);
  await connection.destroy();

  console.log('Setup initialized successfully...');
}
