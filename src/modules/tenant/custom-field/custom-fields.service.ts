import { Inject, Injectable } from '@nestjs/common';
import { Connection } from 'typeorm';
import { CONNECTION } from '../../tenancy/tenancy.symbols';
import { CustomFieldCreateDto } from './dto/CustomFieldCreate.dto';
import { ProxyService } from "../proxy/proxy.service";

@Injectable()
export class CustomFieldsService {
  private readonly connection: Connection;

  constructor(@Inject(CONNECTION) connection: Connection,
              private readonly proxyService: ProxyService,) {
    this.connection = connection;
  }

  async getPaginatedCustomFields(params: { skip: number; take: number }) {
    return this.proxyService.getPaginatedCustomFields(params)
  }

  async createCustomField(model: CustomFieldCreateDto) {
    await this.proxyService.createCustomField(model)
  }
}
