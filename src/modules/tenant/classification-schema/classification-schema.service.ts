import { Injectable } from '@nestjs/common';
import { ClassificationSchemaCreateDto } from './dto/ClassificationSchemaCreate.dto';
import { ClassificationSchemaEditDto } from './dto/ClassificationSchemaEdit.dto';
import { ClassificationSchemaListDto } from './dto/ClassificationSchemaList.dto';
import { ClassificationSchemaCreateChildDto } from './dto/ClassificationSchemaCreateChild.dto';
import { ClassificationSchemaMoveNodeDto } from './dto/ClassificationSchemaMoveNode.dto';
import { ClassificationSchemaTreeDto } from './dto/ClassificationSchemaTree.dto';
import { ProxyService } from '../proxy/proxy.service';
import { plainToClass } from 'class-transformer';

@Injectable()
export class ClassificationSchemaService {
  constructor(private readonly proxyService: ProxyService) {}

  async getPaginatedClassificationSchemas(params: {
    skip: number;
    take: number;
  }) {
    const result =
      await this.proxyService.getPaginatedClassificationSchemas(params);
    return {
      items: plainToClass(ClassificationSchemaListDto, result.items),
      count: result.count,
    };
  }

  async getAllClassificationSchemas(): Promise<ClassificationSchemaListDto[]> {
    const items = await this.proxyService.getAllClassificationSchemas();
    return plainToClass(ClassificationSchemaListDto, items);
  }

  async getClassificationSchemaById(
    id: string,
  ): Promise<ClassificationSchemaListDto> {
    const item = await this.proxyService.getClassificationSchemaById(id);
    return plainToClass(ClassificationSchemaListDto, item);
  }

  async createClassificationSchema(
    model: ClassificationSchemaCreateDto,
  ): Promise<ClassificationSchemaListDto> {
    const savedSchema =
      await this.proxyService.createClassificationSchema(model);
    return plainToClass(ClassificationSchemaListDto, savedSchema);
  }

  async updateClassificationSchema(
    model: ClassificationSchemaEditDto,
  ): Promise<ClassificationSchemaListDto> {
    const updatedSchema =
      await this.proxyService.updateClassificationSchema(model);
    return plainToClass(ClassificationSchemaListDto, updatedSchema);
  }

  async deleteClassificationSchema(id: string): Promise<void> {
    await this.proxyService.deleteClassificationSchema(id);
  }

  // Tree-specific methods
  async getClassificationSchemaTree(): Promise<ClassificationSchemaTreeDto> {
    const treeData = await this.proxyService.getClassificationSchemaTree();
    return plainToClass(ClassificationSchemaTreeDto, treeData);
  }

  async createChildClassificationSchema(
    model: ClassificationSchemaCreateChildDto,
  ): Promise<ClassificationSchemaListDto> {
    const savedSchema =
      await this.proxyService.createChildClassificationSchema(model);
    return plainToClass(ClassificationSchemaListDto, savedSchema);
  }

  async moveClassificationSchemaNode(
    model: ClassificationSchemaMoveNodeDto,
  ): Promise<ClassificationSchemaListDto> {
    const movedSchema =
      await this.proxyService.moveClassificationSchemaNode(model);
    return plainToClass(ClassificationSchemaListDto, movedSchema);
  }

  async getClassificationSchemaChildren(
    parentId: string | null,
  ): Promise<ClassificationSchemaListDto[]> {
    const children =
      await this.proxyService.getClassificationSchemaChildren(parentId);
    return plainToClass(ClassificationSchemaListDto, children);
  }

  async getClassificationSchemaAncestors(
    nodeId: string,
  ): Promise<ClassificationSchemaListDto[]> {
    const ancestors =
      await this.proxyService.getClassificationSchemaAncestors(nodeId);
    return plainToClass(ClassificationSchemaListDto, ancestors);
  }
}
