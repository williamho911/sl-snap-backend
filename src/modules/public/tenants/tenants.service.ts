import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { CreateTenantDto } from './dto/create-tenant.dto';
import { Tenant } from './tenant.entity';
import { getTenantConnection } from '../../tenancy/tenancy.utils';

@Injectable()
export class TenantsService {
  constructor(
    @InjectRepository(Tenant)
    private readonly tenantsRepository: Repository<Tenant>,
    private readonly dataSource: DataSource,
  ) {}

  async create(createTenantDto: CreateTenantDto): Promise<Tenant> {
    let tenant = new Tenant();
    tenant.name = createTenantDto.name;
    tenant = await this.tenantsRepository.save(tenant);

    // Create a new schema for the tenant
    const schemaName = `tenant_${tenant.id}`;
    await this.dataSource.query(`CREATE SCHEMA IF NOT EXISTS "${schemaName}"`);

    // Initialize the tenant connection and run migrations
    const tenantedConnection = await getTenantConnection(`${tenant.id}`);
    await tenantedConnection.initialize();
    await tenantedConnection.runMigrations();
    await tenantedConnection.destroy();

    return tenant
  }

  async findAll(): Promise<Tenant[]> {
    return this.tenantsRepository.find();
  }
}
