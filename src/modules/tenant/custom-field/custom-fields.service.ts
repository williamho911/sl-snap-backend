import { Injectable } from '@nestjs/common';
import { CustomFieldCreateDto } from './dto/CustomFieldCreate.dto';
import { ProxyService } from '../proxy/proxy.service';
import { CustomFieldEditDto } from './dto/CustomFieldEdit.dto';

@Injectable()
export class CustomFieldsService {
  constructor(private readonly proxyService: ProxyService) {}

  async getPaginatedCustomFields(params: { skip: number; take: number }) {
    return this.proxyService.getPaginatedCustomFields(params);
  }

  async createCustomField(model: CustomFieldCreateDto) {
    await this.proxyService.createCustomField(model);
  }

  async updateCustomField(model: CustomFieldEditDto) {
    await this.proxyService.updateCustomField(model);
  }
}
