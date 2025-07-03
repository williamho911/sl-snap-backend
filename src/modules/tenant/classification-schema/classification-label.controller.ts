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
import { Public } from '../../../common/decorators/public.decorator';
import { ClassificationLabelCreateDto } from './dto/ClassificationLabelCreate.dto';
import { ClassificationLabelEditDto } from './dto/ClassificationLabelEdit.dto';
import { Roles } from '../../../decorators/roles.decorator';
import { RoleName } from '../user/users.constant';

@Controller('classification-schemas/:schemaId/labels')
@UseInterceptors(ClassSerializerInterceptor)
export class ClassificationLabelController {
  constructor(private classificationLabelService: ClassificationLabelService) {}

  @Get()
  @Public()
  @Roles(RoleName.Superuser, RoleName.Admin)
  getSchemaLabels(@Param('schemaId') schemaId: string) {
    return this.classificationLabelService.getSchemaLabels(schemaId);
  }

  @Get(':labelId')
  @Public()
  @Roles(RoleName.Superuser, RoleName.Admin)
  getLabelById(
    @Param('schemaId') schemaId: string,
    @Param('labelId') labelId: string,
  ) {
    return this.classificationLabelService.getLabelById(schemaId, labelId);
  }

  @Post()
  @Public()
  @Roles(RoleName.Superuser, RoleName.Admin)
  async createLabel(
    @Param('schemaId') schemaId: string,
    @Body() payload: ClassificationLabelCreateDto,
  ) {
    return await this.classificationLabelService.createLabel(schemaId, payload);
  }

  @Patch(':labelId')
  @Public()
  @Roles(RoleName.Superuser, RoleName.Admin)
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
  @Public()
  @Roles(RoleName.Superuser, RoleName.Admin)
  async deleteLabel(
    @Param('schemaId') schemaId: string,
    @Param('labelId') labelId: string,
  ) {
    return await this.classificationLabelService.deleteLabel(schemaId, labelId);
  }
}
