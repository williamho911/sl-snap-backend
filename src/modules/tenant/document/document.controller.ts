import {
  Body,
  ClassSerializerInterceptor,
  Controller,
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

export type File = Express.Multer.File;
export class DocumentUploadPayload {
  @ApiProperty({ type: 'array', items: { type: 'string', format: 'binary' } })
  files: File[];
}

@Controller('documents')
@UseInterceptors(ClassSerializerInterceptor)
export class DocumentController {
  constructor(private documentService: DocumentService) {}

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
}
