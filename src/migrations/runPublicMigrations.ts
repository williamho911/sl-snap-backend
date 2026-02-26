import { DataSource, DataSourceOptions } from 'typeorm';
import { connectionConfig } from '../connection';
import dotenv from 'dotenv';

dotenv.config();

runPublicMigrations().catch((err) => {
  console.error(err);
  process.exit(1);
});

async function runPublicMigrations() {
  console.log('--- Running public schema migrations ---');

  const publicDataSource = new DataSource({
    ...connectionConfig,
    schema: 'public',
  } as DataSourceOptions);

  try {
    await publicDataSource.initialize();

    const migrations = await publicDataSource.runMigrations({ transaction: 'all' });

    if (migrations.length > 0) {
      console.log(`Successfully ran ${migrations.length} public migration(s):`);
      migrations.forEach((m) => console.log(`  - ${m.name}`));
    } else {
      console.log('No pending public migrations. Up to date.');
    }
  } finally {
    if (publicDataSource.isInitialized) {
      await publicDataSource.destroy();
    }
  }

  console.log('Public schema migrations completed successfully.\n');
}
