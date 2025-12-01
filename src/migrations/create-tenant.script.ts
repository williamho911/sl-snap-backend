import { getPublicConnection } from '../modules/tenancy/tenancy.utils';
import { NestFactory } from '@nestjs/core';
import { AppModule } from '../app.module';
import { TenantsService } from '../modules/public/tenants/tenants.service';
import { CreateTenantDto } from '../modules/public/tenants/dto/create-tenant.dto';
import * as process from 'process';
import * as dotenv from 'dotenv';

// Simple script to create the central tenant row (slug 'cmrs'), create the tenant schema
// and run tenant migrations. This mirrors the repository's other migration scripts and
// is intended for interactive first-time setup in local/dev environments.

createTenant().catch((err) => {
  throw err;
});

async function createTenant() {
  // Read central tenant name from env for flexibility (backwards compatible default)
  dotenv.config();
  const name = process.env.DEFAULT_TENANT || 'cmrs';
  const slug = name.replace(/ /g, '_').toLowerCase();

  // Bootstrap a Nest application context so we can use TenantsService
  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: false,
  });

  const publicConn = await getPublicConnection();

  const tenantsService = app.get(TenantsService);

  // Check if tenant with the same slug already exists
  const existingTenantRows = await publicConn.query(
    `SELECT id FROM tenants WHERE slug = $1 LIMIT 1`,
    [slug],
  );
  if (existingTenantRows && existingTenantRows.length > 0) {
    console.log(
      `Tenant with slug "${slug}" already exists. Skipping creation.`,
    );
    await publicConn.destroy();
    await app.close();
    process.exit(0);
  }

  // Ensure the premium plan seeded by seedSubscriptionPlans exists in the public schema
  const planName = 'Premium Plan (12 months)';
  const planRows = await publicConn.query(
    `SELECT id FROM subscription_plans WHERE name = $1 LIMIT 1`,
    [planName],
  );

  if (!planRows || !planRows.length) {
    console.error(
      `Couldn't find subscription plan "${planName}" in public.subscription_plans. Run \`yarn task:seed\` first.`,
    );
    await publicConn.destroy();
    await app.close();
    process.exit(1);
  }

  const premiumPlanId = planRows[0].id;

  const createTenantDto: CreateTenantDto = {
    name,
    plan: premiumPlanId,
    startDate: new Date(),
    discount: 0,
  };

  await tenantsService.create(createTenantDto);

  console.log(`Tenant "${slug}" initialization completed.`);

  await publicConn.destroy();
  await app.close();
  process.exit(0);
}
