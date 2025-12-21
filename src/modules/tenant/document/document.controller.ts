import {
  Body,
  ClassSerializerInterceptor,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  Query,
  UploadedFiles,
  UseInterceptors,
} from '@nestjs/common';
import { DocumentService } from './document.service';
import { ApiBody, ApiConsumes, ApiProperty } from '@nestjs/swagger';
import { FilesInterceptor } from '@nestjs/platform-express';
import { ActiveUser } from '../../../common/decorators/active-user.decorator';
import { getPaginationRequestParams } from '../../../common/dto/BaseQuery.dto';
import { GetDocumentListDto } from './dto/GetDocumentList.dto';
import { Roles } from '../../../decorators/roles.decorator';
import { RoleName } from '../user/users.constant';
import { DocumentFieldMappingDto } from './dto/CreateDocumentFieldMapping.dto';
import { GetDocumentFieldValueListDto } from './dto/GetDocumentFieldValueList.dto';
import { CreateDocumentClassifierDto } from './dto/CreateDocumentClassifier.dto';
import { ClassifierTemplateService } from './classifierTemplate.service';
import { CreateClassifierTemplateDto } from './dto/CreateClassifierTemplate.dto';
import { UpdateClassifierTemplateDto } from './dto/UpdateClassifierTemplate.dto';
import { GetClassifierTemplateListDto } from './dto/GetClassifierTemplateList.dto';
import { ContextProvider } from '../../../providers/context.provider';

export type File = Express.Multer.File;
export class DocumentUploadPayload {
  @ApiProperty({ type: 'array', items: { type: 'string', format: 'binary' } })
  files: File[];
}

@Controller('documents')
@UseInterceptors(ClassSerializerInterceptor)
export class DocumentController {
  constructor(
    private documentService: DocumentService,
    private classifierTemplateService: ClassifierTemplateService,
  ) {}

  // ============================================================================
  // CLASSIFIER TEMPLATE ENDPOINTS - MUST BE FIRST TO AVOID ROUTE CONFLICTS
  // ============================================================================

  @Post('/classifier-templates')
  @Roles(RoleName.Superuser, RoleName.Admin)
  async createClassifierTemplate(
    @Body() payload: CreateClassifierTemplateDto,
    @ActiveUser('id') userId: string,
  ) {
    console.log('🎯 CONTROLLER: createClassifierTemplate called');
    console.log('🎯 CONTROLLER: payload:', JSON.stringify(payload, null, 2));
    console.log('🎯 CONTROLLER: userId:', userId);

    const tenantId = ContextProvider.getTenantNameSpace();
    console.log('🎯 CONTROLLER: tenantId:', tenantId);

    const result = await this.classifierTemplateService.createTemplate({
      templateData: payload,
      userId,
      tenantId,
    });

    console.log(
      '🎯 CONTROLLER: service result:',
      JSON.stringify(result, null, 2),
    );
    return result;
  }

  @Get('/classifier-templates')
  @Roles(RoleName.Superuser, RoleName.Admin)
  async getClassifierTemplates(
    @Query() filters: GetClassifierTemplateListDto,
    @ActiveUser('id') userId: string,
  ) {
    const tenantId = ContextProvider.getTenantNameSpace();
    return await this.classifierTemplateService.getTemplates({
      filters,
      userId,
      tenantId,
    });
  }

  @Get('/classifier-templates/:templateId')
  @Roles(RoleName.Superuser, RoleName.Admin)
  async getClassifierTemplate(
    @Param('templateId') templateId: string,
    @ActiveUser('id') userId: string,
  ) {
    const tenantId = ContextProvider.getTenantNameSpace();
    return await this.classifierTemplateService.getTemplateById({
      templateId,
      userId,
      tenantId,
    });
  }

  @Put('/classifier-templates/:templateId')
  @Roles(RoleName.Superuser, RoleName.Admin)
  async updateClassifierTemplate(
    @Param('templateId') templateId: string,
    @Body() payload: UpdateClassifierTemplateDto,
    @ActiveUser('id') userId: string,
  ) {
    const tenantId = ContextProvider.getTenantNameSpace();
    return await this.classifierTemplateService.updateTemplate({
      templateId,
      updateData: payload,
      userId,
      tenantId,
    });
  }

