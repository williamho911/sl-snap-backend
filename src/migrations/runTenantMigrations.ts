// main function invocation
import { DataSource, DataSourceOptions } from 'typeorm';
import { connectionConfig, tenantConnectionConfig } from '../connection';
import dotenv from 'dotenv';

dotenv.config();

runTenantedMigrations().catch((err) => {
  console.error(err);
  process.exit(1);
});

async function runTenantedMigrations() {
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

  console.log(
    `Found ${tenants.length} tenant(s): ${tenants.map((t) => t.slug).join(', ')}\n`,
  );

  // Step 2: Pre-check — verify all tenant schemas exist and are reachable
  console.log('Pre-check: verifying all tenant schemas...');
  const validTenants: { slug: string; schemaName: string }[] = [];

  for (const tenant of tenants) {
    const schemaName = `tenant_${tenant.slug}`;
    let ds: DataSource | null = null;

    try {
      ds = new DataSource({
        ...tenantConnectionConfig,
        schema: schemaName,
      } as DataSourceOptions);

      await ds.initialize();

      // Verify the schema actually exists
      const schemaExists = await ds.query(
        `SELECT schema_name FROM information_schema.schemata WHERE schema_name = $1`,
        [schemaName],
      );

      if (schemaExists.length === 0) {
        console.error(`  SKIP: Schema "${schemaName}" does not exist`);
        continue;
      }

      validTenants.push({ slug: tenant.slug, schemaName });
    } catch (error) {
      console.error(
        `  FAIL: Cannot connect to schema "${schemaName}":`,
        (error as Error).message,
      );
      console.error(
        '\nPre-check failed. Fix the issue before running migrations.',
      );
      process.exit(1);
    } finally {
      if (ds?.isInitialized) await ds.destroy();
    }
  }

  console.log(
    `Pre-check passed: ${validTenants.length}/${tenants.length} schemas verified.\n`,
  );

  // Step 3: Run migrations with advisory locks for each tenant
  const succeeded: string[] = [];
  const failed: string[] = [];

  for (const tenant of validTenants) {
    console.log(`--- Running migrations for: ${tenant.schemaName} ---`);

    let ds: DataSource | null = null;

    try {
      ds = new DataSource({
        ...tenantConnectionConfig,
        schema: tenant.schemaName,
      } as DataSourceOptions);

      await ds.initialize();

      // Acquire advisory lock to prevent concurrent migrations
      const lockId = generateLockId(tenant.schemaName);
      const lockResult = await ds.query(
        'SELECT pg_try_advisory_lock($1) as acquired',
        [lockId],
      );

      if (!lockResult[0]?.acquired) {
        console.log(
          `  SKIP: Migration lock held by another instance for ${tenant.schemaName}`,
        );
        continue;
      }

      try {
        const migrations = await ds.runMigrations({ transaction: 'all' });

        if (migrations.length > 0) {
          console.log(
            `  Successfully ran ${migrations.length} migration(s):`,
          );
          migrations.forEach((m) => console.log(`    - ${m.name}`));
        } else {
          console.log(`  No pending migrations. Up to date.`);
        }

        succeeded.push(tenant.schemaName);
      } finally {
        // Always release the lock
        await ds
          .query('SELECT pg_advisory_unlock($1)', [lockId])
          .catch((err: Error) =>
            console.error(
              `  Warning: Failed to release lock for ${tenant.schemaName}:`,
              err.message,
            ),
          );
      }
    } catch (error) {
      console.error(
        `  FAILED: ${tenant.schemaName}:`,
        (error as Error).message,
      );
      failed.push(tenant.schemaName);
    } finally {
      if (ds?.isInitialized) await ds.destroy();
    }
  }

  // Step 4: Summary
  console.log('\n=== Migration Summary ===');
  console.log(`  Succeeded: ${succeeded.length} (${succeeded.join(', ') || 'none'})`);
  console.log(`  Failed:    ${failed.length} (${failed.join(', ') || 'none'})`);

  if (failed.length > 0) {
    console.error(
      '\nSome tenant migrations failed. Re-run after fixing — already-migrated tenants will be skipped.',
    );
    process.exit(1);
  }

  console.log('\nAll tenant migrations completed successfully.');
}

function generateLockId(lockName: string): number {
  let hash = 0;
  for (let i = 0; i < lockName.length; i++) {
    const char = lockName.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash = hash & hash;
  }
  return Math.abs(hash);
}
