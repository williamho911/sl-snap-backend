import './src/boilerplate.polyfill';

import dotenv from 'dotenv';
import { DataSource } from 'typeorm';

import { UserSubscriber } from './src/entity-subscribers/user-subscriber';
import { SnakeNamingStrategy } from './src/snake-naming.strategy';

dotenv.config();

// export const tenantConfig: DataSourceOptions = {
//   type: 'postgres',
//   host: process.env.DB_HOST,
//   port: Number(process.env.DB_PORT),
//   username: process.env.DB_USERNAME,
//   password: process.env.DB_PASSWORD,
//   database: process.env.DB_DATABASE,
//   namingStrategy: new SnakeNamingStrategy(),
//   subscribers: [UserSubscriber],
//   synchronize: false,
//   entities: [__dirname + '/../modules/tenant/entities/*.entity{.ts,.js}'],
//   migrations: [__dirname + '/../modules/tenant/migrations/*{.ts,.js}'],
// };

export const tenantDataSource2 = new DataSource({
  type: 'postgres',
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT),
  username: process.env.DB_USERNAME,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_DATABASE,
  namingStrategy: new SnakeNamingStrategy(),
  subscribers: [UserSubscriber],
  entities: ['src/modules/tenant/**/*.entity{.ts,.js}'],
  migrations: ['src/modules/tenant/migrations/*{.ts,.js}'],
});