  @Delete('/classifier-templates/:templateId')
  @Roles(RoleName.Superuser, RoleName.Admin)
  async deleteClassifierTemplate(
    @Param('templateId') templateId: string,
    @ActiveUser('id') userId: string,
  ) {
    const tenantId = ContextProvider.getTenantNameSpace();
    await this.classifierTemplateService.deleteTemplate({
      templateId,
      userId,
      tenantId,
    });
    return { message: 'Template deleted successfully' };
  }

  @Post('/:fileUUID')
  @Roles(RoleName.Superuser, RoleName.Admin)
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FilesInterceptor('files'))
  @ApiBody({ type: DocumentUploadPayload })
  async create(
    @UploadedFiles() files: File[],
    @ActiveUser('id') userId: string,
    @Param('fileUUID') fileUUID: string,
  ) {
    return await this.documentService.create({ files, userId, fileUUID });
  }

  @Get()
  @Roles(RoleName.Superuser, RoleName.Admin)
  async getPaginatedDocuments(@Query() query: GetDocumentListDto) {
    const { skip, take } = getPaginationRequestParams(query);
    return this.documentService.getPaginatedDocuments({
      skip,
      take,
    });
  }

  @Get('/:documentId')
  @Roles(RoleName.Superuser, RoleName.Admin)
  async getDocumentById(@Param('documentId') documentId: string) {
    return this.documentService.getDocument(documentId);
  }

  @Get('/:documentId/mappings')
  @Roles(RoleName.Superuser, RoleName.Admin)
  async getMappingsByDocumentId(@Param('documentId') documentId: string) {
    return this.documentService.getMappingsByDocumentId(documentId);
  }

  @Get('/:documentFieldId/fields')
  @Roles(RoleName.Superuser, RoleName.Admin)
  async getDocumentFields(@Param('documentFieldId') documentFieldId: string) {
    return this.documentService.getDocumentFields(documentFieldId);
  }

  @Get('/:documentFieldId/mapped-values')
  @Roles(RoleName.Superuser, RoleName.Admin)
  async getPaginatedDocumentFieldValues(
    @Query() query: GetDocumentFieldValueListDto,
    @Param('documentFieldId') documentFieldId: string,
  ) {
    const { skip, take } = getPaginationRequestParams(query);
    return this.documentService.getPaginatedDocumentFieldValues(
      {
        skip,
        take,
      },
      documentFieldId,
    );
  }

  @Post('/:documentId/mappings/create')
  @Roles(RoleName.Superuser, RoleName.Admin)
  async createDocumentFieldMappings(
    @Param('documentId') documentId: string,
    @Body() payload: DocumentFieldMappingDto[],
  ) {
    await this.documentService.createDocumentFieldMappings(documentId, payload);
  }

  @Put('/:documentId/classification-schema')
  @Roles(RoleName.Superuser, RoleName.Admin)
  async updateDocumentClassificationSchema(
    @Param('documentId') documentId: string,
    @Body('classificationSchemaId') classificationSchemaId: string,
  ) {
    return await this.documentService.updateDocumentClassificationSchema(
      documentId,
      classificationSchemaId,
    );
  }

  @Get('/:documentId/with-classification')
  @Roles(RoleName.Superuser, RoleName.Admin)
  async getDocumentWithClassificationSchema(
    @Param('documentId') documentId: string,
  ) {
    return await this.documentService.getDocumentWithClassificationSchema(
      documentId,
    );
  }

  @Post('/:documentId/classifiers')
  @Roles(RoleName.Superuser, RoleName.Admin)
  async createDocumentClassifier(
    @Param('documentId') documentId: string,
    @Body() payload: CreateDocumentClassifierDto,
    @ActiveUser('id') userId: string,
  ) {
    return await this.documentService.createDocumentClassifier({
      ...payload,
      documentId,
      userId,
    });
  }

  @Get('/:documentId/classifiers/job-results')
  @Roles(RoleName.Superuser, RoleName.Admin)
  async getClassifierJobResults(
    @Param('documentId') documentId: string,
    @ActiveUser('id') userId: string,
  ) {
    return await this.documentService.getClassifierJobResults({
      documentId,
      userId,
    });
  }
}
