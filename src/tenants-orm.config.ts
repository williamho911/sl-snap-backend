import { DataSource } from 'typeorm';

import { tenantConnectionConfig } from './connection';

// export const tenantDataSourceOptions: DataSourceOptions = {
//   type: 'postgres',
//   host: process.env.DB_HOST,
//   port: Number(process.env.DB_PORT),
//   username: process.env.DB_USERNAME,
//   password: process.env.DB_PASSWORD,
//   database: process.env.DB_DATABASE,
//   namingStrategy: new SnakeNamingStrategy(),
//   logging: true,
//   entities: ['src/modules/tenant/**/*.entity{.ts,.js}'],
//   migrations: ['src/migrations/tenant/*{.ts,.js}'],
// }

// export const tenantDataSource = new DataSource(tenantDataSourceOptions);

export const tenantDataSource = new DataSource(tenantConnectionConfig);
