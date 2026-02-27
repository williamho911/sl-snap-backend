import {
  Body,
  ClassSerializerInterceptor,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseInterceptors,
} from '@nestjs/common';
import { ClassificationLabelService } from './classification-label.service';
import { ClassificationLabelCreateDto } from './dto/ClassificationLabelCreate.dto';
import { ClassificationLabelEditDto } from './dto/ClassificationLabelEdit.dto';
import { Roles } from '../../../decorators/roles.decorator';
import { RoleName } from '../user/users.constant';

@Controller('classification-schemas/:schemaId/labels')
@UseInterceptors(ClassSerializerInterceptor)
export class ClassificationLabelController {
  constructor(private classificationLabelService: ClassificationLabelService) {}

  @Get()
  @Roles(RoleName.Superuser)
  getSchemaLabels(@Param('schemaId') schemaId: string) {
    return this.classificationLabelService.getSchemaLabels(schemaId);
  }

  @Get(':labelId')
  @Roles(RoleName.Superuser)
  getLabelById(
    @Param('schemaId') schemaId: string,
    @Param('labelId') labelId: string,
  ) {
    return this.classificationLabelService.getLabelById(schemaId, labelId);
  }

  @Post()
  @Roles(RoleName.Superuser)
  async createLabel(
    @Param('schemaId') schemaId: string,
    @Body() payload: ClassificationLabelCreateDto,
  ) {
    return await this.classificationLabelService.createLabel(schemaId, payload);
  }

  @Patch(':labelId')
  @Roles(RoleName.Superuser)
  async updateLabel(
    @Param('schemaId') schemaId: string,
    @Param('labelId') labelId: string,
    @Body() payload: ClassificationLabelEditDto,
  ) {
    return await this.classificationLabelService.updateLabel(
      schemaId,
      labelId,
      payload,
    );
  }

  @Delete(':labelId')
  @Roles(RoleName.Superuser)
  async deleteLabel(
    @Param('schemaId') schemaId: string,
    @Param('labelId') labelId: string,
  ) {
    return await this.classificationLabelService.deleteLabel(schemaId, labelId);
  }
}
