import { SnakeNamingStrategy } from './snake-naming.strategy';
import dotenv from 'dotenv';

import { DataSource, DataSourceOptions } from 'typeorm';

dotenv.config();

// module.exports = {
//   type: 'postgres',
//   host: process.env.DB_HOST,
//   port: Number(process.env.DB_PORT),
//   username: process.env.DB_USERNAME,
//   password: process.env.DB_PASSWORD,
//   database: process.env.DB_DATABASE,
//   namingStrategy: new SnakeNamingStrategy(),
//   logging: true,
//   autoLoadEntities: true,
//   entities: [join(__dirname, './modules/public/**/*.entity{.ts,.js}')],
//   migrations: [join(__dirname, './migrations/public/*{.ts,.js}')],
// };

export const publicDataSourceOptions: DataSourceOptions = {
  type: 'postgres',
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT),
  username: process.env.DB_USERNAME,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_DATABASE,
  namingStrategy: new SnakeNamingStrategy(),
  logging: true,
  entities: ['src/modules/public/**/*.entity{.ts,.js}'],
  migrations: ['src/migrations/public/**/*{.ts,.js}'],
}

export const publicDataSource = new DataSource(publicDataSourceOptions);
