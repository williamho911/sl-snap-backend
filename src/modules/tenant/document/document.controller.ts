import {
  ClassSerializerInterceptor,
  Controller,
  Get,
  Param,
  Post,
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
  getPaginatedDocuments(@Query() query: GetDocumentListDto) {
    const { skip, take } = getPaginationRequestParams(query);
    return this.documentService.getPaginatedDocuments({
      skip,
      take,
    });
  }
}
