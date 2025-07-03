import {
  Body,
  ClassSerializerInterceptor,
  Controller,
  Get,
  Patch,
  Post,
  Query,
  UseInterceptors,
} from '@nestjs/common';
import { getPaginationRequestParams } from '../../../common/dto/BaseQuery.dto';
import { GetCustomFieldListDto } from './dto/GetCustomFieldList.dto';
import { CustomFieldsService } from './custom-fields.service';
import { Public } from '../../../common/decorators/public.decorator';
import { CustomFieldCreateDto } from './dto/CustomFieldCreate.dto';
import { Roles } from '../../../decorators/roles.decorator';
import { RoleName } from '../user/users.constant';
import { CustomFieldEditDto } from './dto/CustomFieldEdit.dto';

@Controller('custom-fields')
@UseInterceptors(ClassSerializerInterceptor)
export class CustomFieldsController {
  constructor(private customFieldService: CustomFieldsService) {}

  @Get()
  @Public()
  @Roles(RoleName.Superuser, RoleName.Admin)
  getPaginatedCustomFields(@Query() query: GetCustomFieldListDto) {
    const { skip, take } = getPaginationRequestParams(query);
    return this.customFieldService.getPaginatedCustomFields({
      skip,
      take,
    });
  }

  @Post()
  @Public()
  async createCustomField(@Body() payload: CustomFieldCreateDto) {
    await this.customFieldService.createCustomField(payload);
  }

  @Patch('')
  @Roles(RoleName.Superuser)
  async updateCustomField(@Body() payload: CustomFieldEditDto) {
    return await this.customFieldService.updateCustomField(payload);
  }
}
