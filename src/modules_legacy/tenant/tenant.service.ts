import { log } from 'node:console';

import { Injectable, OnModuleInit } from '@nestjs/common';
import { DataSource } from 'typeorm';

import { dataSource } from '../../../ormconfig.ts';
import { Tenant } from '../public/entities/tenant.entity.ts';

@Injectable()
export class TenantService implements OnModuleInit {
  constructor(private dataSource: DataSource) {}

  async onModuleInit() {
    if (!dataSource.isInitialized) {
      await dataSource.initialize();
    }
  }

  async createTenant(name: string) {
    try {
      if (!this.dataSource.isInitialized) {
        await this.dataSource.initialize();
      }

      const schema = `tenant_${name}`;
      const result = await dataSource.query(
        `CREATE SCHEMA IF NOT EXISTS "${schema}"`,
      );
      log(result, 'ANS');
      const tenant = new Tenant();
      tenant.name = name;
      tenant.schema = schema;
      await this.dataSource.manager.save(tenant);
    } catch (error) {
      log(error);
    }
  }
}
