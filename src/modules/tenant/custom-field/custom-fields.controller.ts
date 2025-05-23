import {
  Body,
  ClassSerializerInterceptor,
  Controller,
  Delete,
  Get,
  Patch,
  Post,
  Query,
  UseInterceptors,
} from '@nestjs/common';
import { Roles } from '../../../decorators/roles.decorator';
import { RoleName } from '../user/users.constant';
import { getPaginationRequestParams } from '../../../common/dto/BaseQuery.dto';
import { GetCustomFieldListDto } from './dto/GetCustomFieldList.dto';
import { CustomFieldsService } from './custom-fields.service';
import { Public } from '../../../common/decorators/public.decorator';
import { UpdateUserDto } from '../user/dto/UpdateUser.dto';
import { DeleteUserDto } from '../user/dto/DeleteUser.dto';
import { ActiveUser } from '../../../common/decorators/active-user.decorator';
import type { ActiveUserDto } from '../../../common/dto/ActiveUser.dto';
import { CustomFieldCreateDto } from './dto/CustomFieldCreate.dto';

@Controller('custom-fields')
@UseInterceptors(ClassSerializerInterceptor)
export class CustomFieldsController {
  constructor(private customFieldService: CustomFieldsService) {}

  @Get()
  @Public()
  // @Roles(RoleName.Superuser, RoleName.Admin)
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

  @Delete('delete')
  @Public()
  async deleteUser(
    @Body() payload: DeleteUserDto,
    @ActiveUser() activeUser: ActiveUserDto,
  ) {
    await this.customFieldService.deleteUser(activeUser, payload.id);
  }
}
