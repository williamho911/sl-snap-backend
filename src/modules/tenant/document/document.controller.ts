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
import { RejectDocumentDto } from './dto/RejectDocument.dto';
import { ContextProvider } from '../../../providers/context.provider';
import { ClassifierService } from '../../../services/classifier.service';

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
    private classifierService: ClassifierService,
  ) {}

  // ============================================================================
  // CLASSIFIER TEMPLATE ENDPOINTS - MUST BE FIRST TO AVOID ROUTE CONFLICTS
  // ============================================================================

  @Post('/classifier-templates')
  @Roles(RoleName.Superuser, RoleName.UserAdmin)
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
  @Roles(RoleName.Superuser, RoleName.UserAdmin)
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
  @Roles(RoleName.Superuser, RoleName.UserAdmin)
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
  @Roles(RoleName.Superuser, RoleName.UserAdmin)
  async updateClassifierTemplate(
    @Param('templateId') templateId: string,
    @Body() payload: UpdateClassifierTemplateDto,
    @ActiveUser('id') userId: string,
  ) {
    console.log('🔄 CONTROLLER: updateClassifierTemplate called');
    console.log('🔄 CONTROLLER: templateId:', templateId);
    console.log('🔄 CONTROLLER: payload:', JSON.stringify(payload, null, 2));
    console.log('🔄 CONTROLLER: userId:', userId);

    const tenantId = ContextProvider.getTenantNameSpace();
    console.log('🔄 CONTROLLER: tenantId:', tenantId);

    const result = await this.classifierTemplateService.updateTemplate({
      templateId,
      updateData: payload,
      userId,
      tenantId,
    });

    console.log(
      '🔄 CONTROLLER: service result:',
      JSON.stringify(result, null, 2),
    );
    return result;
  }

  @Delete('/classifier-templates/:templateId')
  @Roles(RoleName.Superuser, RoleName.UserAdmin)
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

  // ============================================================================
  // COLUMN MAPPING ENDPOINTS
  // ============================================================================

  @Post('/column-mapping/preview')
  @Roles(RoleName.Superuser, RoleName.UserAdmin)
  async getPreviewMapping(
    @Body()
    payload: {
      s3_key: string;
      preview_rows?: number;
      document_id: string;
    },
  ) {
    return await this.classifierService.getPreviewMapping({
      s3_key: payload.s3_key,
      preview_rows: payload.preview_rows || 10,
      document_id: payload.document_id,
    });
  }

  @Post('/column-mapping/confirm')
  @Roles(RoleName.Superuser, RoleName.UserAdmin)
  async confirmColumnMapping(
    @Body()
    payload: {
      document_id: string;
      s3_key: string;
      filename?: string;
      column_mapping: Record<string, string | null>;
    },
    @ActiveUser('id') userId: string,
  ) {
    // Save column mapping directly to document entity in cmrs-backend
    return await this.documentService.saveColumnMapping({
      documentId: payload.document_id,
      columnMapping: payload.column_mapping,
      userId,
    });
  }

  @Get('/column-mapping/:documentId')
  @Roles(RoleName.Superuser, RoleName.UserAdmin)
  async getColumnMapping(@Param('documentId') documentId: string) {
    // Get column mapping from document entity in cmrs-backend
    return await this.documentService.getColumnMapping(documentId);
  }

  @Delete('/column-mapping/:documentId')
  @Roles(RoleName.Superuser, RoleName.UserAdmin)
  async deleteColumnMapping(@Param('documentId') documentId: string) {
    // Delete column mapping from document entity in cmrs-backend
    return await this.documentService.deleteColumnMapping(documentId);
  }

  @Get('/column-mapping-field-info')
  @Roles(RoleName.Superuser, RoleName.UserAdmin)
  async getFieldInfo() {
    return await this.classifierService.getFieldInfo();
  }

  // ============================================================================
  // DATASET ENDPOINTS
  // ============================================================================

  @Get('/datasets/list')
  @Roles(RoleName.Superuser, RoleName.UserAdmin)
  async listDatasets(@Query('search') search?: string) {
    return await this.documentService.listDatasets(search);
  }

  @Post('/:documentId/approve')
  @Roles(RoleName.Superuser, RoleName.UserAdmin)
  async approveDocument(
    @Param('documentId') documentId: string,
    @ActiveUser('id') userId: string,
  ) {
    return await this.documentService.approveDocument({ documentId, userId });
  }

  @Post('/:documentId/reject')
  @Roles(RoleName.Superuser, RoleName.UserAdmin)
  async rejectDocument(
    @Param('documentId') documentId: string,
    @Body() payload: RejectDocumentDto,
    @ActiveUser('id') userId: string,
  ) {
    return await this.documentService.rejectDocument({
      documentId,
      userId,
      reason: payload.reason,
    });
  }

  @Delete('/:documentId')
  @Roles(RoleName.Superuser, RoleName.UserAdmin)
  async deleteDocument(
    @Param('documentId') documentId: string,
    @ActiveUser('id') userId: string,
  ) {
    return await this.documentService.deleteDocument({
      documentId,
      userId,
    });
  }

  @Post('/:fileUUID')
  @Roles(RoleName.Superuser, RoleName.UserAdmin)
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FilesInterceptor('files', 5, { limits: { fileSize: 25 * 1024 * 1024 } }))
  @ApiBody({ type: DocumentUploadPayload })
  async create(
    @UploadedFiles() files: File[],
    @ActiveUser('id') userId: string,
    @Param('fileUUID') fileUUID: string,
  ) {
    return await this.documentService.create({ files, userId, fileUUID });
  }

  @Get()
  @Roles(RoleName.Superuser, RoleName.UserAdmin)
  async getPaginatedDocuments(@Query() query: GetDocumentListDto) {
    const { skip, take } = getPaginationRequestParams(query);
    return this.documentService.getPaginatedDocuments({
      skip,
      take,
    });
  }

  @Get('/:documentId')
  @Roles(RoleName.Superuser, RoleName.UserAdmin)
  async getDocumentById(@Param('documentId') documentId: string) {
    return this.documentService.getDocument(documentId);
  }

  @Get('/:documentId/mappings')
  @Roles(RoleName.Superuser, RoleName.UserAdmin)
  async getMappingsByDocumentId(@Param('documentId') documentId: string) {
    return this.documentService.getMappingsByDocumentId(documentId);
  }

  @Get('/:documentFieldId/fields')
  @Roles(RoleName.Superuser, RoleName.UserAdmin)
  async getDocumentFields(@Param('documentFieldId') documentFieldId: string) {
    return this.documentService.getDocumentFields(documentFieldId);
  }

  @Get('/:documentFieldId/mapped-values')
  @Roles(RoleName.Superuser, RoleName.UserAdmin)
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
  @Roles(RoleName.Superuser, RoleName.UserAdmin)
  async createDocumentFieldMappings(
    @Param('documentId') documentId: string,
    @Body() payload: DocumentFieldMappingDto[],
  ) {
    await this.documentService.createDocumentFieldMappings(documentId, payload);
  }

  @Put('/:documentId/classification-schema')
  @Roles(RoleName.Superuser, RoleName.UserAdmin)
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
  @Roles(RoleName.Superuser, RoleName.UserAdmin)
  async getDocumentWithClassificationSchema(
    @Param('documentId') documentId: string,
  ) {
    return await this.documentService.getDocumentWithClassificationSchema(
      documentId,
    );
  }

  @Post('/:documentId/classifiers')
  @Roles(RoleName.Superuser, RoleName.UserAdmin)
  async createDocumentClassifier(
    @Param('documentId') documentId: string,
    @Body() payload: CreateDocumentClassifierDto,
    @ActiveUser('id') userId: string,
    @ActiveUser('role') userRole: string,
  ) {
    return await this.documentService.createDocumentClassifier({
      ...payload,
      documentId,
      userId,
      userRole,
    });
  }

  @Get('/:documentId/classifiers/job-results')
  @Roles(RoleName.Superuser, RoleName.UserAdmin)
  async getClassifierJobResults(
    @Param('documentId') documentId: string,
    @ActiveUser('id') userId: string,
  ) {
    return await this.documentService.getClassifierJobResults({
      documentId,
      userId,
    });
  }

  @Delete('/:documentId/classifiers/cancel')
  @Roles(RoleName.Superuser, RoleName.UserAdmin)
  async cancelClassifierJob(
    @Param('documentId') documentId: string,
    @ActiveUser('id') userId: string,
  ) {
    return await this.documentService.cancelClassifierJob({
      documentId,
      userId,
    });
  }

  @Post('/:documentId/classifiers/pause')
  @Roles(RoleName.Superuser, RoleName.UserAdmin)
  async pauseClassifierJob(
    @Param('documentId') documentId: string,
    @ActiveUser('id') userId: string,
  ) {
    return await this.documentService.pauseClassifierJob({
      documentId,
      userId,
    });
  }

  @Post('/:documentId/classifiers/resume')
  @Roles(RoleName.Superuser, RoleName.UserAdmin)
  async resumeClassifierJob(
    @Param('documentId') documentId: string,
    @ActiveUser('id') userId: string,
  ) {
    return await this.documentService.resumeClassifierJob({
      documentId,
      userId,
    });
  }

  @Post('/:documentId/classifiers/retry')
  @Roles(RoleName.Superuser, RoleName.UserAdmin)
  async retryClassifierJob(
    @Param('documentId') documentId: string,
    @ActiveUser('id') userId: string,
  ) {
    return await this.documentService.retryClassifierJob({
      documentId,
      userId,
    });
  }

  @Get('/:documentId/classifiers/invalid-records')
  @Roles(RoleName.Superuser, RoleName.UserAdmin)
  async getInvalidRecords(
    @Param('documentId') documentId: string,
    @Query('limit') limit?: number,
    @Query('offset') offset?: number,
  ) {
    return await this.documentService.getInvalidRecords({
      documentId,
      limit: limit || 100,
      offset: offset || 0,
    });
  }
}
