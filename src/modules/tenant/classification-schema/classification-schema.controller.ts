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
import { Public } from '../../../common/decorators/public.decorator';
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
  @Public()
  @Roles(RoleName.Superuser, RoleName.Admin)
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
  @Public()
  @Roles(RoleName.Superuser, RoleName.Admin)
  getAllClassificationSchemas() {
    return this.classificationSchemaService.getAllClassificationSchemas();
  }

  // Tree-specific endpoints (must come before :id route)
  @Get('tree')
  @Public()
  @Roles(RoleName.Superuser, RoleName.Admin)
  getClassificationSchemaTree() {
    return this.classificationSchemaService.getClassificationSchemaTree();
  }

  @Get(':parentId/children')
  @Public()
  @Roles(RoleName.Superuser, RoleName.Admin)
  getClassificationSchemaChildren(@Param('parentId') parentId: string) {
    const parent = parentId === 'root' ? null : parentId;
    return this.classificationSchemaService.getClassificationSchemaChildren(
      parent,
    );
  }

  @Get(':nodeId/ancestors')
  @Public()
  @Roles(RoleName.Superuser, RoleName.Admin)
  getClassificationSchemaAncestors(@Param('nodeId') nodeId: string) {
    return this.classificationSchemaService.getClassificationSchemaAncestors(
      nodeId,
    );
  }

  @Get(':id')
  @Public()
  @Roles(RoleName.Superuser, RoleName.Admin)
  getClassificationSchemaById(@Param('id') id: string) {
    return this.classificationSchemaService.getClassificationSchemaById(id);
  }

  @Post()
  @Public()
  @Roles(RoleName.Superuser, RoleName.Admin)
  async createClassificationSchema(
    @Body() payload: ClassificationSchemaCreateDto,
  ) {
    return await this.classificationSchemaService.createClassificationSchema(
      payload,
    );
  }

  @Patch()
  @Public()
  @Roles(RoleName.Superuser, RoleName.Admin)
  async updateClassificationSchema(
    @Body() payload: ClassificationSchemaEditDto,
  ) {
    return await this.classificationSchemaService.updateClassificationSchema(
      payload,
    );
  }

  @Delete(':id')
  @Public()
  @Roles(RoleName.Superuser, RoleName.Admin)
  async deleteClassificationSchema(@Param('id') id: string) {
    await this.classificationSchemaService.deleteClassificationSchema(id);
    return { message: 'Classification schema deleted successfully' };
  }

  @Post('create-child')
  @Public()
  @Roles(RoleName.Superuser, RoleName.Admin)
  async createChildClassificationSchema(
    @Body() payload: ClassificationSchemaCreateChildDto,
  ) {
    return await this.classificationSchemaService.createChildClassificationSchema(
      payload,
    );
  }

  @Post('move-node')
  @Public()
  @Roles(RoleName.Superuser, RoleName.Admin)
  async moveClassificationSchemaNode(
    @Body() payload: ClassificationSchemaMoveNodeDto,
  ) {
    return await this.classificationSchemaService.moveClassificationSchemaNode(
      payload,
    );
  }
}
