import { DynamicModule, Module } from '@nestjs/common';
import { DataSource, DataSourceOptions } from 'typeorm';

import { TenantController } from './tenant.controller.ts';
import { TenantService } from './tenant.service.ts';
import {tenantDataSource} from "../../tenants-orm.config.ts";

@Module({})
export class TenantModule {
  static forTenant(schema: string): DynamicModule {
    return {
      module: TenantModule,
      controllers: [TenantController],
      providers: [
        {
          provide: DataSource,
          useFactory: async (): Promise<DataSource> => {
            const tenantDataStore = new DataSource({
              ...tenantDataSource.options,
              schema, // Set the schema for the new tenant
            } as DataSourceOptions);

            //await tenantDataSource.initialize();
            return tenantDataStore;
          },
        },
        TenantService,
      ],
      exports: [TenantService],
    };
  }
}
