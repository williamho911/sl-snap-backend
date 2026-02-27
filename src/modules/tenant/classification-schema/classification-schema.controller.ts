import {
  Body,
  ClassSerializerInterceptor,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseInterceptors,
} from '@nestjs/common';
import { getPaginationRequestParams } from '../../../common/dto/BaseQuery.dto';
import { GetClassificationSchemaListDto } from './dto/GetClassificationSchemaList.dto';
import { ClassificationSchemaService } from './classification-schema.service';
import { ClassificationSchemaCreateDto } from './dto/ClassificationSchemaCreate.dto';
import { ClassificationSchemaEditDto } from './dto/ClassificationSchemaEdit.dto';
import { ClassificationSchemaCreateChildDto } from './dto/ClassificationSchemaCreateChild.dto';
import { ClassificationSchemaMoveNodeDto } from './dto/ClassificationSchemaMoveNode.dto';
import { Roles } from '../../../decorators/roles.decorator';
import { RoleName } from '../user/users.constant';

@Controller('classification-schemas')
@UseInterceptors(ClassSerializerInterceptor)
export class ClassificationSchemaController {
  constructor(
    private classificationSchemaService: ClassificationSchemaService,
  ) {}

  @Get()
  @Roles(RoleName.Superuser)
  getPaginatedClassificationSchemas(
    @Query() query: GetClassificationSchemaListDto,
  ) {
    const { skip, take } = getPaginationRequestParams(query);
    return this.classificationSchemaService.getPaginatedClassificationSchemas({
      skip,
      take,
    });
  }

  @Get('all')
  @Roles(RoleName.Superuser)
  getAllClassificationSchemas() {
    return this.classificationSchemaService.getAllClassificationSchemas();
  }

  // Tree-specific endpoints (must come before :id route)
  @Get('tree')
  @Roles(RoleName.Superuser)
  getClassificationSchemaTree() {
    return this.classificationSchemaService.getClassificationSchemaTree();
  }

  @Get(':parentId/children')
  @Roles(RoleName.Superuser)
  getClassificationSchemaChildren(@Param('parentId') parentId: string) {
    const parent = parentId === 'root' ? null : parentId;
    return this.classificationSchemaService.getClassificationSchemaChildren(
      parent,
    );
  }

  @Get(':nodeId/ancestors')
  @Roles(RoleName.Superuser)
  getClassificationSchemaAncestors(@Param('nodeId') nodeId: string) {
    return this.classificationSchemaService.getClassificationSchemaAncestors(
      nodeId,
    );
  }

  @Get(':id')
  @Roles(RoleName.Superuser)
  getClassificationSchemaById(@Param('id') id: string) {
    return this.classificationSchemaService.getClassificationSchemaById(id);
  }

  @Post()
  @Roles(RoleName.Superuser)
  async createClassificationSchema(
    @Body() payload: ClassificationSchemaCreateDto,
  ) {
    return await this.classificationSchemaService.createClassificationSchema(
      payload,
    );
  }

  @Patch()
  @Roles(RoleName.Superuser)
  async updateClassificationSchema(
    @Body() payload: ClassificationSchemaEditDto,
  ) {
    return await this.classificationSchemaService.updateClassificationSchema(
      payload,
    );
  }

  @Delete(':id')
  @Roles(RoleName.Superuser)
  async deleteClassificationSchema(@Param('id') id: string) {
    await this.classificationSchemaService.deleteClassificationSchema(id);
    return { message: 'Classification schema deleted successfully' };
  }

  @Post('create-child')
  @Roles(RoleName.Superuser)
  async createChildClassificationSchema(
    @Body() payload: ClassificationSchemaCreateChildDto,
  ) {
    return await this.classificationSchemaService.createChildClassificationSchema(
      payload,
    );
  }

  @Post('move-node')
  @Roles(RoleName.Superuser)
  async moveClassificationSchemaNode(
    @Body() payload: ClassificationSchemaMoveNodeDto,
  ) {
    return await this.classificationSchemaService.moveClassificationSchemaNode(
      payload,
    );
  }
}
