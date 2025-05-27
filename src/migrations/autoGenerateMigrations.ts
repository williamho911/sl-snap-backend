import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

import type { DataSourceOptions } from 'typeorm';
import { DataSource } from 'typeorm';
import { camelCase } from 'typeorm/util/StringUtils';

dotenv.config();

import connectionConfig, { tenantConnectionConfig } from '../connection';

const __dirname = fileURLToPath(new URL('.', import.meta.url));

const defaultSchema = 'tenant_cmrs';

if (process.argv.length < 2) {
  console.log('Please choose either public or tenant');
  process.exit(1);
}

const type = process.argv[2];
let dataSource: DataSource = new DataSource(connectionConfig);

if (type === 'public') {
  dataSource = new DataSource(connectionConfig);
} else if (type === 'tenant') {
  dataSource = new DataSource({
    ...tenantConnectionConfig,
    schema: defaultSchema,
  } as DataSourceOptions);
} else {
  console.log('Please choose either public or tenant');
  process.exit(1);
}

// main function invocation
generateMigrationFile().catch((err) => {
  throw err;
});

async function generateMigrationFile() {
  try {
    const { upSqls, downSqls } = await generateMigrations();

    if (upSqls.length === 0 || downSqls.length === 0) {
      console.log('No Migration to generate');
      process.exit(0);
    }

    const fileContent = getTemplate(
      'migration',
      Date.now(),
      upSqls,
      downSqls.reverse(),
    );
    const filePath = join(
      __dirname,
      `../migrations/${type}/${Date.now()}-migration.ts`,
    );
    writeFileSync(filePath, fileContent);

    // const tenantDataSource = new DataSource({
    //   ...tenantConnectionConfig,
    //   schema: defaultSchema,
    // } as DataSourceOptions);
    // await tenantDataSource.initialize();
    // await tenantDataSource.runMigrations();
    // await tenantDataSource.destroy();
    console.log('Migration file generated successfully');

    process.exit(0);
  } catch (error) {
    console.log(error);
    process.exit(1);
  }
}

function queryParams(parameters: any[] | undefined): string {
  if (!parameters?.length) {
    return '';
  }

  return `, ${JSON.stringify(parameters)}`;
}

async function generateMigrations() {
  await dataSource.initialize();
  const logs = await dataSource.driver.createSchemaBuilder().log();
  const upSqls: string[] = [];
  const downSqls: string[] = [];

  for (const upQuery of logs.upQueries) {
    upSqls.push(
      `await queryRunner.query(\`${upQuery.query.replaceAll('`', '\\`').replaceAll(new RegExp(defaultSchema, 'g'), '${schema}')}\`${queryParams(upQuery.parameters)});`,
    );
  }

  for (const downQuery of logs.downQueries) {
    downSqls.push(
      `await queryRunner.query(\`${downQuery.query.replaceAll('`', '\\`').replaceAll(new RegExp(defaultSchema, 'g'), '${schema}')}\`${queryParams(downQuery.parameters)});`,
    );
  }

  return { upSqls, downSqls };
}

function getTemplate(
  name: string,
  timestamp: number,
  upSqls: string[],
  downSqls: string[],
): string {
  const migrationName = `${camelCase(name, true)}${timestamp}`;

  return `import { MigrationInterface, QueryRunner } from 'typeorm';
import { PostgresConnectionOptions } from 'typeorm/driver/postgres/PostgresConnectionOptions';

export class ${migrationName} implements MigrationInterface {
  name = '${migrationName}'

  public async up(queryRunner: QueryRunner): Promise<void> {
    const { schema } = queryRunner.connection.options as PostgresConnectionOptions;
    ${upSqls.join('\n')}
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const { schema } = queryRunner.connection.options as PostgresConnectionOptions;
    ${downSqls.join('\n')}
  }
}
`;
}
