import { Injectable, NotFoundException } from '@nestjs/common';
import { ClassificationLabelCreateDto } from './dto/ClassificationLabelCreate.dto';
import { ClassificationLabelEditDto } from './dto/ClassificationLabelEdit.dto';
import { ProxyService } from '../proxy/proxy.service';

@Injectable()
export class ClassificationLabelService {
  constructor(private readonly proxyService: ProxyService) {}

  async getSchemaLabels(schemaId: string) {
    return await this.proxyService.getClassificationSchemaLabels(schemaId);
  }

  async getLabelById(schemaId: string, labelId: string) {
    const label = await this.proxyService.getClassificationSchemaLabelById(
      schemaId,
      labelId,
    );
    if (!label) {
      throw new NotFoundException('Classification label not found');
    }
    return label;
  }

  async createLabel(schemaId: string, payload: ClassificationLabelCreateDto) {
    // Validate that the schema exists
    const schema =
      await this.proxyService.getClassificationSchemaById(schemaId);
    if (!schema) {
      throw new NotFoundException('Classification schema not found');
    }

    return await this.proxyService.createClassificationSchemaLabel(
      schemaId,
      payload,
    );
  }

  async updateLabel(
    schemaId: string,
    labelId: string,
    payload: ClassificationLabelEditDto,
  ) {
    // Validate that the label exists and belongs to the schema
    await this.getLabelById(schemaId, labelId);

    return await this.proxyService.updateClassificationSchemaLabel(
      labelId,
      payload,
    );
  }

  async deleteLabel(schemaId: string, labelId: string) {
    // Validate that the label exists and belongs to the schema
    await this.getLabelById(schemaId, labelId);

    await this.proxyService.deleteClassificationSchemaLabel(labelId);

    return { message: 'Classification label deleted successfully' };
  }
}
